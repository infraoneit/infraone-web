#!/usr/bin/env node
/**
 * onecall-limits-test.mjs — Offline-Tests der atomaren Limit-Reservierung (Scans, Rückrufe).
 *
 * Ohne Netz, ohne Netlify, ohne Next-Server (Node >= 22.18, Type-Stripping). Der Speicher ist der
 * Datei-Rückfall in einem eigenen temporären Ordner (DEMO_STORE_DIR).
 * Prüft:
 * - aendereAtomar: gleichzeitige Änderungen gehen nicht verloren, Abbruch schreibt nichts, verwaiste Sperre
 * - Scans und Anrufe: gleichzeitige Anfragen halten Kontingente exakt (Gerät, Adresse, Nummer, gesamt)
 * - Freigabe: genau ein Vorkommen, mehrfacher Aufruf wirkt einmal, Speicherfehler geben Eingetragenes frei
 * - Ablauf Reservieren → Auftrag anlegen: nie mehr Aufträge als Plätze; kein Freigeben bei Anlagefehler
 * - nimmAnrufAn: alter Ablauf (zaehle/loesche) unverändert, begrenzte Wartezeit auf das Aufräumen
 * - Netlify: kein Datei-Rückfall (fail-closed), Limits nicht abschaltbar
 *
 *   node scripts/onecall-limits-test.mjs
 */
import { registerHooks } from 'node:module';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

registerHooks({
    resolve(spezifizierer, kontext, weiter) {
        let s = spezifizierer;
        if (s.startsWith('@/')) s = pathToFileURL(path.join(ROOT, 'src', s.slice(2))).href;
        try {
            return weiter(s, kontext);
        } catch (e) {
            if ((s.startsWith('.') || s.startsWith('file:')) && !/\.[cm]?[jt]sx?$/.test(s)) {
                return weiter(s + '.ts', kontext);
            }
            throw e;
        }
    },
});

for (const k of ['NETLIFY', 'SITE_ID', 'NETLIFY_BLOBS_CONTEXT', 'AWS_LAMBDA_FUNCTION_NAME', 'DEMO_LIMITS_AUS']) delete process.env[k];
delete globalThis.netlifyBlobsContext;
const DIR = mkdtempSync(path.join(tmpdir(), 'onecall-limits-'));
process.env.DEMO_STORE_DIR = DIR;

let ok = 0;
let fehlerAnzahl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else {
        fehlerAnzahl++;
        console.error(`FEHLER: ${name}${detail ? ' — ' + detail : ''}`);
    }
}
const stumm = console.info;
console.info = () => undefined;

const sp = await import('../src/lib/demo/speicher.ts');
const lim = await import('../src/lib/demo/limits.ts');
const au = await import('../src/lib/demo/auftraege.ts');
const speicher = sp.speicher;

const tag = (n) => Date.parse(`2026-12-${String(n).padStart(2, '0')}T10:00:00Z`);
const hex = (n) => n.toString(16).padStart(32, '0');
const zeitenAnzahl = async (regel) => (await speicher().lese(regel.schluessel))?.zeiten?.length ?? 0;
const pse = (i, { geraet = hex(i), ip = `203.0.113.${(i % 250) + 1}`, nummer = `+4179${String(1000000 + i)}` } = {}) =>
    lim.pseudonyme({ ip, geraetHash: geraet, nummer });

