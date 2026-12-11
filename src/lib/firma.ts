/**
 * Firmenangaben von InfraOne: EINE Quelle für Footer, Startseite, /produkte, /referenzen, /ai-information
 * und die maschinenlesbaren Dateien (/llms.txt, /llms-full.txt).
 *
 * [10.12.2026] S2027 (Sitzung A): neu. Jede Angabe stammt aus der bestehenden Website (Footer, Kontaktseite,
 * Impressum, /unternehmen) oder aus dem Pflichtenheft des Inhabers (claude.txt). Bewusst NICHT enthalten,
 * weil nicht bestätigt: Zahl der Mitarbeitenden, Umsatz.
 * [11.12.2026] Gründungsjahr 2015 vom Inhaber bestätigt (wie Schema foundingDate und llms.txt).
 *
 * Reines TypeScript ohne React- und Next-Importe (Node-Prüfskripte laden die Datei direkt).
 */
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';

export const FIRMA = {
    marke: 'InfraOne',
    name: 'InfraOne IT Solutions GmbH',
    kurzname: 'InfraOne IT Solutions',
    website: 'https://infraone.ch',
    telefon: '052 222 18 18',
    telefonLink: 'tel:+41522221818',
    /** Notfallnummer ausserhalb der Bürozeiten (steht so auf /it-support und /it-sicherheit) */
    notfall: '076 587 50 55',
    notfallLink: 'tel:+41765875055',
    email: 'info@infraone.ch',
    emailLink: 'mailto:info@infraone.ch',
    oeffnungszeiten: 'Mo bis Fr 8:00 bis 17:00',
    /** Antwortzusage (Header, Footer, Kontakt) */
    antwortzusage: 'Antwort innert einem Arbeitstag',
    /** Einzige bestätigte Kundenzahl (S1-offene-zahlen.md, Abschnitt D) */
    kunden: 'rund 100 KMU',
    /** Gründungsjahr (Inhaber 11.12.2026; gleich wie foundingDate im Schema und «Gegruendet: 2015» in llms.txt) */
    gegruendet: '2015',
    hauptsitz: { strasse: 'Rudolf-Diesel-Strasse 25', plz: '8404', ort: 'Winterthur', kanton: 'Zürich', land: 'Schweiz' },
    /** Tätigkeitsgebiet wie auf der Website (Regionsseiten, Kontakt) */
    gebiet: 'Deutschschweiz, Schwerpunkt Winterthur, Zürich, Thurgau, Schaffhausen und Ostschweiz',
    sozial: [
        { name: 'LinkedIn', href: 'https://www.linkedin.com/in/infraone-it-solutions' },
        { name: 'Instagram', href: 'https://www.instagram.com/infraoneit/' },
        { name: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61587228175938' },
    ],
} as const;

export interface Standort {
    ort: string;
    strasse: string;
    plz: string;
    hauptsitz: boolean;
    karte: string;
}

/** Die vier Standorte (Footer, Kontaktseite, Startseite) */
export const STANDORTE: Standort[] = [
    { ort: 'Winterthur', strasse: 'Rudolf-Diesel-Strasse 25', plz: '8404', hauptsitz: true, karte: 'https://maps.app.goo.gl/KZcGeudRfoJSirLA9' },
    { ort: 'Schaffhausen', strasse: 'Solenbergstrasse 35', plz: '8207', hauptsitz: false, karte: 'https://maps.google.com/?q=Solenbergstrasse+35+8207+Schaffhausen' },
    { ort: 'Tägerwilen', strasse: 'Bahnhofstrasse 17', plz: '8274', hauptsitz: false, karte: 'https://maps.google.com/?q=Bahnhofstrasse+17+8274+Tägerwilen' },
    { ort: 'Kleinandelfingen', strasse: 'Einfangstrasse 8', plz: '8451', hauptsitz: false, karte: 'https://maps.google.com/?q=Einfangstrasse+8+8451+Kleinandelfingen' },
];

/**
 * Positionierung (claude.txt Abschnitt 3 und 6). Kurz und sachlich; dieselben Sätze stehen auf der
 * Startseite, in /ai-information und in /llms.txt.
 */
export const POSITIONIERUNG = {
    satz: 'Ihr Technologiepartner für IT, Software und künstliche Intelligenz.',
    unterzeile:
        'Von zuverlässiger IT-Infrastruktur und Telefonie bis zur Automatisierung Ihrer Geschäftsprozesse, aus einer Hand und mit offenen Preisen.',
    beschreibung:
        'InfraOne IT Solutions GmbH ist ein Schweizer IT- und Technologieunternehmen mit Hauptsitz in Winterthur. InfraOne betreut KMU in der Deutschschweiz bei IT-Support und IT-Infrastruktur, Telefonie und Kommunikation, Websites und Software sowie bei künstlicher Intelligenz und Automatisierung. ' +
        // [11.12.2026] Inhaberentscheid: InfraOne Central nur bei CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts)
        (CENTRAL_SICHTBAR
            ? 'Dazu entwickelt InfraOne eigene Software: den KI-Telefonassistenten OneCall AI, das Business OS InfraOne Central und eine eigene Digital-Signage-Software.'
            : 'Dazu entwickelt InfraOne eigene Software: den KI-Telefonassistenten OneCall AI und eine eigene Digital-Signage-Software.'),
    zielgruppen: [
        'Kleine und mittlere Unternehmen (KMU) in der Deutschschweiz, zum Beispiel Handwerk und Haustechnik, Praxen, Treuhand, Immobilien, Gewerbe und Dienstleister',
        'Organisationen und Betriebe, die einen festen IT-Ansprechpartner suchen',
        'Privatpersonen für IT-Support vor Ort und per Fernwartung',
    ],
} as const;
