/**
 * Missbrauchsgrenzen der KI-Demo (Zähler in Blobs `limit/…`), neu gefasst in AUFTRAG-103.
 *
 * Scans:  je Gerät 8 pro Tag und 3 pro Stunde · je Adresse 10 pro Tag und 3 pro Stunde
 * Anrufe: gesamt 30 pro Tag · je Gerät 2 pro Tag · je Adresse 2 pro Tag · je Nummer 2 pro Tag
 *
 * Reihenfolge der Prüfung: gesamt → Gerät → Adresse → Nummer; innerhalb von Gerät bzw. Adresse
 * zuerst der Tag, dann die Stunde (ist das Tageslimit erreicht, stimmt nur die Meldung «morgen»).
 *
 * - «Tag» = Kalendertag in Zürich: Schlüssel `limit/{YYYYMMDD}/…`, gezählt werden nur Zeiten
 *   desselben Zürcher Tags (auch an Tagen mit 23 oder 25 Stunden).
 * - «Stunde» = gleitende 60 Minuten: Schlüssel `limit/stunde/…` (kein Neubeginn um Mitternacht).
 * - Gerät = Hash der Kennung aus dem signierten Cookie `demo_geraet` (lib/demo/geraet.ts).
 * - Adresse = Hash von `ipSchluessel()`: IPv6 → /64-Präfix (wechselnde Temporäradressen eines
 *   Mobilgeräts landen im selben Zähler), IPv4 → volle Adresse.
 * - Nummer = Hash der E.164-Nummer.
 *
 * Adresse, Gerät und Nummer werden nur als Hash (mit DEMO_TOKEN gesalzen) gespeichert und
 * geloggt (8 Zeichen): `[demo/limit] angenommen|abgewiesen art=scan|anruf regel=<name>
 * ip_art=v4|v6 ip=<hash8> geraet=<hash8> nummer=<hash8>`.
 *
 * Reservieren statt «prüfen, später zählen»: `reserviere(regeln, jetzt)` trägt die Zeit `jetzt` Regel für
 * Regel (in der Reihenfolge oben) atomar ein (speicher.ts `aendereAtomar`), aber nur, solange die aktiven
 * Zeiten der Regel unter `max` liegen. Ist eine Regel voll, gibt der Aufruf die bereits eingetragenen
 * Regeln wieder frei (genau ein Vorkommen von `jetzt`, ebenfalls atomar) und liefert die Abweisung; sonst
 * eine Reservierung mit `freigeben()` (mehrfacher Aufruf wirkt nur einmal).
 * - Scan (`scanErlaubt`): reserviert vor dem Abruf; der Platz bleibt verbraucht (auch wenn der Scan scheitert).
 * - Anruf (`anrufReservieren`): reserviert VOR dem Anlegen des Auftrags und zählt damit gleich — danach
 *   nicht nochmals zählen. Bei unsicherem Schreiben der Warteschlange wird NIE freigegeben (der Auftrag
 *   könnte trotzdem abgeholt werden); ein Platz ist zu streng, nie zu locker.
 * - Kompatibilität: `anrufPruefen` (nur lesen) und `anrufZaehlen` (atomar anhängen, ohne Prüfung) bleiben
 *   für ältere Tests und Aufrufer; die Anruf-Route verwendet sie nicht mehr.
 * Eine Abweisung, solange gleichzeitig eine andere Anfrage eine frühere Regel kurz belegt, ist möglich
 * (eher zu streng, nie zu locker).
 *
 * Testschalter: `DEMO_LIMITS_AUS=1` schaltet alle Limits ab — aber nur lokal. Auf Netlify
 * bleiben sie immer an (erkannt an NETLIFY, SITE_ID, dem Blobs-Kontext oder der Lambda-Laufzeit).
 */
import { isIPv4 } from 'node:net';
import { speicher } from './speicher';
import { hashe, ipSchluessel, MELDUNG, normalisiereIp, tagZuerich } from './api';
import { aufNetlifyLaufzeit } from './laufzeit';
import type { IpArt } from './typen';

const STUNDE = 60 * 60 * 1000;
const TAG = 24 * STUNDE;

/** Läuft der Code auf Netlify (Build oder Function)? Im Zweifel: ja. (Kriterium: laufzeit.ts) */
export function aufNetlify(): boolean {
    return aufNetlifyLaufzeit();
}

/** Limits aktiv? Nur lokal mit DEMO_LIMITS_AUS=1 abschaltbar. */
export function limitsAktiv(): boolean {
    return !(process.env.DEMO_LIMITS_AUS === '1' && !aufNetlify());
}