try {
    /* ---------------- aendereAtomar ---------------- */
    {
        pruefe('Datei-Rückfall lokal aktiv', speicher().art === 'datei');
        await Promise.all(Array.from({ length: 30 }, () => speicher().aendereAtomar('test/zaehler', (alt) => ({ wert: { n: (alt?.n ?? 0) + 1 }, ergebnis: undefined }))));
        pruefe('30 gleichzeitige Änderungen: keine geht verloren', (await speicher().lese('test/zaehler'))?.n === 30);
        const r = await speicher().aendereAtomar('test/leer', () => ({ abbruch: 7 }));
        pruefe('Abbruch: Rückgabe, nichts geschrieben', r === 7 && (await speicher().lese('test/leer')) === null);
        const r2 = await speicher().aendereAtomar('test/ergebnis', () => ({ wert: { a: 1 }, ergebnis: 'x' }));
        pruefe('Wert + Ergebnis', r2 === 'x' && (await speicher().lese('test/ergebnis')).a === 1);
        // verwaiste Sperre (älter als 5 s) wird entfernt
        const lock = path.join(DIR, 'test', 'verwaist.json.lock');
        mkdirSync(path.dirname(lock), { recursive: true });
        writeFileSync(lock, '');
        const alt = new Date(Date.now() - 60_000);
        utimesSync(lock, alt, alt);
        const t0 = Date.now();
        await speicher().aendereAtomar('test/verwaist', () => ({ wert: { ok: true }, ergebnis: undefined }));
        pruefe('Verwaiste Sperre blockiert nicht', (await speicher().lese('test/verwaist'))?.ok === true && Date.now() - t0 < 3000);
        let geworfen = false;
        try {
            await speicher().aendereAtomar('../boese', () => ({ abbruch: 0 }));
        } catch {
            geworfen = true;
        }
        pruefe('Ungültiger Schlüssel wird abgewiesen', geworfen);
    }

    /* ---------------- Scans ---------------- */
    {
        // 12 gleichzeitige Scans desselben Geräts (verschiedene Adressen): Stundenlimit 3 → genau 3
        const basis = tag(17);
        const geraet = hex(900001);
        const ps = Array.from({ length: 12 }, (_, i) => pse(i, { geraet, ip: `198.51.100.${i + 1}` }));
        const erg = await Promise.all(ps.map((p, i) => lim.scanErlaubt(p, new Date(basis + i))));
        const angenommen = erg.filter((e) => e === null).length;
        pruefe('Scan gleichzeitig (Gerät): genau 3 angenommen', angenommen === 3, `angenommen=${angenommen}`);
        pruefe('Scan gleichzeitig: Abweisungen mit Regel und Meldung', erg.filter((e) => e).every((e) => ['geraet_tag', 'geraet_stunde'].includes(e.regel) && typeof e.meldung === 'string' && e.meldung.length > 10));
        const regeln = lim.scanRegeln(ps[0], new Date(basis));
        pruefe('Scan: Zähler Gerät/Stunde = 3, Gerät/Tag = 3 (Abgewiesene haben freigegeben)', (await zeitenAnzahl(regeln[1])) === 3 && (await zeitenAnzahl(regeln[0])) === 3);

        // dieselbe Adresse, 10 gleichzeitig: Adresse/Stunde 3 → genau 3
        const ip = '192.0.2.77';
        const erg2 = await Promise.all(Array.from({ length: 10 }, (_, i) => lim.scanErlaubt(pse(100 + i, { ip }), new Date(tag(18) + i))));
        pruefe('Scan gleichzeitig (Adresse): genau 3 angenommen', erg2.filter((e) => e === null).length === 3);

        // Tageslimit des Geräts: 8, sequenziell im Abstand von 61 Minuten (Stundenlimit nie erreicht)
        const g2 = hex(900002);
        const tagBasis = tag(21);
        const seq = [];
        for (let k = 0; k < 9; k++) seq.push(await lim.scanErlaubt(pse(200 + k, { geraet: g2, ip: `198.51.100.${200 + k}` }), new Date(tagBasis + k * 61 * 60_000)));
        pruefe('Scan Tageslimit Gerät: 8 angenommen, 9. abgewiesen (geraet_tag)', seq.slice(0, 8).every((e) => e === null) && seq[8]?.regel === 'geraet_tag');
        // Abweisung zählt nicht: danach bleibt der Zähler bei 8
        pruefe('Scan: Abweisung erhöht den Zähler nicht', (await zeitenAnzahl(lim.scanRegeln(pse(200, { geraet: g2 }), new Date(tagBasis))[0])) === 8);
        // Stundenfenster gleitet: nach 61 Minuten wieder frei
        const g3 = hex(900003);
        const h = tag(22);
        for (let k = 0; k < 3; k++) await lim.scanErlaubt(pse(300 + k, { geraet: g3, ip: `198.51.100.${150 + k}` }), new Date(h + k));
        const vierter = await lim.scanErlaubt(pse(303, { geraet: g3, ip: '198.51.100.153' }), new Date(h + 10 * 60_000));
        const spaeter = await lim.scanErlaubt(pse(304, { geraet: g3, ip: '198.51.100.154' }), new Date(h + 61 * 60_000));
        pruefe('Scan: Stundenfenster 3 → 4. abgewiesen (geraet_stunde), nach 61 min wieder frei', vierter?.regel === 'geraet_stunde' && spaeter === null);
    }

    /* ---------------- Anrufe: Kontingente unter Gleichzeitigkeit ---------------- */
    {
        const T = (n, i = 0) => new Date(tag(n) + i);
        // Gerät: 2 pro Tag, 6 gleichzeitig mit verschiedenen Adressen und Nummern
        const geraet = hex(800001);
        const ps = Array.from({ length: 6 }, (_, i) => pse(i, { geraet, ip: `198.51.100.${i + 1}`, nummer: `+417911100${i}${i}` }));
        const erg = await Promise.all(ps.map((p, i) => lim.anrufReservieren(p, T(23, i))));
        pruefe('Anruf gleichzeitig (Gerät): genau 2 reserviert', erg.filter((r) => r.ok).length === 2);
        pruefe('Anruf: Abweisung mit Regel und Klartext', erg.filter((r) => !r.ok).every((r) => r.entscheid.regel === 'geraet_tag' && /Gerät/.test(r.entscheid.meldung)));
        const regeln = lim.anrufRegeln(ps[0], T(23));
        pruefe('Anruf: gesamt = 2, Gerät = 2 (Abgewiesene gaben frei)', (await zeitenAnzahl(regeln[0])) === 2 && (await zeitenAnzahl(regeln[1])) === 2);

        // Adresse: 2 pro Tag
        const erg2 = await Promise.all(Array.from({ length: 6 }, (_, i) => lim.anrufReservieren(pse(10 + i, { ip: '192.0.2.50', nummer: `+417922200${i}${i}` }), T(24, i))));
        pruefe('Anruf gleichzeitig (Adresse): genau 2', erg2.filter((r) => r.ok).length === 2 && erg2.filter((r) => !r.ok).every((r) => r.entscheid.regel === 'ip_tag'));

        // Nummer: 2 pro Tag, verschiedene Geräte und Adressen
        const nr = '+41793334455';
        const erg3 = await Promise.all(Array.from({ length: 6 }, (_, i) => lim.anrufReservieren(pse(20 + i, { nummer: nr, ip: `198.51.100.${60 + i}` }), T(25, i))));
        pruefe('Anruf gleichzeitig (Nummer): genau 2', erg3.filter((r) => r.ok).length === 2 && erg3.filter((r) => !r.ok).every((r) => r.entscheid.regel === 'nummer_tag'));
        const reg3 = lim.anrufRegeln(pse(20, { nummer: nr, ip: '198.51.100.60' }), T(25));
        pruefe('Anruf Nummer: gesamt = 2 (Abgewiesene gaben Gesamtplatz frei)', (await zeitenAnzahl(reg3[0])) === 2 && (await zeitenAnzahl(reg3[3])) === 2);

        // Gesamt: 30 pro Tag, 36 gleichzeitig mit lauter verschiedenen Geräten/Adressen/Nummern
        const erg4 = await Promise.all(Array.from({ length: 36 }, (_, i) => lim.anrufReservieren(pse(1000 + i, { ip: `10.1.${i}.1` }), T(26, i))));
        pruefe('Anruf gleichzeitig (gesamt): genau 30 reserviert', erg4.filter((r) => r.ok).length === 30 && erg4.filter((r) => !r.ok).every((r) => r.entscheid.regel === 'gesamt'));
        pruefe('Anruf gesamt: Zähler = 30', (await zeitenAnzahl(lim.anrufRegeln(pse(1000), T(26))[0])) === 30);

        // Zürcher Tag: ein anderer Kalendertag hat eigene Zähler
        const naechster = await lim.anrufReservieren(pse(1000, { ip: '10.1.0.1' }), T(27));
        pruefe('Anruf: neuer Zürcher Tag, neue Zähler', naechster.ok === true);
    }

    /* ---------------- Freigabe ---------------- */
    {
        const t = tag(28);
        const p = pse(2000);
        const a = await lim.anrufReservieren(p, new Date(t));
        const b = await lim.anrufReservieren(pse(2001), new Date(t + 1));
        const regeln = lim.anrufRegeln(p, new Date(t));
        pruefe('Freigabe: zwei Plätze belegt', a.ok && b.ok && (await zeitenAnzahl(regeln[0])) === 2);
        await a.freigeben();
        await a.freigeben();
        pruefe('Freigabe: mehrfacher Aufruf wirkt nur einmal, fremde Plätze bleiben', (await zeitenAnzahl(regeln[0])) === 1 && (await zeitenAnzahl(regeln[1])) === 0);
        // Speicherfehler in der zweiten Regel (ungültiger Schlüssel): erste Regel wird freigegeben, Fehler weitergegeben
        const r1 = { name: 'gesamt', schluessel: 'limit/test/fehler-a', max: 5, fenster: 'tag', tag: lim.anrufRegeln(p, new Date(t))[0].tag, meldung: 'x' };
        const r2 = { ...r1, name: 'geraet_tag', schluessel: 'limit/../kaputt' };
        let fehler = null;
        try {
            await lim.reserviere([r1, r2], t);
        } catch (e) {
            fehler = e;
        }
        pruefe('Speicherfehler: wirft weiter und gibt sicher Eingetragenes frei', fehler instanceof Error && (await zeitenAnzahl(r1)) === 0);
    }

    /* ---------------- Ablauf Reservieren → Auftrag anlegen (wie die Route) ---------------- */
    {
        let erstellt = 0;
        let angestossen = 0;
        const anruf = async (p, jetzt) => {
            const r = await lim.anrufReservieren(p, new Date(jetzt));
            if (!r.ok) return 'limit';
            const a = await au.nimmAnrufAn({
                erstelle: async () => {
                    erstellt++;
                    await new Promise((res) => setTimeout(res, 5));
                    return { id: `d-20261229-${erstellt}`, erstellt_ms: jetzt };
                },
                stosseAn: async () => {
                    angestossen++;
                },
            });
            return a.ok ? 'ok' : 'fehler';
        };
        const geraet = hex(700001);
        const erg = await Promise.all(Array.from({ length: 8 }, (_, i) => anruf(pse(i, { geraet, ip: `198.51.100.${i + 1}`, nummer: `+417944400${i}${i}` }), tag(29) + i)));
        pruefe('Route-Ablauf gleichzeitig: nie mehr Aufträge als Plätze', erg.filter((x) => x === 'ok').length === 2 && erstellt === 2 && angestossen === 2);

        // Anlegen scheitert (unsicher): Platz bleibt belegt, kein Anstoss, keine Freigabe
        const p = pse(3000);
        const jetzt = tag(30);
        const r = await lim.anrufReservieren(p, new Date(jetzt));
        let anstoss = 0;
        const a = await au.nimmAnrufAn({
            erstelle: async () => {
                throw new Error('Schreiben unsicher');
            },
            stosseAn: async () => {
                anstoss++;
            },
        });
        pruefe('Anlegen scheitert: Annahme fehlgeschlagen (erstellen), kein Anstoss', r.ok && a.ok === false && a.schritt === 'erstellen' && a.zurueckgenommen === false && anstoss === 0);
        pruefe('Anlegen scheitert: Platz bleibt belegt (nie dekrementiert, nicht doppelt gezählt)', (await zeitenAnzahl(lim.anrufRegeln(p, new Date(jetzt))[0])) === 1);
    }

    /* ---------------- Kompatibilität: alte API ---------------- */
    {
        const t = new Date(tag(31));
        const p = pse(4000);
        pruefe('anrufPruefen: leer → null', (await lim.anrufPruefen(p, t)) === null);
        await lim.anrufZaehlen(p, t);
        await lim.anrufZaehlen(p, new Date(t.getTime() + 1));
        const regeln = lim.anrufRegeln(p, t);
        pruefe('anrufZaehlen zählt jede Regel (atomar)', (await zeitenAnzahl(regeln[0])) === 2 && (await zeitenAnzahl(regeln[1])) === 2 && (await zeitenAnzahl(regeln[3])) === 2);
        const e = await lim.anrufPruefen(p, t);
        pruefe('anrufPruefen: nach 2 Zählungen abgewiesen (geraet_tag), ohne zu zählen', e?.regel === 'geraet_tag' && (await zeitenAnzahl(regeln[1])) === 2);
        pruefe('Exporte: LIMITS, scanRegeln, anrufRegeln, pseudonyme, limitZeile, aufNetlify', typeof lim.LIMITS.anrufProNummerTag === 'number' && typeof lim.limitZeile === 'function' && typeof lim.aufNetlify === 'function');
    }

    {
        const api = await import('../src/lib/demo/api.ts');
        const alt = { ...process.env };
        try {
            process.env.NETLIFY = 'true';
            process.env.DEMO_TOKEN = 'test-only-long-enough';
            const ip = '192.0.2.10', nummer = '+41000000000';
            const basis = 'office1:' + ip;
            process.env.ONECALL_OWNER_NET = [api.hashe(basis), api.hashe(basis + ':' + nummer)].join(',');
            const probe = (adresse, ziel) => lim.pseudonyme({ ip: adresse, geraetHash: 'g', nummer: ziel });
            pruefe('Eigener Scan ohne persönliche Sperre', lim.scanRegeln(probe(ip)).length === 0);
            const akt = lim.anrufRegeln(probe(ip, nummer));
            pruefe('Eigener Test mit Gesamtkostengrenze', akt.length === 1 && akt[0].name === 'gesamt' && akt[0].max === lim.LIMITS.anrufGesamtTag);
            pruefe('Gleiches Netz, fremdes Ziel geschützt', lim.anrufRegeln(probe(ip, '+41000000001')).length === 4);
            pruefe('Anderes Netz, gleiche Nummer geschützt', lim.anrufRegeln(probe('192.0.2.11', nummer)).length === 4);
            const fake = api.clientIp(new Request('https://example.org/', { headers: { 'x-forwarded-for': ip, 'x-real-ip': ip } }));
            pruefe('Forwarded-Header ohne Sonderrechte', lim.scanRegeln(probe(fake)).length === 4);
            pruefe('Kein Freipass aus Scanobjekt', lim.anrufRegeln(probe(ip)).length === 3);
            process.env.DEMO_TOKEN += 'x';
            pruefe('Falsche Konfiguration bleibt gesperrt', lim.anrufRegeln(probe(ip, nummer)).length === 4);
        } finally {
            for (const k of ['NETLIFY','DEMO_TOKEN','ONECALL_OWNER_NET']) {
                if (alt[k] === undefined) delete process.env[k];
                else process.env[k] = alt[k];
            }
        }
    }

    /* ---------------- DEMO_LIMITS_AUS ---------------- */
    {
        process.env.DEMO_LIMITS_AUS = '1';
        try {
            const p = pse(5000);
            const r = await lim.anrufReservieren(p, new Date(tag(15)));
            const s = await lim.scanErlaubt(p, new Date(tag(15)));
            pruefe('Limits aus (lokal): angenommen, nichts gezählt', r.ok && s === null && (await zeitenAnzahl(lim.anrufRegeln(p, new Date(tag(15)))[0])) === 0);
            process.env.NETLIFY = 'true';
            pruefe('Limits aus gilt auf Netlify nicht', lim.limitsAktiv() === true);
        } finally {
            delete process.env.DEMO_LIMITS_AUS;
            delete process.env.NETLIFY;
        }
    }

    /* ---------------- Netlify: kein Datei-Rückfall ---------------- */
    {
        const fehlerAlt = console.error;
        console.error = () => undefined;
        process.env.NETLIFY = 'true';
        try {
            let geworfen = false;
            try {
                speicher();
            } catch {
                geworfen = true;
            }
            pruefe('Netlify ohne Blobs: speicher() wirft (fail-closed)', geworfen);
            const r = await lim.anrufReservieren(pse(6000), new Date(tag(14))).then(
                () => 'ok',
                () => 'fehler',
            );
            const s = await lim.scanErlaubt(pse(6001), new Date(tag(14))).then(
                () => 'ok',
                () => 'fehler',
            );
            pruefe('Netlify ohne Blobs: Reservierung und Scan scheitern, nichts angenommen', r === 'fehler' && s === 'fehler');
        } finally {
            delete process.env.NETLIFY;
            console.error = fehlerAlt;
        }
        pruefe('Lokal wieder Datei-Rückfall', speicher().art === 'datei');
    }

    /* ---------------- nimmAnrufAn ---------------- */
    {
        const auftrag = { id: 'd-20261217-aaaaaaaaaaaaaaaa', erstellt_ms: 1 };
        // alter Ablauf: Zählen scheitert → Auftrag gelöscht, kein Anstoss
        const log = [];
        const a = await au.nimmAnrufAn({
            erstelle: async () => auftrag,
            zaehle: async () => {
                throw new Error('zaehlen kaputt');
            },
            loesche: async () => {
                log.push('loesche');
            },
            stosseAn: async () => {
                log.push('anstoss');
            },
        });
        pruefe('alt: Zählen scheitert → gelöscht, kein Anstoss', a.ok === false && a.schritt === 'zaehlen' && a.zurueckgenommen === true && log.join() === 'loesche');
        const log2 = [];
        const b = await au.nimmAnrufAn({
            erstelle: async () => auftrag,
            zaehle: async () => {
                log2.push('zaehle');
            },
            loesche: async () => undefined,
            stosseAn: async (id) => {
                log2.push('anstoss:' + id);
            },
        });
        pruefe('alt: erstellen → zählen → anstossen', b.ok === true && b.auftrag === auftrag && log2.join() === `zaehle,anstoss:${auftrag.id}`);
        const c = await au.nimmAnrufAn({
            erstelle: async () => {
                throw new Error('x');
            },
            zaehle: async () => {
                throw new Error('darf nicht laufen');
            },
            loesche: async () => undefined,
            stosseAn: async () => undefined,
        });
        pruefe('alt: erstellen scheitert → schritt erstellen', c.ok === false && c.schritt === 'erstellen');

        // ohne Frist: nebenbei wird ganz abgewartet (bisheriges Verhalten)
        let fertig = false;
        await au.nimmAnrufAn({
            erstelle: async () => auftrag,
            stosseAn: async () => undefined,
            nebenbei: async () => {
                await new Promise((r) => setTimeout(r, 150));
                fertig = true;
            },
        });
        pruefe('ohne nebenbeiWarteMs: Aufräumen wird abgewartet', fertig === true);

        // mit Frist: höchstens ~150 ms, Lauf geht im Hintergrund weiter
        let spaetFertig = false;
        let t0 = Date.now();
        const d = await au.nimmAnrufAn({
            erstelle: async () => auftrag,
            stosseAn: async () => undefined,
            nebenbei: async () => {
                await new Promise((r) => setTimeout(r, 700));
                spaetFertig = true;
            },
            nebenbeiWarteMs: au.NEBENBEI_WARTE_MS,
        });
        let dauer = Date.now() - t0;
        pruefe('Frist: wartet höchstens ~150 ms auf langsames Aufräumen', d.ok === true && dauer >= 100 && dauer < 450 && spaetFertig === false, `dauer=${dauer}`);
        pruefe('NEBENBEI_WARTE_MS im Bereich 100–200', au.NEBENBEI_WARTE_MS >= 100 && au.NEBENBEI_WARTE_MS <= 200);

        // Fristen werden auf 100–200 ms begrenzt
        t0 = Date.now();
        await au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: () => new Promise((r) => setTimeout(r, 900)), nebenbeiWarteMs: 5_000 });
        dauer = Date.now() - t0;
        pruefe('Frist 5000 ms wird auf höchstens 200 ms begrenzt', dauer < 500, `dauer=${dauer}`);
        t0 = Date.now();
        await au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: () => new Promise((r) => setTimeout(r, 900)), nebenbeiWarteMs: 1 });
        dauer = Date.now() - t0;
        pruefe('Frist 1 ms wird auf mindestens 100 ms angehoben', dauer >= 90 && dauer < 500, `dauer=${dauer}`);

        // schnelles Aufräumen: kehrt sofort zurück; Anstoss wird weiterhin abgewartet
        t0 = Date.now();
        await au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: async () => undefined, nebenbeiWarteMs: 150 });
        pruefe('schnelles Aufräumen wartet nicht auf die Frist', Date.now() - t0 < 90);
        let angestossen = false;
        await au.nimmAnrufAn({
            erstelle: async () => auftrag,
            stosseAn: async () => {
                await new Promise((r) => setTimeout(r, 120));
                angestossen = true;
            },
            nebenbei: async () => undefined,
            nebenbeiWarteMs: 150,
        });
        pruefe('Anstoss wird weiterhin abgewartet', angestossen === true);

        // Fehler im Aufräumen (sofort, synchron, spät): keine Ausnahme, nichts unbehandelt
        let unbehandelt = 0;
        const zaehler = () => {
            unbehandelt++;
        };
        process.on('unhandledRejection', zaehler);
        let geworfen = false;
        let res = [];
        try {
            res = await Promise.all([
                au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: async () => { throw new Error('sofort'); }, nebenbeiWarteMs: 150 }),
                au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: () => { throw new Error('synchron'); }, nebenbeiWarteMs: 150 }),
                au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: () => new Promise((_, rej) => setTimeout(() => rej(new Error('spaet')), 300)), nebenbeiWarteMs: 100 }),
                au.nimmAnrufAn({ erstelle: async () => auftrag, stosseAn: async () => undefined, nebenbei: async () => { throw new Error('ohne Frist'); } }),
            ]);
            await new Promise((r) => setTimeout(r, 450));
        } catch {
            geworfen = true;
        }
        process.off('unhandledRejection', zaehler);
        pruefe('Aufräumen-Fehler: keine Ausnahme, Annahme ok, nichts unbehandelt', geworfen === false && res.length === 4 && res.every((x) => x.ok === true) && unbehandelt === 0);
    }
} finally {
    console.info = stumm;
    rmSync(DIR, { recursive: true, force: true });
}

console.log(`onecall-limits-test: ${ok} bestanden, ${fehlerAnzahl} fehlgeschlagen`);
process.exit(fehlerAnzahl ? 1 : 0);
