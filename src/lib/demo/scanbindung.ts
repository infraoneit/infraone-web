/**
 * Bindung eines Scans an den Browser, der ihn ausgelöst hat (OneCall-Demo).
 *
 * Bezahlte Folgeaktionen (Profil/KI, Übersetzung, Rückruf) gelten nur für den Browser, der den Scan
 * gestartet hat — wer eine `scan_id` kennt (Link, Log, Screenshot), kann damit weder KI-Kosten noch
 * Anrufe auslösen.
 *
 * - Cookie `onecall_scan_bind`: 32 Zufallsbytes (base64url, 43 Zeichen), `HttpOnly`, `SameSite=Strict`,
 *   `Path=/api/demo`, `Max-Age` 2 h (wie der Scan), `Secure` auf Netlify. Ein Browser behält sein Token für
 *   alle seine Scans; es steht nie in einer Antwort.
 * - Der Scan trägt serverseitig nur den SHA-256 des Tokens (`scanbindung/{scan_id}`, Lebensdauer wie der Scan).
 * - Prüfung zeitkonstant. Kein Cookie, unbekannter Scan oder abweichendes Token → `false` (fail-closed).
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { antwort, MELDUNG } from './api';
import { aufNetlifyLaufzeit } from './laufzeit';

export const BINDUNG_COOKIE = 'onecall_scan_bind';
export const BINDUNG_PFAD = '/api/demo';
export const BINDUNG_MAX_AGE_S = 2 * 60 * 60;
export const CODE_SCAN_BINDUNG = 'scan_bindung';

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const SCAN_ID_RE = /^s-[a-z0-9]{16}$/;

export interface BindungsSpeicher {
    lese<T>(schluessel: string): Promise<T | null>;
    schreibe(schluessel: string, wert: unknown): Promise<void>;
}

interface BindungsEintrag {
    hash: string;
    ablauf: number;
}

async function standardSpeicher(): Promise<BindungsSpeicher> {
    return (await import('./speicher')).speicher();
}

export function neuesBindungsToken(): string {
    return randomBytes(32).toString('base64url');
}

export function bindungsHash(token: string): string {
    return createHash('sha256').update(`onecall-bind|${token}`).digest('hex');
}

function leseCookie(req: Request, name: string): string | null {
    const kopf = req.headers.get('cookie');
    if (!kopf || kopf.length > 4096) return null;
    for (const teil of kopf.split(';')) {
        const i = teil.indexOf('=');
        if (i < 0) continue;
        if (teil.slice(0, i).trim() === name) return teil.slice(i + 1).trim();
    }
    return null;
}

/** Token der Anfrage (gültiges Cookie) oder ein neues. */
export function bindungAusAnfrage(req: Request): { token: string; neu: boolean } {
    const c = leseCookie(req, BINDUNG_COOKIE);
    if (c && TOKEN_RE.test(c)) return { token: c, neu: false };
    return { token: neuesBindungsToken(), neu: true };
}

/** Kopf `Set-Cookie` (frisch gesetzt bei jedem erfolgreichen Scan, damit die Frist mitläuft). */
export function bindungCookieKopf(token: string, sicher = aufNetlifyLaufzeit()): string {
    return `${BINDUNG_COOKIE}=${token}; Path=${BINDUNG_PFAD}; Max-Age=${BINDUNG_MAX_AGE_S}; HttpOnly; SameSite=Strict${sicher ? '; Secure' : ''}`;
}

/** Bindet den Scan an das Token (speichert nur den Hash). */
export async function speichereBindung(scanId: string, token: string, ablauf: number, speicher?: BindungsSpeicher): Promise<void> {
    if (!SCAN_ID_RE.test(scanId) || !TOKEN_RE.test(token)) throw new Error('Ungültige Bindung');
    const s = speicher ?? (await standardSpeicher());
    const eintrag: BindungsEintrag = { hash: bindungsHash(token), ablauf };
    await s.schreibe(`scanbindung/${scanId}`, eintrag);
}

/** Gehört der Scan zum Browser dieser Anfrage? Speicherfehler werfen (Route → 500). */
export async function pruefeBindung(req: Request, scanId: string, speicher?: BindungsSpeicher, jetzt = Date.now()): Promise<boolean> {
    if (!SCAN_ID_RE.test(scanId)) return false;
    const c = leseCookie(req, BINDUNG_COOKIE);
    if (!c || !TOKEN_RE.test(c)) return false;
    const s = speicher ?? (await standardSpeicher());
    const e = await s.lese<BindungsEintrag>(`scanbindung/${scanId}`);
    if (!e || typeof e.hash !== 'string' || typeof e.ablauf !== 'number' || e.ablauf < jetzt) return false;
    const a = Buffer.from(e.hash);
    const b = Buffer.from(bindungsHash(c));
    return a.length === b.length && timingSafeEqual(a, b);
}

