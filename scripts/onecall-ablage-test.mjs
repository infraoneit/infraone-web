#!/usr/bin/env node
/**
 * onecall-ablage-test.mjs — Offline-Tests der Trennung des Auftrags-Speichers (Store `onecall-orders-ia-v3`).
 *
 * Ohne Netz, ohne Netlify, ohne Next-Server (Node >= 22.18, Type-Stripping). `@netlify/blobs` wird durch einen
 * Stub ersetzt, dessen `getStore` auf ein Mock im Speicher zeigt; alle Daten sind synthetisch.
 * Prüft:
 * - Routing: `auftrag/…` und `warteschlange/…` → onecall-orders-ia-v3, alles andere → demo; Präfixe beim Auflisten
 * - alle Operationen (lesen, schreiben, löschen, auflisten, atomar, Aufräumen) landen im richtigen Store
 * - beide Stores strong, je Aufruf neu gebaut (kein Singleton)
 * - Fehler im Auftrags-Store: kein Rückfall auf demo; Netlify ohne Store: fail-closed
 * - lokaler Datei-Rückfall unverändert
 * - Zusammenfassung nach «beendet» einmalig nachreichen, sonst bleiben Endzustände stehen
 *
 *   node scripts/onecall-ablage-test.mjs
 */
import { registerHooks } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const STUB = 'export const getStore = (o) => globalThis.__mockGetStore(o);';
registerHooks({
    resolve(spezifizierer, kontext, weiter) {
        if (spezifizierer === '@netlify/blobs') {
            return { url: 'data:text/javascript,' + encodeURIComponent(STUB), shortCircuit: true };
        }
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
const DIR = mkdtempSync(path.join(tmpdir(), 'onecall-ablage-'));
process.env.DEMO_STORE_DIR = DIR;

let ok = 0;
let fehlerAnzahl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else {
        fehlerAnzahl++;
        stummFehler(`FEHLER: ${name}${detail ? ' — ' + detail : ''}`);
    }
}
const stummFehler = console.error;
const stummInfo = console.info;

/** Mock eines Blobs-Stores (strong, mit ETag und bedingtem Schreiben). */
function mockStore(name, optionen) {
    const daten = new Map();
    let zaehler = 0;
    const store = {
        name,
        optionen,
        daten,
        aufrufe: [],
        fehlerBei: null, // Name der Operation, die werfen soll
        konfliktBeiSchreiben: 0, // so viele bedingte Schreibversuche scheitern mit modified:false
        pruefeFehler(op) {
            store.aufrufe.push(op);
            if (store.fehlerBei === op) throw new Error(`Mock-Fehler ${name}/${op}`);
        },
        async get(k) {
            store.pruefeFehler('get');
            return daten.has(k) ? structuredClone(daten.get(k).data) : null;
        },
        async getWithMetadata(k) {
            store.pruefeFehler('getWithMetadata');
            return daten.has(k) ? { data: structuredClone(daten.get(k).data), etag: daten.get(k).etag } : null;
        },
        async setJSON(k, wert, opt) {
            store.pruefeFehler('setJSON');
            if (opt && store.konfliktBeiSchreiben > 0) {
                store.konfliktBeiSchreiben--;
                return { modified: false };
            }
            if (opt?.onlyIfNew && daten.has(k)) return { modified: false };
            if (opt?.onlyIfMatch && daten.get(k)?.etag !== opt.onlyIfMatch) return { modified: false };
            const etag = `e${++zaehler}`;
            daten.set(k, { data: structuredClone(wert), etag });
            return { modified: true, etag };
        },
        async delete(k) {
            store.pruefeFehler('delete');
            daten.delete(k);
        },
        async list({ prefix } = {}) {
            store.pruefeFehler('list');
            return { blobs: [...daten.keys()].filter((k) => k.startsWith(prefix ?? '')).sort().map((key) => ({ key })) };
        },
    };
    return store;
}

/** Mock-Umgebung: getStore liefert je Aufruf einen Store-Handle über denselben Datenbestand je Name. */
function mockUmgebung({ nurDemo = false, orderFehlt = false } = {}) {
    const stores = {};
    const aufrufe = [];
    globalThis.__mockGetStore = (o) => {
        aufrufe.push({ name: o.name, consistency: o.consistency });
        if (o.name === 'onecall-orders-ia-v3' && orderFehlt) throw new Error('MissingBlobsEnvironmentError (Mock)');
        if (nurDemo && o.name !== 'demo') throw new Error('nicht erwartet');
        return (stores[o.name] ??= mockStore(o.name, o));
    };
    return { stores, aufrufe };
}
function keinBlobs() {
    globalThis.__mockGetStore = () => {
        throw new Error('MissingBlobsEnvironmentError (Mock)');
    };
}
keinBlobs();

const sp = await import('../src/lib/demo/speicher.ts');
const AUFTRAG = 'onecall-orders-ia-v3';

try {
    /* ---------------- reines Routing ---------------- */
    {
        pruefe('Name des Auftrags-Stores', sp.AUFTRAG_STORE_NAME === AUFTRAG && sp.DEMO_STORE_NAME === 'demo');
        const f = sp.blobStoreFuerSchluessel;
        pruefe('Routing auftrag/', f('auftrag/d-20261217-abcdef0123456789') === AUFTRAG);
        pruefe('Routing warteschlange/', f('warteschlange/00001765929600000-d-x') === AUFTRAG);
        pruefe('Routing Grossbuchstaben bleiben im Auftrags-Store', f('AUFTRAG/x') === AUFTRAG && f('Warteschlange/x') === AUFTRAG);
        for (const k of ['scan/s1', 'limit/2026-12-17/scan-ab', 'meta/aufgeraeumt', 'handelsregister/s1', 'auftragx/y', 'x/auftrag/y']) {
            pruefe(`Routing ${k} → demo`, f(k) === 'demo', f(k));
        }
        const p = sp.blobStoreFuerPraefix;
        pruefe('Präfix auftrag/ und warteschlange/', p('auftrag/') === AUFTRAG && p('warteschlange/') === AUFTRAG);
        pruefe('Präfix scan/, limit/, handelsregister/ → demo', ['scan/', 'limit/', 'handelsregister/', 'limit/2026'].every((x) => p(x) === 'demo'));
        for (const x of ['', 'a', 'auf', 'w', 'warte']) {
            let geworfen = false;
            try {
                p(x);
            } catch {
                geworfen = true;
            }
            pruefe(`Mehrdeutiges Präfix «${x}» wirft`, geworfen);
        }
        pruefe('Präfix scan/meta ohne Treffer → demo', p('s') === 'demo' && p('meta') === 'demo');
    }

    /* ---------------- alle Operationen im richtigen Store ---------------- */
    {
        const env = mockUmgebung();
        console.error = () => undefined;
        const s = sp.speicher();
        pruefe('Blobs-Speicher', s.art === 'blobs');
        pruefe('Beide Stores strong gebaut', env.aufrufe.length === 2 && env.aufrufe.every((a) => a.consistency === 'strong') && env.aufrufe.map((a) => a.name).sort().join() === `demo,${AUFTRAG}`, JSON.stringify(env.aufrufe));
        const demo = env.stores.demo;
        const ord = env.stores[AUFTRAG];

        const mk = 'warteschlange/00000000000001-d-t1';
        await s.schreibe('auftrag/d-t1', { id: 'd-t1', ablauf: Date.now() + 1e6 });
        await s.schreibe(mk, { id: 'd-t1', ablauf: Date.now() + 1e6 });
        await s.schreibe('scan/t1', { ablauf: Date.now() + 1e6 });
        await s.schreibe('limit/2026-12-17/scan-aa', { n: 1, ablauf: Date.now() + 1e6 });
        pruefe('Schreiben: Aufträge nur im Auftrags-Store', ord.daten.has('auftrag/d-t1') && ord.daten.has(mk) && !demo.daten.has('auftrag/d-t1') && !demo.daten.has(mk));
        pruefe('Schreiben: Scan/Limit nur in demo', demo.daten.has('scan/t1') && demo.daten.has('limit/2026-12-17/scan-aa') && ord.daten.size === 2);

        pruefe('Lesen Auftrag', (await s.lese('auftrag/d-t1'))?.id === 'd-t1');
        pruefe('Lesen Marker', (await s.lese(mk))?.id === 'd-t1');
        pruefe('Lesen Scan', (await s.lese('scan/t1')) !== null);
        pruefe('Lesen nicht vorhanden', (await s.lese('auftrag/gibt-es-nicht')) === null);
        pruefe('leseGueltig Auftrag', (await sp.leseGueltig('auftrag/d-t1'))?.id === 'd-t1');

        pruefe('Auflisten warteschlange/ → Auftrags-Store', (await s.liste('warteschlange/')).join() === mk);
        pruefe('Auflisten auftrag/ → Auftrags-Store', (await s.liste('auftrag/')).join() === 'auftrag/d-t1');
        pruefe('Auflisten scan/ → demo', (await s.liste('scan/')).join() === 'scan/t1');
        pruefe('Auflisten limit/ → demo', (await s.liste('limit/')).length === 1);
        let amb = false;
        await s.liste('').catch(() => (amb = true));
        pruefe('Auflisten mit leerem Präfix wirft', amb);

        // atomar: Auftrags-Schlüssel (mit Konflikt und Wiederholung) und Limit-Schlüssel
        ord.konfliktBeiSchreiben = 2;
        const r = await s.aendereAtomar('auftrag/d-t2', (alt) => ({ wert: { n: (alt?.n ?? 0) + 1 }, ergebnis: 'neu' }));
        pruefe('Atomar Auftrag: Wiederholung nach Konflikt, im Auftrags-Store', r === 'neu' && ord.daten.get('auftrag/d-t2')?.data.n === 1 && !demo.daten.has('auftrag/d-t2'));
        await s.aendereAtomar('auftrag/d-t2', (alt) => ({ wert: { n: alt.n + 1 }, ergebnis: 1 }));
        pruefe('Atomar Auftrag: zweite Änderung mit ETag', ord.daten.get('auftrag/d-t2').data.n === 2);
        await s.aendereAtomar('limit/2026-12-17/scan-bb', () => ({ wert: { n: 1 }, ergebnis: 1 }));
        pruefe('Atomar Limit: in demo', demo.daten.has('limit/2026-12-17/scan-bb') && !ord.daten.has('limit/2026-12-17/scan-bb'));
        const ab = await s.aendereAtomar('auftrag/d-t3', () => ({ abbruch: 'nichts' }));
        pruefe('Atomar Abbruch schreibt nichts', ab === 'nichts' && !ord.daten.has('auftrag/d-t3'));

        await s.loesche(mk);
        await s.loesche('auftrag/d-t1');
        await s.loesche('scan/t1');
        pruefe('Löschen im jeweiligen Store', !ord.daten.has(mk) && !ord.daten.has('auftrag/d-t1') && !demo.daten.has('scan/t1') && demo.daten.has('limit/2026-12-17/scan-aa'));

        // jeder Aufruf baut die Stores neu (kein Singleton)
        const vorher = env.aufrufe.length;
        sp.speicher();
        sp.speicher();
        pruefe('Kein Singleton: je speicher() zwei neue getStore-Aufrufe', env.aufrufe.length === vorher + 4, String(env.aufrufe.length - vorher));
        pruefe('Alle getStore-Aufrufe strong', env.aufrufe.every((a) => a.consistency === 'strong'));
        pruefe('Nur die zwei bekannten Stores', env.aufrufe.every((a) => a.name === 'demo' || a.name === AUFTRAG));
        console.error = stummFehler;
    }

    /* ---------------- Aufräumen ---------------- */
    {
        const env = mockUmgebung();
        console.error = () => undefined;
        const s = sp.speicher();
        const alt = Date.now() - 1000;
        const neu = Date.now() + 1e6;
        await s.schreibe('auftrag/d-alt', { ablauf: alt });
        await s.schreibe('auftrag/d-neu', { ablauf: neu });
        await s.schreibe('warteschlange/00000000000002-d-alt', { ablauf: alt });
        await s.schreibe('scan/alt', { ablauf: alt });
        await s.schreibe('scan/neu', { ablauf: neu });
        await s.schreibe('limit/2026-12-16/scan-zz', { ablauf: alt });
        const demo = env.stores.demo;
        const ord = env.stores[AUFTRAG];
        const lief = await sp.aufraeumenGelegentlich();
        pruefe('Aufräumen lief', lief === true);
        pruefe('Aufräumen: abgelaufener Auftrag im Auftrags-Store gelöscht, gültiger bleibt', !ord.daten.has('auftrag/d-alt') && ord.daten.has('auftrag/d-neu'));
        pruefe('Aufräumen: Warteschlange wie bisher nicht angefasst', ord.daten.has('warteschlange/00000000000002-d-alt'));
        pruefe('Aufräumen: Scan/Limit in demo', !demo.daten.has('scan/alt') && demo.daten.has('scan/neu') && !demo.daten.has('limit/2026-12-16/scan-zz'));
        pruefe('Aufräumen: Meta in demo, nicht im Auftrags-Store', demo.daten.has('meta/aufgeraeumt') && !ord.daten.has('meta/aufgeraeumt'));
        pruefe('Aufräumen: zweiter Lauf übersprungen', (await sp.aufraeumenGelegentlich()) === false);
        // abgelaufener Auftrag beim Lesen: Löschung im Auftrags-Store
        await s.schreibe('auftrag/d-alt2', { ablauf: alt });
        pruefe('leseGueltig: abgelaufen → null', (await sp.leseGueltig('auftrag/d-alt2')) === null && !ord.daten.has('auftrag/d-alt2'));
        console.error = stummFehler;
    }

    /* ---------------- Fehler: kein Rückfall auf demo ---------------- */
    {
        for (const op of ['get', 'setJSON', 'delete', 'list', 'getWithMetadata']) {
            const env = mockUmgebung();
            console.error = () => undefined;
            const s = sp.speicher();
            const demo = env.stores.demo;
            const ord = env.stores[AUFTRAG];
            ord.fehlerBei = op;
            const demoVorher = demo.aufrufe.length;
            let fehler = false;
            try {
                if (op === 'get') await s.lese('auftrag/d-x');
                else if (op === 'setJSON') await s.schreibe('auftrag/d-x', { a: 1 });
                else if (op === 'delete') await s.loesche('auftrag/d-x');
                else if (op === 'list') await s.liste('warteschlange/');
                else await s.aendereAtomar('auftrag/d-x', () => ({ wert: { a: 1 }, ergebnis: 1 }));
            } catch {
                fehler = true;
            }
            pruefe(`Fehler ${op} im Auftrags-Store wird geworfen`, fehler);
            pruefe(`Fehler ${op}: demo unberührt, nichts in demo`, demo.aufrufe.length === demoVorher && demo.daten.size === 0);
            console.error = stummFehler;
        }
        // leseGueltig: Fehler beim Lesen wird nicht verschluckt
        {
            const env = mockUmgebung();
            console.error = () => undefined;
            sp.speicher();
            env.stores[AUFTRAG].fehlerBei = 'get';
            let fehler = false;
            await sp.leseGueltig('auftrag/d-x').catch(() => (fehler = true));
            pruefe('leseGueltig reicht Fehler des Auftrags-Stores weiter', fehler);
            console.error = stummFehler;
        }
        // Fehler im Demo-Store berühren den Auftrags-Store nicht
        {
            const env = mockUmgebung();
            console.error = () => undefined;
            const s = sp.speicher();
            env.stores.demo.fehlerBei = 'setJSON';
            let fehler = false;
            await s.schreibe('scan/x', {}).catch(() => (fehler = true));
            pruefe('Fehler in demo wird geworfen, Auftrags-Store unberührt', fehler && env.stores[AUFTRAG].aufrufe.length === 0);
            console.error = stummFehler;
        }
        // Atomarer Konflikt über alle Versuche → Fehler, kein Schreiben in demo
        {
            const env = mockUmgebung();
            console.error = () => undefined;
            const s = sp.speicher();
            env.stores[AUFTRAG].konfliktBeiSchreiben = 1000;
            const alt = Math.random;
            Math.random = () => 0;
            let fehler = false;
            await s.aendereAtomar('auftrag/d-k', () => ({ wert: { a: 1 }, ergebnis: 1 })).catch(() => (fehler = true));
            Math.random = alt;
            pruefe('Atomar: Dauerkonflikt wirft, demo leer', fehler && env.stores.demo.daten.size === 0);
            console.error = stummFehler;
        }
    }

    /* ---------------- Netlify: fail-closed, keine Dateien ---------------- */
    {
        // Auftrags-Store nicht bildbar, demo schon: auf Netlify wirft speicher(), lokal Datei-Rückfall
        const env = mockUmgebung({ orderFehlt: true });
        console.error = () => undefined;
        process.env.NETLIFY = 'true';
        let geworfen = false;
        try {
            sp.speicher();
        } catch {
            geworfen = true;
        }
        pruefe('Netlify, Auftrags-Store fehlt: speicher() wirft (kein Rückfall auf demo)', geworfen);
        keinBlobs();
        geworfen = false;
        try {
            sp.speicher();
        } catch {
            geworfen = true;
        }
        pruefe('Netlify ohne Blobs: speicher() wirft', geworfen);
        delete process.env.NETLIFY;
        console.error = stummFehler;
        pruefe('demo-Store wurde nie für Aufträge benutzt', !env.stores.demo || env.stores.demo.daten.size === 0);
    }

    /* ---------------- lokaler Datei-Rückfall unverändert ---------------- */
    {
        keinBlobs();
        const s = sp.speicher();
        pruefe('Lokal ohne Blobs: Datei-Speicher', s.art === 'datei');
        await s.schreibe('auftrag/d-lokal', { id: 'd-lokal', ablauf: Date.now() + 1e6 });
        await s.schreibe('warteschlange/00000000000003-d-lokal', { id: 'd-lokal', ablauf: Date.now() + 1e6 });
        await s.schreibe('scan/lokal', { ablauf: Date.now() + 1e6 });
        pruefe('Datei: lesen/auflisten wie bisher', (await s.lese('auftrag/d-lokal'))?.id === 'd-lokal' && (await s.liste('warteschlange/')).length === 1 && (await s.liste('')).length === 3);
        pruefe('Datei: atomar wie bisher', (await s.aendereAtomar('limit/2026-12-17/x', () => ({ wert: { n: 1 }, ergebnis: 'ok' }))) === 'ok');
        await s.loesche('auftrag/d-lokal');
        pruefe('Datei: löschen wie bisher', (await s.lese('auftrag/d-lokal')) === null);
        // auch lokal mit nur teilweise vorhandenen Blobs gibt es keinen Auftrags-Zugriff auf demo
        const env = mockUmgebung({ orderFehlt: true });
        const s2 = sp.speicher();
        pruefe('Lokal, Auftrags-Store fehlt: Datei-Speicher, demo-Mock ungenutzt', s2.art === 'datei' && (!env.stores.demo || env.stores.demo.aufrufe.length === 0));
    }

    /* ---------------- Zusammenfassung nachreichen ---------------- */
    {
        mockUmgebung();
        const au = await import('../src/lib/demo/auftraege.ts');
        const neu = () => au.erstelleAuftrag({ scan_id: 's-1234567890abcdef', nummer: '+41790000000', sprache: 'deutsch', profil: { firma: 'Muster AG' }, profil_bis: Date.now() + 1e6 });
        const meldung = (status, mehr = {}) => ({ status, grund: null, dauer_s: null, zusammenfassung: null, zeit: null, ...mehr });
        const a = await neu();
        await au.setzeStatus(a.id, meldung('beendet', { dauer_s: 83 }));
        const leer = await au.setzeStatus(a.id, meldung('beendet'));
        pruefe('Nachreichen: «beendet» ohne Zusammenfassung ändert nichts', leer.uebernommen === false && leer.auftrag.zusammenfassung === null);
        const nach = await au.setzeStatus(a.id, meldung('beendet', { zusammenfassung: 'Rückruf gewünscht.', dauer_s: 999, grund: 'x' }));
        const gelesen = await au.leseAuftrag(a.id);
        pruefe('Nachreichen: Zusammenfassung übernommen und gespeichert', nach.uebernommen === true && gelesen.zusammenfassung === 'Rückruf gewünscht.');
        pruefe('Nachreichen: Dauer, Grund, Nummer und Profil bleiben unverändert', gelesen.dauer_s === 83 && gelesen.grund === null && gelesen.nummer === null && gelesen.profil === null && gelesen.status === 'beendet');
        const zweite = await au.setzeStatus(a.id, meldung('beendet', { zusammenfassung: 'Anderer Text' }));
        pruefe('Nachreichen: nur einmal, kein Überschreiben', zweite.uebernommen === false && (await au.leseAuftrag(a.id)).zusammenfassung === 'Rückruf gewünscht.');
        const b = await neu();
        await au.setzeStatus(b.id, meldung('fehler', { grund: 'besetzt' }));
        const nachFehler = await au.setzeStatus(b.id, meldung('beendet', { zusammenfassung: 'Text' }));
        pruefe('Nachreichen: nach «fehler» nicht möglich', nachFehler.uebernommen === false && nachFehler.auftrag.status === 'fehler' && nachFehler.auftrag.zusammenfassung === null);
        const c = await neu();
        await au.setzeStatus(c.id, meldung('beendet', { zusammenfassung: 'Text' }));
        const zurueck = await au.setzeStatus(c.id, meldung('verbunden', { zusammenfassung: 'Neu' }));
        pruefe('Nachreichen: kein Rückschritt aus «beendet»', zurueck.uebernommen === false && zurueck.auftrag.status === 'beendet' && zurueck.auftrag.zusammenfassung === 'Text');
    }
} finally {
    console.error = stummFehler;
    console.info = stummInfo;
    rmSync(DIR, { recursive: true, force: true });
}

console.log(`${ok} Prüfungen ok, ${fehlerAnzahl} Fehler`);
process.exit(fehlerAnzahl === 0 ? 0 : 1);
