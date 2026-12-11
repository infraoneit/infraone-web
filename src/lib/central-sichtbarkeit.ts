/**
 * [11.12.2026] Inhaberentscheid: InfraOne Central ist auf der Website noch nicht sichtbar.
 * Nicht löschen, nur ausblenden. Dieser eine Schalter steuert alles.
 *
 * false = keine Nennung, kein Link, nicht in Sitemap und llms-Dateien, die Produktseite antwortet mit 404.
 * true  = alles wieder sichtbar. Vor dem Umschalten: `node scripts/central-sichtbarkeit-test.mjs`.
 *
 * Diese Datei ist in den Sitzungen A und B wortgleich angelegt.
 */
export const CENTRAL_SICHTBAR = false;

/**
 * Nur für die lokale Ansicht der Produktseite, solange sie ausgeblendet ist:
 * Build mit der Umgebungsvariable CENTRAL_VORSCHAU=1. Auf Netlify nie setzen.
 * Nennungen und Links auf der übrigen Website hängen NUR an CENTRAL_SICHTBAR.
 */
export const CENTRAL_SEITE_ERREICHBAR = CENTRAL_SICHTBAR || process.env.CENTRAL_VORSCHAU === '1';