export const LIMITS = {
    scanProGeraetTag: 8,
    scanProGeraetStunde: 3,
    scanProIpTag: 10,
    scanProIpStunde: 3,
    anrufGesamtTag: 30,
    anrufProGeraetTag: 2,
    anrufProIpTag: 2,
    anrufProNummerTag: 2,
} as const;

export type RegelName = 'gesamt' | 'geraet_tag' | 'geraet_stunde' | 'ip_tag' | 'ip_stunde' | 'nummer_tag';

export interface Regel {
    name: RegelName;
    schluessel: string;
    max: number;
    fenster: 'tag' | 'stunde';
    /** Zürcher Kalendertag (YYYYMMDD) der Prüfung */
    tag: string;
    meldung: string;
}

/** Abweisung: Name der Regel (Log/Tests) und Klartext für den Besucher. */
export interface Entscheid {
    regel: RegelName;
    meldung: string;
}

/** Pseudonyme einer Anfrage (nie Klartext). */
export interface Pseudonyme {
    /** Hash von ipSchluessel(ip) (IPv6: /64) */
    ip_hash: string;
    ip_art: IpArt;
    /** Hash der Gerätekennung */
    geraet_hash: string;
    /** Hash der E.164-Nummer (nur beim Anruf) */
    nummer_hash: string | null;
}

interface Zaehler {
    zeiten: number[];
    ablauf: number;
}

// Nur exakt die Netlify-Verbindungsadresse. Weder Präfixe noch weitergeleitete Adressen.
// Serverseitige Konfiguration = zwei mit DEMO_TOKEN gesalzene Prüfwerte. Ein Anruf
// braucht zusätzlich die bereits geprüfte Zielnummer. Keine Ausnahme im gespeicherten Auftrag.
const bueroScan = new WeakSet<Pseudonyme>();
const bueroAnruf = new WeakSet<Pseudonyme>();

export function pseudonyme(d: { ip: string; geraetHash: string; nummer?: string | null }): Pseudonyme {
    const p: Pseudonyme = {
        ip_hash: hashe('ip:' + ipSchluessel(d.ip)),
        ip_art: normalisiereIp(d.ip).art,
        geraet_hash: d.geraetHash,
        nummer_hash: d.nummer ? hashe('nr:' + d.nummer) : null,
    };
    const cfg = process.env.ONECALL_OWNER_NET;
    if (cfg && /^[a-f0-9]{24},[a-f0-9]{24}$/.test(cfg) && aufNetlify() &&
        (process.env.DEMO_TOKEN?.length ?? 0) >= 16 && isIPv4(d.ip)) {
        const [netz, ziel] = cfg.split(',');
        const basis = 'office1:' + d.ip;
        if (netz === hashe(basis)) {
            if (!d.nummer) bueroScan.add(p);
            else if (ziel === hashe(basis + ':' + d.nummer)) bueroAnruf.add(p);
        }
    }
    return p;
}

/** Log-Zeile je Entscheid — nur Hash-Präfixe (8 Zeichen), nie Adresse oder Nummer im Klartext. */
export function limitZeile(entscheid: 'angenommen' | 'abgewiesen', art: 'scan' | 'anruf', regel: string, p: Pseudonyme): string {
    const kurz = (h: string | null) => (h ? h.slice(0, 8) : '-');
    return `[demo/limit] ${entscheid} art=${art} regel=${regel} ip_art=${p.ip_art} ip=${kurz(p.ip_hash)} geraet=${kurz(p.geraet_hash)} nummer=${kurz(p.nummer_hash)}`;
}

function aktiveZeiten(z: Zaehler | null, r: Regel, jetzt: number): number[] {
    const zeiten = Array.isArray(z?.zeiten) ? z.zeiten.filter((t) => typeof t === 'number' && Number.isFinite(t)) : [];
    if (r.fenster === 'stunde') return zeiten.filter((t) => jetzt - t < STUNDE);
    return zeiten.filter((t) => tagZuerich(new Date(t)) === r.tag);
}

/** Erste verletzte Regel in der vorgegebenen Reihenfolge (Zähler parallel gelesen). */
async function ersteVerletzte(regeln: Regel[], jetzt: number): Promise<Regel | null> {
    const werte = await Promise.all(regeln.map((r) => speicher().lese<Zaehler>(r.schluessel)));
    for (let i = 0; i < regeln.length; i++) {
        if (aktiveZeiten(werte[i], regeln[i], jetzt).length >= regeln[i].max) return regeln[i];
    }
    return null;
}

/** Ergebnis einer Reservierung — Platz (mit `freigeben`, mehrfacher Aufruf wirkt nur einmal) oder die erste volle Regel. */
export type Reservierung = { ok: true; freigeben: () => Promise<void> } | { ok: false; entscheid: Entscheid };

