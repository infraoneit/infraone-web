/**
 * Gemeinsame Hilfen der Demo-API-Routen (AUFTRAG-092).
 */
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { IpArt } from './typen';
import { aufNetlifyLaufzeit } from './laufzeit';

export const KEIN_CACHE = { 'Cache-Control': 'no-store, max-age=0' };

export function antwort(daten: unknown, status = 200, kopf: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(daten), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...KEIN_CACHE, ...kopf },
    });
}

export function fehler(text: string, status: number): Response {
    return antwort({ fehler: text }, status);
}

/** AUFTRAG-112: Kennung der 409-Antwort für Scans, die erst die Vorprüfung haben (Firma nicht bestätigt, kein Vollscan). */
export const CODE_SCAN_UNVOLLSTAENDIG = 'scan_unvollstaendig';

/** AUFTRAG-112: 409 {code: «scan_unvollstaendig», fehler: MELDUNG.scanUnvollstaendig} */
export function scanUnvollstaendig(): Response {
    return antwort({ code: CODE_SCAN_UNVOLLSTAENDIG, fehler: MELDUNG.scanUnvollstaendig }, 409);
}

/** Liest einen JSON-Körper mit Grössenlimit; null bei Fehler. */
export async function leseJson(req: Request, maxBytes = 10_000): Promise<Record<string, unknown> | null> {
    const laenge = Number(req.headers.get('content-length') || 0);
    if (laenge > maxBytes) return null;
    try {
        const text = await req.text();
        if (text.length > maxBytes) return null;
        const wert = JSON.parse(text);
        return wert && typeof wert === 'object' && !Array.isArray(wert) ? (wert as Record<string, unknown>) : null;
    } catch {
        return null;
    }
}

/**
 * Client-IP. Auf Netlify zählt nur `x-nf-client-connection-ip` (setzt Netlify selbst); frei erfindbare
 * Köpfe (`x-forwarded-for`, `x-real-ip`) dienen nie als Identität (sonst Limits umgehbar) und gelten
 * nur lokal ohne Netlify als Rückfall. Ohne verwertbare Adresse → «lokal» (gemeinsamer Zähler).
 */
export function clientIp(req: Request): string {
    const nf = req.headers.get('x-nf-client-connection-ip')?.trim();
    if (nf && nf.length <= 64) return nf;
    if (aufNetlifyLaufzeit()) return 'lokal';
    const xff = req.headers.get('x-forwarded-for');
    if (xff) return xff.split(',')[0].trim().slice(0, 64) || 'lokal';
    return req.headers.get('x-real-ip')?.trim().slice(0, 64) || 'lokal';
}

/** IPv6 in 8 Gruppen à 16 Bit (auch mit IPv4-Schwanz wie ::ffff:1.2.3.4); null, wenn keine IPv6. */
function ipv6Gruppen(s: string): number[] | null {
    if (isIP(s) !== 6) return null;
    let text = s;
    const v4 = text.match(/:(\d{1,3}(?:\.\d{1,3}){3})$/);
    if (v4) {
        const b = v4[1].split('.').map(Number);
        text = `${text.slice(0, -v4[1].length)}${((b[0] << 8) | b[1]).toString(16)}:${((b[2] << 8) | b[3]).toString(16)}`;
    }
    const [links, rechts] = text.includes('::') ? text.split('::') : [text, null];
    const teil = (t: string) => (t ? t.split(':').map((g) => parseInt(g, 16)) : []);
    const a = teil(links);
    const z = rechts === null ? [] : teil(rechts);
    const gruppen = rechts === null ? a : [...a, ...new Array(8 - a.length - z.length).fill(0), ...z];
    return gruppen.length === 8 && gruppen.every((g) => Number.isInteger(g) && g >= 0 && g <= 0xffff) ? gruppen : null;
}

/**
 * AUFTRAG-103: Adresse normalisieren — Kleinbuchstaben, Klammern/Port und Zone-ID («%eth0»)
 * entfernen, IPv4-gemappte IPv6 (`::ffff:a.b.c.d`) als IPv4. Keine gültige Adresse (z. B. «lokal»)
 * → Art «unbekannt».
 */
export function normalisiereIp(roh: string): { ip: string; art: IpArt } {
    let s = String(roh ?? '').trim().toLowerCase();
    const klammer = s.match(/^\[([^\]]+)\](?::\d+)?$/);
    if (klammer) s = klammer[1];
    const v4Port = s.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
    if (v4Port) s = v4Port[1];
    const zone = s.indexOf('%');
    if (zone >= 0) s = s.slice(0, zone);
    if (isIP(s) === 4) return { ip: s, art: 'v4' };
    const g = ipv6Gruppen(s);
    if (g) {
        if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {
            return { ip: `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`, art: 'v4' };
        }
        return { ip: g.map((x) => x.toString(16)).join(':'), art: 'v6' };
    }
    return { ip: s || 'unbekannt', art: 'unbekannt' };
}

