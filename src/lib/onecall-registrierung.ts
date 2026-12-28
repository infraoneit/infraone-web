/**
 * Schalter «Registrierung im OneCall-Portal» (reine Logik, ohne React, offline testbar: scripts/onecall-ui-test.mjs).
 *
 * Das Konto (Adresse: lib/onecall-adressen.ts) ist erst mit NEXT_PUBLIC_ONECALL_REGISTRATION=1 öffentlich bekannt zu machen.
 * Ohne den Schalter bleibt der bisherige Weg «Angebot anfragen» (#anfrage) die Haupthandlung, und weder Seite noch
 * strukturierte Daten, FAQ oder Datenschutzerklärung sprechen von einer Registrierung.
 *
 * Der Ausdruck `process.env.NEXT_PUBLIC_ONECALL_REGISTRATION` steht bewusst wörtlich da: Next ersetzt ihn beim Bauen
 * statisch (Server und Browser). Dieser Schalter ist die einzige Stelle, an der er gelesen wird.
 */

/** Gilt nur für genau den Wert '1'; alles andere (leer, '0', 'true', nicht gesetzt) bleibt aus. */
export function registrierungAktivAus(wert: string | undefined | null): boolean {
    return wert === '1';
}

export const REGISTRIERUNG_AKTIV: boolean = process.env.NEXT_PUBLIC_ONECALL_REGISTRATION === '1';

/** Wählt je nach Schalter den Wert «an» oder «aus» (nur der gewählte Zweig gelangt in die Ausgabe). */
export function wennRegistrierung<T>(an: T, aus: T, aktiv: boolean = REGISTRIERUNG_AKTIV): T {
    return aktiv ? an : aus;
}

/** Einträge, die es nur mit Registrierung gibt (Schritte, FAQ, Absätze): bei ausgeschaltetem Schalter eine leere Liste. */
export function nurMitRegistrierung<T>(eintraege: readonly T[], aktiv: boolean = REGISTRIERUNG_AKTIV): T[] {
    return aktiv ? [...eintraege] : [];
}
