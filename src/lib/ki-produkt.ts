/**
 * Produktname des KI-Telefonassistenten (S2027-C, 10.12.2026).
 *
 * Der Inhaber führt den KI-Telefonassistenten als eigenes Produkt «OneCall AI» (claude.txt, Abschnitt 5).
 * Der Suchbegriff bleibt «KI-Telefonassistent» (Gattungsbegriff): Er steht in Titel, H1 und Text jeder Seite
 * des Bereichs, der Produktname kommt dazu (Muster «OneCall AI, der KI-Telefonassistent für Schweizer KMU»).
 * Eine Quelle, damit sich der Name bei einem Entscheid des Inhabers an einer Stelle ändern lässt.
 * Reines TypeScript ohne Imports (auch für die Node-Prüfskripte).
 */

/** Produktname */
export const PRODUKT = 'OneCall AI';

/** Gattungsbegriff (Suchbegriff, bleibt in Titel, H1 und Text) */
export const GATTUNG = 'KI-Telefonassistent';

/** Kurzform «OneCall AI, der KI-Telefonassistent» für Fliesstext */
export const PRODUKT_MIT_GATTUNG = `${PRODUKT}, der ${GATTUNG}`;