/**
 * AUFTRAG-103: Schlüssel der Adress-Limits. IPv6 → /64-Präfix (Mobilgeräte wechseln die
 * Temporäradresse innerhalb ihres /64), IPv4 → volle Adresse. Nur gehasht speichern/loggen.
 */
export function ipSchluessel(roh: string): string {
    const { ip, art } = normalisiereIp(roh);
    if (art !== 'v6') return ip;
    return `${ip.split(':').slice(0, 4).join(':')}::/64`;
}

/** Pseudonym für Zähler (IP/Nummer werden nie im Klartext gespeichert). */
export function hashe(wert: string): string {
    const salz = process.env.DEMO_TOKEN || 'infraone-demo';
    return createHash('sha256').update(`${salz}|${wert}`).digest('hex').slice(0, 24);
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Kryptografisch zufällige Zeichenkette [a-z0-9] (gleichverteilt). */
export function zufall(laenge: number): string {
    let s = '';
    for (let i = 0; i < laenge; i++) s += ALPHABET[randomInt(ALPHABET.length)];
    return s;
}

/* ------------------------------------------------------------------ */
/* Empfänger-Adresse der Anlage (nur Netlify-Kopf, fail-closed)        */
/* ------------------------------------------------------------------ */

const STRENG_V4 = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const EMPFAENGER_MAX = 16;

/**
 * Strenge Einzeladresse: reines IPv4 (ohne führende Nullen) oder IPv6, nichts sonst — keine Klammern, kein
 * Port, keine Zone («%…»), kein CIDR («/…»), keine Liste, kein Hostname. Ergebnis kanonisch (IPv6 voll
 * ausgeschrieben in Kleinbuchstaben, IPv4-gemappte IPv6 als IPv4); die unspezifizierte Adresse gilt als ungültig.
 */
function strengeIp(roh: unknown): string | null {
    if (typeof roh !== 'string' || roh.length === 0 || roh.length > 45) return null;
    if (!/^[0-9a-fA-F:.]+$/.test(roh)) return null;
    const s = roh.toLowerCase();
    if (STRENG_V4.test(s)) return s === '0.0.0.0' ? null : s;
    if (s.includes('.') && !STRENG_V4.test(s.slice(s.lastIndexOf(':') + 1))) return null;
    const g = ipv6Gruppen(s);
    if (!g) return null;
    if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {
        const v4 = `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
        return v4 === '0.0.0.0' ? null : v4;
    }
    if (g.every((x) => x === 0)) return null;
    return g.map((x) => x.toString(16)).join(':');
}

export type EmpfaengerStand = { art: 'aus' } | { art: 'ok'; ips: string[] } | { art: 'fehler' };

/**
 * Liest `ONECALL_RECEIVER_IP` (eine oder mehrere genaue Adressen, durch Komma getrennt).
 * - nicht gesetzt, nicht auf Netlify → «aus» (Offline-Testbetrieb)
 * - nicht gesetzt auf Netlify, oder gesetzt aber leer/fehlerhaft (ein ungültiger Eintrag genügt) → «fehler»
 * - sonst → «ok» mit den kanonischen Adressen
 */
export function empfaengerKonfig(env: NodeJS.ProcessEnv = process.env): EmpfaengerStand {
    const roh = env.ONECALL_RECEIVER_IP;
    if (roh === undefined) return aufNetlifyLaufzeit(env) ? { art: 'fehler' } : { art: 'aus' };
    if (typeof roh !== 'string' || roh.length > 1024) return { art: 'fehler' };
    const teile = roh.split(',').map((t) => t.trim());
    if (teile.length > EMPFAENGER_MAX) return { art: 'fehler' };
    const ips = new Set<string>();
    for (const t of teile) {
        const ip = strengeIp(t);
        if (!ip) return { art: 'fehler' };
        ips.add(ip);
    }
    return { art: 'ok', ips: [...ips] };
}

/** Ist `ONECALL_RECEIVER_IP` gesetzt (gleich welchen Werts)? */
export function empfaengerIpGesetzt(env: NodeJS.ProcessEnv = process.env): boolean {
    return env.ONECALL_RECEIVER_IP !== undefined;
}

/**
 * Darf die Anlage Aufträge annehmen? Nein bei fehlender/fehlerhafter Empfänger-Konfiguration auf Netlify
 * (bzw. sobald die Variable gesetzt, aber ungültig ist) und bei `ONECALL_DEMO_PAUSED=1`.
 */
export function empfaengerBereit(env: NodeJS.ProcessEnv = process.env): boolean {
    if (String(env.ONECALL_DEMO_PAUSED ?? '').trim() === '1') return false;
    if (getrennterEmpfang(env) && (!/^[a-f0-9]{64}$/.test(env.ONECALL_IA_PROOF ?? '') || (env.DEMO_TOKEN?.length ?? 0) < 16)) return false;
    return empfaengerKonfig(env).art !== 'fehler';
}

function gleichZeitkonstant(a: string, b: string): boolean {
    return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

/**
 * Stimmt die von Netlify gesetzte Verbindungsadresse (`x-nf-client-connection-ip`, nie ein Weiterleitungskopf)
 * genau mit einer erlaubten Adresse überein? Doppelte Köpfe (zusammengeführt mit «, »), Zone, Port, CIDR,
 * Hostnamen, fehlender Kopf oder fehlerhafte Konfiguration → false. Ohne Variable und ohne Netlify → true.
 */
export function empfaengerErlaubt(req: Request, env: NodeJS.ProcessEnv = process.env): boolean {
    const k = empfaengerKonfig(env);
    if (k.art === 'aus') return true;
    if (k.art === 'fehler') return false;
    const ip = strengeIp(req.headers.get('x-nf-client-connection-ip'));
    if (!ip) return false;
    let treffer = false;
    for (const e of k.ips) if (gleichZeitkonstant(ip, e)) treffer = true;
    return treffer;
}

/** Auf Netlify ausschliesslich die getrennte Auftragsannahme. */
export function getrennterEmpfang(env: NodeJS.ProcessEnv = process.env): boolean {
    return aufNetlifyLaufzeit(env) || env.ONECALL_IA_PROOF !== undefined;
}

function kennung(req: Request): string {
    const m = (req.headers.get('authorization') ?? '').match(/^Bearer\s+([^\s,]{16,512})$/i);
    return m?.[1] ?? '';
}

/** Alte Abholer dürfen nur eine leere Liste erhalten. Keine Status- oder Leserechte. */
export function alterAbholer(req: Request): boolean {
    if (!getrennterEmpfang() || !empfaengerErlaubt(req)) return false;
    const alt = process.env.DEMO_TOKEN;
    return !!alt && alt.length >= 16 && gleichZeitkonstant(kennung(req), alt);
}

export function pruefeBearer(req: Request): boolean {
    if (!empfaengerErlaubt(req)) return false;
    const token = process.env.DEMO_TOKEN;
    if (!token || token.length < 16) return false;
    const wert = kennung(req);
    if (!getrennterEmpfang()) return gleichZeitkonstant(wert, token);
    const pruefwert = process.env.ONECALL_IA_PROOF ?? '';
    if (!/^[a-f0-9]{64}$/.test(wert) || !/^[a-f0-9]{64}$/.test(pruefwert) || gleichZeitkonstant(wert, token)) return false;
    return timingSafeEqual(createHash('sha256').update(wert).digest(), Buffer.from(pruefwert, 'hex'));
}

function teileZuerich(d: Date) {
    const f = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Zurich',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
    const t = Object.fromEntries(f.formatToParts(d).map((p) => [p.type, p.value]));
    return t as Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', string>;
}

/** ISO-8601 mit Zürcher Offset, z. B. 2026-10-22T10:15:00+02:00 */
export function isoZuerich(d = new Date()): string {
    const t = teileZuerich(d);
    const lokal = Date.UTC(+t.year, +t.month - 1, +t.day, +t.hour, +t.minute, +t.second);
    const offsetMin = Math.round((lokal - Math.floor(d.getTime() / 1000) * 1000) / 60000);
    const vz = offsetMin >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMin);
    return `${t.year}-${t.month}-${t.day}T${t.hour}:${t.minute}:${t.second}${vz}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** Kalendertag in Zürich, z. B. 20261022 */
export function tagZuerich(d = new Date()): string {
    const t = teileZuerich(d);
    return `${t.year}${t.month}${t.day}`;
}

/**
 * ALT (vor der OneCall-Demo ohne Handelsregister): Turnstile nur aktiv, wenn Site-Key UND Secret gesetzt
 * sind, sonst «erlaubt». Die Demo-Routen verwenden das NICHT mehr — sie prüfen ausschliesslich mit
 * `pruefeTurnstileToken` aus turnstile.ts (Pflicht, Aktion, Hostname, Einmal-Einlösung, fail-closed).
 */
export function turnstileAktiv(): boolean {
    return !!(process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET);
}

export async function pruefeTurnstile(token: unknown, ip: string): Promise<boolean> {
    if (!turnstileAktiv()) return true;
    if (typeof token !== 'string' || !token || token.length > 2048) return false;
    try {
        const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET as string, response: token });
        if (ip && ip !== 'lokal') body.set('remoteip', ip);
        const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            body,
            signal: AbortSignal.timeout(5000),
        });
        const daten = (await res.json()) as { success?: boolean };
        return daten.success === true;
    } catch {
        return false;
    }
}

