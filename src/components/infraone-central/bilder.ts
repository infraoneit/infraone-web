/**
 * InfraOne Central: vorbereitete Bildplätze (S2027-B, 10.12.2026).
 *
 * Solange ein Platz `null` ist, zeigt die Seite die schematische Grafik. Echte Ansichten kommen
 * ausschliesslich aus einem Demo-Mandanten mit frei erfundenen Daten (nie Listen mit echten
 * Kundennamen) und liegen unter public/images/infraone-central/. Beim Ersetzen eines Bildes den
 * Dateinamen ändern (Next speichert /_next/image lange zwischen).
 *
 * Gewünschte Ansichten: siehe Bildwunschliste im Bericht S2027-B-central-bericht.md.
 */
export interface ProduktBild {
    src: string;
    alt: string;
    breite: number;
    hoehe: number;
    /** kurze Bildunterschrift, z. B. «Offerte im Demo-Mandanten» */
    legende: string;
}

export type BildPlatz = 'plattform' | 'ki-chat';

export const PRODUKTBILDER: Record<BildPlatz, ProduktBild | null> = {
    /** Hero rechts: z. B. Dashboard oder Offerten-Editor des Demo-Mandanten */
    plattform: null,
    /** KI-Abschnitt: echtes Chatfenster mit einem Auftrag und dem angelegten Entwurf */
    'ki-chat': null,
};
