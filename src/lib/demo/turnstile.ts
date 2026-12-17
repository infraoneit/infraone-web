/**
 * Cloudflare Turnstile für die öffentliche OneCall-Demo (Pflicht, fail-closed).
 *
 * - Jede bezahlte Aktion verlangt ein frisches Token: `onecall_scan` (vor dem Abruf der Website) und
 *   `onecall_call` (vor dem Rückruf). Es gibt keine Testumgehung und keinen «Schlüssel fehlt → erlaubt»-Pfad.
 * - Serverseitige Prüfung via siteverify: `success`, erwartete `action`, `hostname` aus der Erlaubnisliste
 *   (Umgebungsvariable `ONECALL_TURNSTILE_HOSTS`, kommagetrennt; Vorgabe infraone.ch und www.infraone.ch),
 *   `challenge_ts` nicht zu alt.
 * - Fehlt `TURNSTILE_SECRET`, ist die Hostliste ungültig, ist Cloudflare oder der Speicher nicht erreichbar,
 *   antwortet die Prüfung mit 503 und einer verständlichen Meldung — nie mit «erlaubt».
 * - Einmal-Einlösung: Zuerst eine schnelle lokale Beanspruchung je Instanz (Doppelklick → 409 ohne Netz),
 *   dann siteverify; nur ein von Cloudflare bestätigtes Token (als SHA-256) wird atomar im dauerhaften
 *   Speicher beansprucht (Netlify Blobs `onlyIfNew`, lokal exklusives Anlegen einer Datei) — VOR der Aktion.
 *   Unbestätigte Tokens werden nie dauerhaft gespeichert. Wiederholung → 409, ohne zweiten Auftrag.
 *   Wer scheitert (z. B. Limit), braucht eine neue Prüfung (das Widget wird zurückgesetzt).
 * - Token, Secret und Adressen werden nie geloggt.
 */
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { isIP } from 'node:net';
import path from 'node:path';
import { antwort, MELDUNG } from './api';
import { aufNetlifyLaufzeit } from './laufzeit';

export const TURNSTILE_AKTION_SCAN = 'onecall_scan';
export const TURNSTILE_AKTION_ANRUF = 'onecall_call';
export type TurnstileAktion = typeof TURNSTILE_AKTION_SCAN | typeof TURNSTILE_AKTION_ANRUF;

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const STANDARD_HOSTS: readonly string[] = ['infraone.ch', 'www.infraone.ch'];
export const TOKEN_MAX = 2048;
/** Turnstile-Tokens gelten 300 s; etwas Spielraum für Uhrabweichung. */
export const TOKEN_ALTER_MAX_MS = 6 * 60 * 1000;
export const CLAIM_TTL_MS = 15 * 60 * 1000;
export const SITEVERIFY_ZEIT_MS = 5000;

/** Turnstile-Tokens bestehen aus URL-sicheren Zeichen (inkl. «.», «-», «_»). */
const TOKEN_RE = /^[A-Za-z0-9._-]{16,2048}$/;
const HOST_RE = /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/;
/** Fehlercodes von Cloudflare, die an unserer Konfiguration liegen (nicht am Besucher). */
const KONFIG_CODES = new Set(['missing-input-secret', 'invalid-input-secret', 'internal-error']);

export type TurnstileErgebnis =
    | { ok: true }
    | { ok: false; status: 403 | 409 | 503; code: string; meldung: string };

function ablehnung(status: 403 | 409 | 503, code: string, meldung: string): TurnstileErgebnis {
    return { ok: false, status, code, meldung };
}

/** Antwort der Route bei abgewiesener Prüfung: {fehler, code} mit 403 / 409 / 503. */
export function turnstileAntwort(e: Extract<TurnstileErgebnis, { ok: false }>): Response {
    return antwort({ fehler: e.meldung, code: e.code }, e.status);
}

/** Erlaubte Hostnamen. Nicht gesetzt → Vorgabe; gesetzt, aber ohne gültigen Eintrag → leer (fail-closed). */
export function erlaubteHosts(roh: string | undefined = process.env.ONECALL_TURNSTILE_HOSTS): string[] {
    if (roh === undefined || roh.trim() === '') return [...STANDARD_HOSTS];
    const hosts: string[] = [];
    for (const teil of roh.split(/[\s,;]+/)) {
        const h = teil.trim().toLowerCase().replace(/\.$/, '');
        if (h && HOST_RE.test(h) && !h.includes('..') && !hosts.includes(h)) hosts.push(h);
    }
    return hosts;
}

export function tokenHash(token: string): string {
    return createHash('sha256').update(`onecall-turnstile|${token}`).digest('hex');
}