/** 403 {fehler, code: «scan_bindung»} — Scan gehört nicht zu diesem Browser (oder Cookies blockiert). */
export function bindungAbgewiesen(): Response {
    return antwort({ fehler: MELDUNG.scanBindung, code: CODE_SCAN_BINDUNG }, 403);
}

const AUFRAEUMEN_ALLE_MS = 30 * 60 * 1000;
/** Je Präfix höchstens so viele Schlüssel pro Lauf */
export const AUFRAEUMEN_MAX = 60;
/** So viele Schlüssel gleichzeitig (statt strikt nacheinander) */
export const AUFRAEUMEN_PARALLEL = 10;
/** Gesamtbudget eines Laufs; danach werden keine weiteren Stapel begonnen */
export const AUFRAEUMEN_BUDGET_MS = 2_000;
/** So lange wartet der Aufrufer höchstens (kritischer Pfad) */
export const AUFRAEUMEN_WARTE_MS = 250;

/** Minimaler Speicher-Ausschnitt fürs Aufräumen (Test: austauschbar) */
export interface AufraeumSpeicher extends BindungsSpeicher {
    liste(praefix: string): Promise<string[]>;
    loesche(schluessel: string): Promise<void>;
}

/**
 * Löscht abgelaufene Bindungen und Token-Beanspruchungen (höchstens alle 30 Minuten, je Lauf begrenzt:
 * `AUFRAEUMEN_MAX` Schlüssel je Präfix, in Stapeln zu `AUFRAEUMEN_PARALLEL`, Zeitbudget `AUFRAEUMEN_BUDGET_MS`).
 * Fehler einzelner Schlüssel sind unkritisch; Speicherfehler werfen.
 */
export async function bereinigeSicherheitsdaten(jetzt = Date.now(), speicher?: AufraeumSpeicher): Promise<boolean> {
    const s: AufraeumSpeicher = speicher ?? (await import('./speicher')).speicher();
    const meta = await s.lese<{ zeit: number }>('meta/aufgeraeumt-sicherheit');
    if (meta && jetzt - meta.zeit < AUFRAEUMEN_ALLE_MS) return false;
    // Zuerst vermerken: gleichzeitige Läufe anderer Anfragen überspringen sich damit
    await s.schreibe('meta/aufgeraeumt-sicherheit', { zeit: jetzt });
    const ende = Date.now() + AUFRAEUMEN_BUDGET_MS;
    for (const praefix of ['scanbindung/', 'turnstile/']) {
        const schluessel = (await s.liste(praefix)).slice(0, AUFRAEUMEN_MAX);
        for (let i = 0; i < schluessel.length && Date.now() < ende; i += AUFRAEUMEN_PARALLEL) {
            await Promise.allSettled(
                schluessel.slice(i, i + AUFRAEUMEN_PARALLEL).map(async (k) => {
                    const wert = await s.lese<{ ablauf?: number }>(k);
                    if (!wert || (typeof wert.ablauf === 'number' && wert.ablauf < jetzt)) await s.loesche(k);
                }),
            );
        }
    }
    return true;
}

/**
 * Aufräumen ohne den kritischen Pfad zu verlängern: startet den Lauf und wartet höchstens `warteMs`.
 * Wirft nie und erzeugt keine unbehandelten Ablehnungen (der Lauf selbst läuft danach weiter, soweit die
 * Laufzeit es zulässt; er ist durch Budget und Anzahl begrenzt). Ohne `@netlify/functions` (`waitUntil`) gibt es
 * keine Garantie über das Antwortende hinaus — der nächste Scan setzt das Aufräumen fort.
 */
export async function bereinigeSicherheitsdatenKurz(
    warteMs = AUFRAEUMEN_WARTE_MS,
    lauf: () => Promise<unknown> = () => bereinigeSicherheitsdaten(),
): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fertig = (async () => {
        try {
            await lauf();
        } catch {
            // unkritisch: nächster Scan versucht es erneut
        }
    })();
    const frist = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, warteMs);
    });
    try {
        await Promise.race([fertig, frist]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}
