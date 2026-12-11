/**
 * Bestätigte Referenzen und Kundenstimmen (Startseite, /referenzen).
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 14): nur, was bereits öffentlich und belegt auf der Website
 * steht. Keine erfundenen Kunden, keine Platzhalter. Die Mustereinträge in content/testimonials/*.yaml
 * («Praxis Dr. Muster» usw.) sind KEINE Referenzen und werden nicht verwendet.
 * - Kundenstimmen: die vier Google-Bewertungen aus src/data/testimonials.ts (mit Link auf die Bewertung).
 * - Website-Referenzen: wortgleich aus src/components/pages/WebdesignContent.tsx (Zitate, Namen, Rollen,
 *   Bilder); scripts/s2027-einheit-test.mjs prüft die Gleichheit. Höppli bewusst ohne Adresse (Inhaber-Vorgabe).
 * - Erfolgsgeschichten (Ausgangslage, Problem, Umsetzung, Ergebnis) kommen aus Keystatic
 *   (content/erfolgsgeschichten, Loader src/lib/erfolgsgeschichten.ts) und erscheinen erst mit Freigabe des Kunden.
 *
 * Reines TypeScript (Node-Prüfskripte laden die Datei direkt).
 */
import { testimonials, type Testimonial } from '@/data/testimonials';

export const KUNDENSTIMMEN: Testimonial[] = testimonials;

export interface WebReferenz {
    id: string;
    name: string;
    branche: string;
    /** Adresse der Website; leer = bewusst nicht verlinkt */
    url: string;
    /** Bildschirmfoto der Website (800 × 557) */
    bild: string;
    bildAlt: string;
    zitat?: string;
    autor?: string;
    rolle?: string;
}

export const WEB_REFERENZEN: WebReferenz[] = [
    {
        id: 'schaltkraft',
        name: 'Schaltkraft AG',
        branche: 'Elektroinstallationen & Gebäudetechnik',
        url: 'https://www.schaltkraft.ch',
        bild: '/images/webdesign-hero-refs/webdesign-ref-schaltkraft-2026.webp',
        bildAlt: 'Referenz: Website Schaltkraft AG',
        zitat: 'Unsere neue Website fühlt sich endlich so professionell an wie unsere Arbeit. Die Seite ist klar aufgebaut, schnell und auf das Wesentliche reduziert. Wir wurden von Anfang an verstanden und konnten unsere Inhalte Schritt für Schritt gemeinsam sauber aufbauen. Änderungen sind heute unkompliziert möglich, genau so wie wir es wollten.',
        autor: 'Albert Sulejmani',
        rolle: 'CEO Schaltkraft AG',
    },
    {
        id: 'hoeppli',
        name: 'Höppli Architektur GmbH',
        branche: 'Architektur & Planung, Winterthur',
        url: '',
        bild: '/images/webdesign-hero-refs/webdesign-ref-hoeppli-2026.webp',
        bildAlt: 'Referenz: Website Höppli Architektur',
        zitat: 'Die Website wurde extrem schnell umgesetzt und bringt unsere Projekte genau so zur Geltung, wie wir es uns vorgestellt haben. Klare Gestaltung, einfache Bedienung und ein sehr gutes Preis-Leistungs-Verhältnis. Wir sind rundum zufrieden.',
        autor: 'Peer Höppli',
        rolle: 'Gründer',
    },
    {
        id: 'beertracker',
        name: 'BeerTracker',
        // keine Branchenangabe auf der bestehenden Website: bewusst neutral
        branche: 'Website',
        url: 'https://beertracker.ch',
        bild: '/images/webdesign-hero-refs/webdesign-ref-beertracker-2026.webp',
        bildAlt: 'Referenz: Website BeerTracker',
    },
    {
        id: 'elektrotel',
        name: 'Elektro-Tel AG',
        branche: 'Elektro & Telekommunikation',
        url: 'https://www.elektro-tel.ch',
        bild: '/images/webdesign-hero-refs/webdesign-ref-elektrotel-2026.webp',
        bildAlt: 'Referenz: Website Elektro-Tel AG',
        zitat: 'Von der ersten Idee bis zur fertigen Website lief alles strukturiert und transparent. Die neue Seite ist modern, übersichtlich und leicht zu pflegen. Besonders schätzen wir, dass wir Inhalte selbst anpassen können, ohne jedes Mal extern Hilfe zu brauchen.',
        autor: 'Salvatore Irrera',
        rolle: 'Inhaber Elektro-Tel AG',
    },
];

/** Auf der Startseite: Schaltkraft als Parade-Referenz, dazu Höppli und BeerTracker */
export const STARTSEITE_WEB_REFERENZEN = ['schaltkraft', 'hoeppli', 'beertracker'].map((id) => WEB_REFERENZEN.find((r) => r.id === id)!);