const ablaufFuer = (r: Regel, jetzt: number) => jetzt + (r.fenster === 'stunde' ? STUNDE : TAG) + TAG;

/** `jetzt` atomar eintragen, wenn die Regel nicht voll ist (alte Zeiten fallen dabei weg). true = eingetragen. */
function trageEin(r: Regel, jetzt: number): Promise<boolean> {
    return speicher().aendereAtomar<Zaehler, boolean>(r.schluessel, (alt) => {
        const aktiv = aktiveZeiten(alt, r, jetzt);
        if (aktiv.length >= r.max) return { abbruch: false };
        return { wert: { zeiten: [...aktiv, jetzt], ablauf: ablaufFuer(r, jetzt) }, ergebnis: true };
    });
}

/** Genau ein Vorkommen von `jetzt` atomar entfernen (Freigabe einer Reservierung). */
function trageAus(r: Regel, jetzt: number): Promise<void> {
    return speicher().aendereAtomar<Zaehler, void>(r.schluessel, (alt) => {
        const zeiten = Array.isArray(alt?.zeiten) ? [...alt.zeiten] : [];
        const i = zeiten.indexOf(jetzt);
        if (i < 0) return { abbruch: undefined };
        zeiten.splice(i, 1);
        return { wert: { zeiten, ablauf: typeof alt?.ablauf === 'number' ? alt.ablauf : ablaufFuer(r, jetzt) }, ergebnis: undefined };
    });
}

/**
 * Regeln in der vorgegebenen Reihenfolge atomar reservieren (siehe Kopf).
 * Volle Regel → bereits eingetragene Regeln dieses Aufrufs wieder frei, Abweisung mit dieser Regel.
 * Speicherfehler → bereits sicher Eingetragenes freigeben (so gut es geht) und weiterwerfen; die Regel,
 * deren Schreiben unsicher ausging, wird nie freigegeben.
 */
export async function reserviere(regeln: Regel[], jetzt: number): Promise<Reservierung> {
    const eingetragen: Regel[] = [];
    const gibFrei = async () => {
        for (const r of [...eingetragen].reverse()) await trageAus(r, jetzt);
        eingetragen.length = 0;
    };
    try {
        for (const r of regeln) {
            if (!(await trageEin(r, jetzt))) {
                // Misslingt die Freigabe, bleibt ein Platz belegt (zu streng) — die Abweisung gilt trotzdem
                await gibFrei().catch((e) => console.error('[demo/limit] Freigabe fehlgeschlagen:', e instanceof Error ? e.message : e));
                return { ok: false, entscheid: { regel: r.name, meldung: r.meldung } };
            }
            eingetragen.push(r);
        }
    } catch (e) {
        await gibFrei().catch(() => undefined);
        throw e;
    }
    const platz = [...eingetragen];
    let frei = false;
    return {
        ok: true,
        freigeben: async () => {
            if (frei) return;
            frei = true;
            for (const r of [...platz].reverse()) await trageAus(r, jetzt);
        },
    };
}

/** Kompatibilität (`anrufZaehlen`): `jetzt` atomar anhängen, ohne Prüfung gegen `max`. */
async function zaehle(regeln: Regel[], jetzt: number): Promise<void> {
    await Promise.all(
        regeln.map((r) =>
            speicher().aendereAtomar<Zaehler, void>(r.schluessel, (alt) => ({
                wert: { zeiten: [...aktiveZeiten(alt, r, jetzt), jetzt], ablauf: ablaufFuer(r, jetzt) },
                ergebnis: undefined,
            })),
        ),
    );
}

/** Regeln eines Scans: Gerät (Tag, Stunde) → Adresse (Tag, Stunde). */
export function scanRegeln(p: Pseudonyme, jetzt = new Date()): Regel[] {
    if (bueroScan.has(p)) return [];
    const tag = tagZuerich(jetzt);
    return [
        { name: 'geraet_tag', schluessel: `limit/${tag}/scan-geraet-${p.geraet_hash}`, max: LIMITS.scanProGeraetTag, fenster: 'tag', tag, meldung: MELDUNG.limitScanTag },
        { name: 'geraet_stunde', schluessel: `limit/stunde/scan-geraet-${p.geraet_hash}`, max: LIMITS.scanProGeraetStunde, fenster: 'stunde', tag, meldung: MELDUNG.limitScanIp },
        { name: 'ip_tag', schluessel: `limit/${tag}/scan-ip-${p.ip_hash}`, max: LIMITS.scanProIpTag, fenster: 'tag', tag, meldung: MELDUNG.limitScanTag },
        { name: 'ip_stunde', schluessel: `limit/stunde/scan-ip-${p.ip_hash}`, max: LIMITS.scanProIpStunde, fenster: 'stunde', tag, meldung: MELDUNG.limitScanIp },
    ];
}