/* ------------------------------------------------------------------ */
/* Texte für Fehlermeldungen (an den Besucher)                         */
/* ------------------------------------------------------------------ */

export const MELDUNG = {
    urlUngueltig: 'Bitte geben Sie eine gültige Website-Adresse ein, z. B. muster-ag.ch.',
    urlGesperrt: 'Diese Adresse können wir nicht prüfen. Bitte geben Sie eine öffentliche Website ein.',
    // AUFTRAG-112: Inhaltsfilter (Sperrliste / Cloudflare for Families), wortgleich
    urlInhalt: 'Diese Website können wir für die Demo nicht verwenden. Bitte geben Sie die Website Ihrer Firma ein.',
    // AUFTRAG-112: Vorprüfungs-Scan (Firma noch nicht bestätigt, Vollscan fehlt), wortgleich
    scanUnvollstaendig: 'Ihr Assistent wird noch vorbereitet. Bitte bestätigen Sie zuerst Ihre Firma und warten Sie einen Moment.',
    nichtErreichbar: 'Diese Website konnten wir nicht erreichen. Prüfen Sie die Adresse oder versuchen Sie es gleich nochmals.',
    status: 'Diese Website antwortet nicht wie erwartet. Prüfen Sie die Adresse oder versuchen Sie eine andere Seite.',
    keinHtml: 'Unter dieser Adresse finden wir keine Webseite. Prüfen Sie die Adresse.',
    scanAbgelaufen: 'Ihr Assistent ist abgelaufen. Bitte geben Sie Ihre Website nochmals ein.',
    nummerFormat: 'Bitte geben Sie eine gültige Schweizer oder Liechtensteiner Telefonnummer ein.',
    nummerLand: 'Der Testanruf ist nur an Schweizer und Liechtensteiner Nummern möglich.',
    nummerSonderdienst: 'An Mehrwert- und Sondernummern können wir nicht anrufen.',
    einwilligung: 'Bitte bestätigen Sie, dass Sie den Testanruf erhalten möchten.',
    einwilligungGespraech: 'Bitte bestätigen Sie, dass Sie das Testgespräch führen möchten.',
    turnstile: 'Die Sicherheitsprüfung hat nicht geklappt. Bitte laden Sie die Seite neu.',
    turnstileFehlt: 'Bitte bestätigen Sie zuerst die Sicherheitsprüfung.',
    turnstileVerwendet: 'Diese Sicherheitsprüfung wurde bereits verwendet. Bitte warten Sie einen Moment und bestätigen Sie sie nochmals.',
    turnstileNichtVerfuegbar: 'Die Sicherheitsprüfung ist im Moment nicht verfügbar. Bitte versuchen Sie es in einigen Minuten nochmals oder rufen Sie uns an: 052 222 18 18.',
    scanBindung: 'Dieser Assistent gehört zu einem anderen Browser, oder Ihr Browser blockiert Cookies. Bitte erlauben Sie Cookies und geben Sie Ihre Website nochmals ein.',
    handelsregisterEntfernt: 'Der Handelsregister-Abgleich wird nicht mehr verwendet.',
    allgemein: 'Das hat leider nicht geklappt. Bitte versuchen Sie es gleich nochmals.',
    limitScanIp: 'Sie haben in der letzten Stunde bereits drei Websites getestet. Bitte versuchen Sie es später wieder oder rufen Sie uns an: 052 222 18 18.',
    // AUFTRAG-103: Scan je Gerät oder Adresse und Tag (wortgleich)
    limitScanTag: 'Von diesem Gerät wurden heute bereits mehrere Websites getestet. Bitte versuchen Sie es morgen wieder oder rufen Sie uns an: 052 222 18 18.',
    // AUFTRAG-103: Anruf je Gerät oder Adresse und Tag (wortgleich; ersetzt die frühere Stunden-Meldung je Anschluss)
    limitAnrufGeraet: 'Von diesem Gerät wurden heute bereits zwei Testanrufe angefordert. Gerne zeigen wir Ihnen den Assistenten persönlich: 052 222 18 18.',
    limitNummer: 'Diese Nummer hat heute bereits zwei Testanrufe erhalten. Gerne zeigen wir Ihnen den Assistenten persönlich: 052 222 18 18.',
    limitGesamt: 'Für heute sind alle Testanrufe vergeben. Versuchen Sie es morgen wieder oder rufen Sie uns an: 052 222 18 18.',
} as const;
