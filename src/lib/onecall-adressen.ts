/**
 * Adressen des OneCall-Kontos an einer Stelle.
 *
 * Alle Angaben in der Adresse sind freiwillig: Paket, Abo und die getestete Website (nur der Hostname). Name, Telefonnummer
 * und Inhalte aus einem Test gehören nie in eine Adresse. Links aufs Konto stehen immer hinter REGISTRIERUNG_AKTIV
 * (src/lib/onecall-registrierung.ts). Reines TypeScript ohne Imports, offline testbar.
 */
/**
 * Konto und Sprachdienst haben eine eigene Adresse.
 * Einzige Stelle mit dem Hostnamen im Code; die Datenschutzerklärung nennt ihn im Text (Gleichheit prüft
 * scripts/onecall-selfservice-test.mjs).
 */
export const ONECALL_HOST = 'onecall.infraone.ch';
export const KONTO_BASIS = `https://${ONECALL_HOST}/konto`;
export const ANMELDEN_HREF = `${KONTO_BASIS}/anmelden`;
export const KONTO_BERATUNG_HREF = `${KONTO_BASIS}/beratung`;
export const KONTO_RUECKRUF_HREF = `${KONTO_BERATUNG_HREF}?wunsch=rueckruf`;

export const KONTO_TEXT = {
    eroeffnen: 'Konto eröffnen',
    anmelden: 'Anmelden',
} as const;

export type AboSchluessel = 'monat' | 'jahr';
export interface RegistrierAngaben {
    paket?: string;
    abo?: AboSchluessel;
    website?: string;
}

/** Nur der Hostname, z. B. «muster-ag.ch»; Unlesbares fällt weg */
function hostname(wert: string | undefined): string | null {
    const h = (wert ?? '')
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split(/[/?#:]/)[0];
    return /^[a-z0-9äöüéèà-]+(?:\.[a-z0-9äöüéèà-]+)+$/.test(h) && h.length <= 120 ? h : null;
}

export function registrierenHref(a: RegistrierAngaben = {}): string {
    const p = new URLSearchParams();
    if (a.paket && /^(?:lite|starter|business)$/.test(a.paket)) p.set('paket', a.paket);
    if (a.abo) p.set('abo', a.abo);
    const website = hostname(a.website);
    if (website) p.set('website', website);
    const q = p.toString();
    return `${KONTO_BASIS}/registrieren${q ? `?${q}` : ''}`;
}