export type SiteverifyGrund = 'format' | 'abgelehnt' | 'konfiguration' | 'aktion' | 'host' | 'alt';

/** Bewertet die siteverify-Antwort (rein, ohne Netz). */
export function bewerteSiteverify(
    daten: unknown,
    aktion: TurnstileAktion,
    hosts: readonly string[],
    jetzt = Date.now(),
): { ok: true } | { ok: false; grund: SiteverifyGrund } {
    if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return { ok: false, grund: 'format' };
    const d = daten as { success?: unknown; action?: unknown; hostname?: unknown; challenge_ts?: unknown; 'error-codes'?: unknown };
    if (d.success !== true) {
        const codes = Array.isArray(d['error-codes']) ? d['error-codes'].filter((c): c is string => typeof c === 'string') : [];
        return { ok: false, grund: codes.some((c) => KONFIG_CODES.has(c)) ? 'konfiguration' : 'abgelehnt' };
    }
    if (typeof d.action !== 'string' || d.action !== aktion) return { ok: false, grund: 'aktion' };
    const host = typeof d.hostname === 'string' ? d.hostname.trim().toLowerCase().replace(/\.$/, '') : '';
    if (!host || !hosts.includes(host)) return { ok: false, grund: 'host' };
    if (d.challenge_ts !== undefined) {
        const t = typeof d.challenge_ts === 'string' ? Date.parse(d.challenge_ts) : NaN;
        if (!Number.isFinite(t) || jetzt - t > TOKEN_ALTER_MAX_MS || t - jetzt > 60_000) return { ok: false, grund: 'alt' };
    }
    return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Einmal-Einlösung                                                     */
/* ------------------------------------------------------------------ */

/** `true` = Token jetzt zum ersten Mal beansprucht; `false` = schon beansprucht. Wirft bei Speicherfehlern. */
export interface TokenSpeicher {
    beanspruche(hash: string, ablauf: number): Promise<boolean>;
}

/** Je Instanz: schnelle Abweisung von Doppelklicks, ohne den verteilten Speicher zu fragen. */
const lokaleClaims = new Map<string, number>();
const LOKAL_MAX = 2000;

export function lokaleClaimsLeeren(): void {
    lokaleClaims.clear();
}

function lokalBeanspruchen(hash: string, jetzt: number): boolean {
    if (lokaleClaims.size > LOKAL_MAX) {
        for (const [k, bis] of lokaleClaims) if (bis < jetzt) lokaleClaims.delete(k);
        if (lokaleClaims.size > LOKAL_MAX) lokaleClaims.clear();
    }
    const bis = lokaleClaims.get(hash);
    if (bis !== undefined && bis >= jetzt) return false;
    lokaleClaims.set(hash, jetzt + CLAIM_TTL_MS);
    return true;
}

function dateiBasis(): string {
    return process.env.DEMO_STORE_DIR ? path.resolve(process.env.DEMO_STORE_DIR) : path.join(process.cwd(), '.demo-store');
}

/** Der benötigte Ausschnitt von Netlify Blobs (`Store.setJSON` mit `onlyIfNew`, Ergebnis `.modified`). */
interface BlobsSchreiber {
    setJSON(schluessel: string, wert: unknown, optionen: { onlyIfNew: boolean }): Promise<{ modified: boolean }>;
}

/** Netlify-Blobs-Speicher oder `null` (lokal ohne Netlify-Kontext). Auf Netlify wirft ein Fehler — nie ein schwächerer Rückfall. */
async function oeffneBlobs(): Promise<BlobsSchreiber | null> {
    try {
        const { getStore } = await import('@netlify/blobs');
        return getStore({ name: 'demo', consistency: 'strong' });
    } catch (e) {
        if (aufNetlifyLaufzeit()) throw e;
        return null;
    }
}

/** Standard: Netlify Blobs (`onlyIfNew`, atomar über alle Instanzen); lokal ohne Netlify exklusive Datei. */
export function standardTokenSpeicher(): TokenSpeicher {
    return {
        async beanspruche(hash, ablauf) {
            if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('Ungültiger Token-Hash');
            const schluessel = `turnstile/${hash}`;
            const store = await oeffneBlobs();
            if (store) {
                const r = await store.setJSON(schluessel, { ablauf }, { onlyIfNew: true });
                if (!r || typeof r.modified !== 'boolean') throw new Error('Blobs: onlyIfNew nicht unterstützt');
                return r.modified;
            }
            const ziel = path.join(dateiBasis(), 'turnstile', `${hash}.json`);
            await fs.mkdir(path.dirname(ziel), { recursive: true });
            try {
                await fs.writeFile(ziel, JSON.stringify({ ablauf }), { encoding: 'utf8', flag: 'wx' });
                return true;
            } catch (e) {
                if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false;
                throw e;
            }
        },
    };
}

/* ------------------------------------------------------------------ */
/* Prüfung                                                              */
/* ------------------------------------------------------------------ */

export interface TurnstileOptionen {
    token: unknown;
    aktion: TurnstileAktion;
    /** Adresse des Besuchers (nur als `remoteip` an Cloudflare, nie geloggt) */
    ip?: string;
    /** Test: Secret / Hostliste / fetch / Speicher / Zeit überschreiben */
    secret?: string;
    hosts?: readonly string[];
    fetchFn?: typeof fetch;
    speicher?: TokenSpeicher;
    jetzt?: number;
}

export async function pruefeTurnstileToken(opt: TurnstileOptionen): Promise<TurnstileErgebnis> {
    const jetzt = opt.jetzt ?? Date.now();
    const secret = (opt.secret ?? process.env.TURNSTILE_SECRET ?? '').trim();
    if (!secret) {
        console.error('[demo/turnstile] TURNSTILE_SECRET fehlt — Anfrage abgewiesen (fail-closed)');
        return ablehnung(503, 'turnstile_nicht_konfiguriert', MELDUNG.turnstileNichtVerfuegbar);
    }
    const hosts = opt.hosts ?? erlaubteHosts();
    if (!hosts.length) {
        console.error('[demo/turnstile] ONECALL_TURNSTILE_HOSTS enthält keinen gültigen Hostnamen — Anfrage abgewiesen (fail-closed)');
        return ablehnung(503, 'turnstile_nicht_konfiguriert', MELDUNG.turnstileNichtVerfuegbar);
    }

    const token = opt.token;
    if (typeof token !== 'string' || !token) return ablehnung(403, 'turnstile_fehlt', MELDUNG.turnstileFehlt);
    if (token.length > TOKEN_MAX || !TOKEN_RE.test(token)) return ablehnung(403, 'turnstile_abgelehnt', MELDUNG.turnstile);

    // Schnelle lokale Abweisung von Doppelklicks (nur im Speicher dieser Instanz). Unbestätigte Tokens
    // gelangen NIE in den dauerhaften Speicher — der Angreifer könnte ihn sonst mit Zufallstokens füllen.
    const hash = tokenHash(token);
    if (!lokalBeanspruchen(hash, jetzt)) return ablehnung(409, 'turnstile_verwendet', MELDUNG.turnstileVerwendet);

    let daten: unknown;
    try {
        const form = new URLSearchParams({ secret, response: token });
        if (opt.ip && isIP(opt.ip)) form.set('remoteip', opt.ip);
        const res = await (opt.fetchFn ?? fetch)(SITEVERIFY_URL, {
            method: 'POST',
            body: form,
            signal: AbortSignal.timeout(SITEVERIFY_ZEIT_MS),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        daten = await res.json();
    } catch (e) {
        console.error('[demo/turnstile] siteverify nicht erreichbar (fail-closed):', e instanceof Error ? e.name : 'Fehler');
        return ablehnung(503, 'turnstile_netz', MELDUNG.turnstileNichtVerfuegbar);
    }

    const r = bewerteSiteverify(daten, opt.aktion, hosts, jetzt);
    if (r.ok) {
        // Erst das von Cloudflare bestätigte Token wird atomar über alle Instanzen beansprucht (vor der Aktion)
        try {
            const neu = await (opt.speicher ?? standardTokenSpeicher()).beanspruche(hash, jetzt + CLAIM_TTL_MS);
            if (!neu) return ablehnung(409, 'turnstile_verwendet', MELDUNG.turnstileVerwendet);
        } catch (e) {
            console.error('[demo/turnstile] Einmal-Einlösung nicht möglich (fail-closed):', e instanceof Error ? e.message : 'Fehler');
            return ablehnung(503, 'turnstile_speicher', MELDUNG.turnstileNichtVerfuegbar);
        }
        return { ok: true };
    }
    console.info(`[demo/turnstile] abgewiesen aktion=${opt.aktion} grund=${r.grund}`);
    if (r.grund === 'konfiguration') {
        console.error('[demo/turnstile] Cloudflare meldet ein Konfigurationsproblem (Secret ungültig?)');
        return ablehnung(503, 'turnstile_nicht_konfiguriert', MELDUNG.turnstileNichtVerfuegbar);
    }
    return ablehnung(403, 'turnstile_abgelehnt', MELDUNG.turnstile);
}