/** Regeln eines Anrufs: gesamt → Gerät → Adresse → Nummer (alle je Zürcher Tag). */
export function anrufRegeln(p: Pseudonyme, jetzt = new Date()): Regel[] {
    const tag = tagZuerich(jetzt);
    const regeln: Regel[] = [
        { name: 'gesamt', schluessel: `limit/${tag}/gesamt`, max: LIMITS.anrufGesamtTag, fenster: 'tag', tag, meldung: MELDUNG.limitGesamt },
        { name: 'geraet_tag', schluessel: `limit/${tag}/anruf-geraet-${p.geraet_hash}`, max: LIMITS.anrufProGeraetTag, fenster: 'tag', tag, meldung: MELDUNG.limitAnrufGeraet },
        { name: 'ip_tag', schluessel: `limit/${tag}/anruf-ip-${p.ip_hash}`, max: LIMITS.anrufProIpTag, fenster: 'tag', tag, meldung: MELDUNG.limitAnrufGeraet },
    ];
    if (p.nummer_hash) {
        regeln.push({ name: 'nummer_tag', schluessel: `limit/${tag}/nummer-${p.nummer_hash}`, max: LIMITS.anrufProNummerTag, fenster: 'tag', tag, meldung: MELDUNG.limitNummer });
    }
    // Die zentrale Kostengrenze bleibt auch bei eigenen Rückrufen bestehen.
    return bueroAnruf.has(p) ? regeln.slice(0, 1) : regeln;
}

/** Prüft und zählt einen Scan atomar (Reservierung, der Platz bleibt verbraucht). Liefert die Abweisung (Regel + Klartext) oder null. */
export async function scanErlaubt(p: Pseudonyme, jetzt = new Date()): Promise<Entscheid | null> {
    if (!limitsAktiv()) {
        console.info(limitZeile('angenommen', 'scan', 'aus', p));
        return null;
    }
    const r = await reserviere(scanRegeln(p, jetzt), jetzt.getTime());
    if (!r.ok) {
        console.info(limitZeile('abgewiesen', 'scan', r.entscheid.regel, p));
        return r.entscheid;
    }
    console.info(limitZeile('angenommen', 'scan', '-', p));
    return null;
}

/**
 * Reserviert einen Anruf-Platz (gesamt → Gerät → Adresse → Nummer) atomar, VOR dem Anlegen des Auftrags;
 * zählt damit zugleich (danach nicht nochmals `anrufZaehlen`). Wirft bei Speicherfehlern.
 * `DEMO_LIMITS_AUS=1` (nur lokal): sofort angenommen, `freigeben` tut nichts.
 */
export async function anrufReservieren(p: Pseudonyme, jetzt = new Date()): Promise<Reservierung> {
    if (!limitsAktiv()) {
        console.info(limitZeile('angenommen', 'anruf', 'aus', p));
        return { ok: true, freigeben: async () => undefined };
    }
    const r = await reserviere(anrufRegeln(p, jetzt), jetzt.getTime());
    console.info(r.ok ? limitZeile('angenommen', 'anruf', '-', p) : limitZeile('abgewiesen', 'anruf', r.entscheid.regel, p));
    return r;
}

/** Kompatibilität: Prüft einen Anruf (ohne zu zählen). Die Route reserviert stattdessen mit `anrufReservieren`. */
export async function anrufPruefen(p: Pseudonyme, jetzt = new Date()): Promise<Entscheid | null> {
    if (!limitsAktiv()) return null;
    const r = await ersteVerletzte(anrufRegeln(p, jetzt), jetzt.getTime());
    if (!r) return null;
    console.info(limitZeile('abgewiesen', 'anruf', r.name, p));
    return { regel: r.name, meldung: r.meldung };
}

/** Kompatibilität: Zählt einen angenommenen Anruf atomar, ohne zu prüfen; wirft bei Speicherfehlern. Nicht zusätzlich zu `anrufReservieren` aufrufen (doppelt gezählt). */
export async function anrufZaehlen(p: Pseudonyme, jetzt = new Date()): Promise<void> {
    if (!limitsAktiv()) {
        console.info(limitZeile('angenommen', 'anruf', 'aus', p));
        return;
    }
    await zaehle(anrufRegeln(p, jetzt), jetzt.getTime());
    console.info(limitZeile('angenommen', 'anruf', '-', p));
}
