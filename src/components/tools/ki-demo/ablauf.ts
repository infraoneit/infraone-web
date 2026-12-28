/**
 * Reine Ablauf-Logik der KI-Demo (ohne React, offline testbar: scripts/onecall-ui-test.mjs).
 *
 * Ablauf: URL + Turnstile «onecall_scan» → POST /api/demo/scan {url, turnstile} (liefert den Vollscan direkt)
 * → parallel POST /api/demo/profil und Logo-Arbeit → Nummer und Einwilligung schon während des Scans
 * → Anruf nur mit Nummer, ausdrücklicher Einwilligung, frischem Turnstile «onecall_call» und fertigen Daten.
 */

export const KONTAKT_HREF = `/kontakt?subject=${encodeURIComponent('KI-Telefonassistent')}`;

export const TURNSTILE_SCRIPT_ID = 'ki-demo-turnstile-skript';
export const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const TURNSTILE_AKTION = { scan: 'onecall_scan', anruf: 'onecall_call' } as const;
export type TurnstileAktion = (typeof TURNSTILE_AKTION)[keyof typeof TURNSTILE_AKTION];

/** Netzwerk-Wächter (kein künstliches Warten: greifen nur, wenn eine Antwort ausbleibt) */
export const SCAN_ZEIT_MS = 90_000;
export const PROFIL_ZEIT_MS = 25_000;

export const SICHERHEIT_TEXT = {
    nichtVerfuegbar: 'Der Test ist im Moment nicht verfügbar. Bitte nehmen Sie Kontakt mit uns auf, wir zeigen Ihnen den Assistenten gerne persönlich.',
    pruefung: 'Sicherheitsprüfung läuft …',
    fehler: 'Die Sicherheitsprüfung hat nicht geklappt. Bitte versuchen Sie es nochmals.',
    erneut: 'Erneut prüfen',
    abgelaufen: 'Die Sicherheitsprüfung ist abgelaufen. Bitte versuchen Sie es nochmals.',
};

export interface TurnstileRueckrufe {
    erfolg: (token: string) => void;
    abgelaufen: () => void;
    fehler: () => void;
    interaktiv: () => void;
    fertigInteraktiv: () => void;
}

/**
 * Optionen des expliziten Widgets (verwaltet, Modus «managed» im Cloudflare-Konto): unsichtbar, solange keine
 * Interaktion nötig ist (kein zusätzlicher Klick im Normalfall); die Aktion ist exakt `onecall_scan` bzw. `onecall_call`.
 */
export function turnstileOptionen(siteKey: string, aktion: TurnstileAktion, r: TurnstileRueckrufe, kompakt = false): Record<string, unknown> {
    return {
        sitekey: siteKey,
        action: aktion,
        appearance: 'interaction-only',
        size: kompakt ? 'compact' : 'flexible',
        theme: 'auto',
        language: 'de',
        retry: 'auto',
        'refresh-expired': 'auto',
        'refresh-timeout': 'auto',
        callback: r.erfolg,
        'expired-callback': r.abgelaufen,
        'timeout-callback': r.abgelaufen,
        'error-callback': r.fehler,
        'before-interactive-callback': r.interaktiv,
        'after-interactive-callback': r.fertigInteraktiv,
    };
}

/** Anfrage des Scans: genau eine Anfrage mit URL und Token (keine scan_id, kein zweiter Scan-Aufruf) */
export function scanAnfrage(url: string, turnstile: string): { url: string; turnstile: string } {
    return { url, turnstile };
}

/** Gemeinsame Eingaben von Testanruf und Browser-Gespräch */
export interface GespraechsEingabe {
    scanId: string;
    sprache: string;
    honigtopf: string;
    /** gewählte Aufgaben (nur Schlüssel, der Server übersetzt sie) */
    aufgaben?: readonly string[];
    primaer: string;
    sekundaer: string;
    logoIndex?: number | null;
    token: string;
}

export interface AnrufEingabe extends GespraechsEingabe {
    e164: string;
}

/** Nur Eingaben zum Gespräch. Der Inhalt ergibt sich aus Scan, gewählten Aufgaben und Anruferfrage. */
export function stimmeNutzlast(e: GespraechsEingabe): Record<string, unknown> {
    return {
        scan_id: e.scanId,
        sprache: e.sprache,
        einwilligung: true,
        honigtopf: e.honigtopf,
        ...(e.aufgaben ? { aufgaben: [...e.aufgaben] } : {}),
        farben: { primaer: e.primaer, sekundaer: e.sekundaer },
        ...(typeof e.logoIndex === 'number' ? { logo_index: e.logoIndex } : {}),
        turnstile: e.token,
    };
}

export function anrufNutzlast(e: AnrufEingabe): Record<string, unknown> {
    return { ...stimmeNutzlast(e), nummer: e.e164 };
}

export interface AnrufVoraussetzung {
    nummerOk: boolean;
    einwilligung: boolean;
    token: string | null;
    datenBereit: boolean;
    gesperrt: boolean;
    laeuft: boolean;
}

/** Der Anruf startet nur, wenn alles zusammenkommt; eine blosse URL-Eingabe löst nie einen Anruf aus. */
export function anrufErlaubt(v: AnrufVoraussetzung): boolean {
    return v.nummerOk && v.einwilligung && !!v.token && v.datenBereit && !v.gesperrt && !v.laeuft;
}

/** Klartext zu einer fehlgeschlagenen Sicherheitsprüfung der API (403) */
export function istSicherheitsFehler(status: number): boolean {
    return status === 403;
}
