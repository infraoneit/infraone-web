/**
 * Messung ohne Drittanbieter: Herkunft des Besuchs und Messpunkte (Klicks, Formularversand).
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 13): neu. Technische Vorbereitung für spätere
 * Kampagnen. Lädt KEIN Skript und sendet NICHTS an Dritte:
 *   1. Herkunft (utm_*, Kennzeichen «Google Ads» bei gclid, Domain des Verweises, Einstiegsseite) wird beim
 *      ersten Seitenaufruf einer Sitzung im sessionStorage des Browsers abgelegt (endet mit dem Tab).
 *   2. Das Kontaktformular schickt sie im Feld «herkunft» mit (sichtbarer Hinweis im Formular), damit
 *      Anfragen einer Kampagne zugeordnet werden können: Auswertung im Netlify-Posteingang.
 *   3. Messpunkte (Telefon, E-Mail, Elemente mit data-messpunkt, gesendete Formulare) lösen das DOM-Ereignis
 *      «infraone:messung» aus und landen in window.dataLayer NUR, wenn ein Tag-Manager nach Einwilligung
 *      geladen wurde (heute nicht der Fall). Aktivierung siehe auftraege/ergebnisse/S2027-A-konzept.md.
 * Bewusst nicht gespeichert: der gclid-Wert selbst, IP, Gerätekennungen, Inhalte von Formularen.
 */

export const MESS_EREIGNIS = 'infraone:messung';
const SPEICHER_SCHLUESSEL = 'infraone-herkunft';
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/** Bekannte Messpunkte (Wert von data-messpunkt bzw. Ereignisname) */
export type Messpunkt =
    | 'erstgespraech'
    | 'telefon'
    | 'email'
    | 'whatsapp'
    | 'produkt_cta'
    | 'ki_entdecken'
    | 'formular_gesendet';

export interface Herkunft {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_term?: string;
    utm_content?: string;
    /** «google-ads», wenn die Einstiegsadresse einen gclid trug (Wert selbst wird nicht gespeichert) */
    anzeige?: string;
    /** Domain der verweisenden Seite (ohne Pfad), leer bei Direktaufruf oder eigener Domain */
    verweis?: string;
    /** Pfad der ersten Seite dieser Sitzung */
    einstieg: string;
}

const kurz = (s: string) => s.replace(/[\r\n<>]/g, ' ').slice(0, 100);

/** Herkunft aus Adresse und Verweis bestimmen (rein, testbar) */
export function herkunftAus(adresse: string, verweis: string, eigeneDomain: string): Herkunft {
    const url = new URL(adresse);
    const h: Herkunft = { einstieg: kurz(url.pathname) };
    for (const k of UTM) {
        const v = url.searchParams.get(k);
        if (v) h[k] = kurz(v);
    }
    if (url.searchParams.has('gclid') || url.searchParams.has('gbraid') || url.searchParams.has('wbraid')) h.anzeige = 'google-ads';
    try {
        const host = verweis ? new URL(verweis).hostname : '';
        if (host && host !== eigeneDomain && !host.endsWith(`.${eigeneDomain}`)) h.verweis = kurz(host);
    } catch {
        /* ungültiger Verweis: ignorieren */
    }
    return h;
}

/** Herkunft als eine lesbare Zeile für das Formularfeld «herkunft» */
export function herkunftText(h: Herkunft | null): string {
    if (!h) return '';
    const teile: string[] = [];
    if (h.anzeige) teile.push(`Anzeige: ${h.anzeige}`);
    for (const k of UTM) if (h[k]) teile.push(`${k}=${h[k]}`);
    teile.push(h.verweis ? `Verweis: ${h.verweis}` : 'Verweis: keiner');
    teile.push(`Einstieg: ${h.einstieg}`);
    return teile.join('; ');
}

/** Beim ersten Aufruf einer Sitzung die Herkunft ablegen (Browser) */
export function herkunftMerken(): void {
    try {
        if (sessionStorage.getItem(SPEICHER_SCHLUESSEL)) return;
        const h = herkunftAus(window.location.href, document.referrer, window.location.hostname.replace(/^www\./, ''));
        sessionStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(h));
    } catch {
        /* sessionStorage gesperrt (z. B. strenger Privatmodus): ohne Herkunft weiter */
    }
}

export function herkunftLesen(): Herkunft | null {
    try {
        const roh = sessionStorage.getItem(SPEICHER_SCHLUESSEL);
        return roh ? (JSON.parse(roh) as Herkunft) : null;
    } catch {
        return null;
    }
}

type MitDataLayer = Window & { dataLayer?: unknown[] };

/** Messpunkt melden: DOM-Ereignis, dataLayer nur wenn vorhanden (Tag-Manager nach Einwilligung) */
export function messen(punkt: Messpunkt | string, daten: Record<string, string> = {}): void {
    if (typeof window === 'undefined') return;
    const detail = { punkt, seite: window.location.pathname, ...daten };
    window.dispatchEvent(new CustomEvent(MESS_EREIGNIS, { detail }));
    const w = window as MitDataLayer;
    if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event: `infraone_${punkt}`, ...detail });
}

/** Messpunkt aus einem angeklickten Element ableiten (tel:, mailto:, wa.me, data-messpunkt) */
export function messpunktVon(el: Element): { punkt: string; ziel?: string } | null {
    const markiert = el.closest('[data-messpunkt]');
    if (markiert) {
        const ziel = markiert.getAttribute('data-messpunkt-ziel') ?? undefined;
        return { punkt: markiert.getAttribute('data-messpunkt') ?? 'unbekannt', ziel };
    }
    const link = el.closest('a[href]');
    const href = link?.getAttribute('href') ?? '';
    if (href.startsWith('tel:')) return { punkt: 'telefon', ziel: href.slice(4) };
    if (href.startsWith('mailto:')) return { punkt: 'email' };
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) return { punkt: 'whatsapp' };
    return null;
}
