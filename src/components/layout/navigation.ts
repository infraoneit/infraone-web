/**
 * Navigation der Website.
 *
 * [10.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 7): klare Trennung Dienstleistungen, eigene Produkte,
 * Unternehmen. Leiste: Leistungen ▾ · Produkte ▾ · IT-Support · Referenzen · Unternehmen ▾ · CTA.
 * - «Leistungen» zeigt die vier Geschäftsfelder (IT & Infrastruktur, Telefonie & Kommunikation,
 *   Web & Software, KI & Automatisierung) als vier kleine Gruppen in zwei schmalen Spalten.
 * - «Produkte» bündelt OneCall AI (KI-Telefonassistent, mit seinen wichtigsten Unterseiten),
 *   InfraOne Central und Digital Signage. [11.12.2026] InfraOne Central erscheint nur bei CENTRAL_SICHTBAR
 *   (src/lib/central-sichtbarkeit.ts); die Einträge kommen gefiltert aus angebot.ts.
 * - «IT-Support» bleibt Direktlink: /it-support trägt rund die Hälfte der Suchimpressionen, und klassische
 *   IT-Kunden finden ihren Begriff sofort (claude.txt Abschnitt 3).
 * - «Referenzen» ist Direktlink auf die neue Seite /referenzen.
 * Weiter gilt der Kompromiss des Inhabers aus AUFTRAG-113 (30.10.2026, «Mega-Menü zu unübersichtlich»):
 * schlichte Dropdowns unter dem Knopf, höchstens zwei schmale Spalten, keine Beschreibungstexte, keine
 * Karten, keine Regionen. Neu sind nur kurze Gattungsbegriffe neben den Produktnamen («KI-Telefonassistent»,
 * «Business OS»), damit Produktname und Suchbegriff zusammen stehen.
 *
 * Alle Einträge stammen aus src/lib/angebot.ts (eine Quelle für Navigation, Startseite, Footer, /leistungen,
 * /produkte, /ai-information). `icon` ist der Name des lucide-Icons als Text; die Zuordnung zur Komponente
 * steht in nav-icons.tsx. Diese Datei bleibt frei von React- und lucide-Importen (Node-Prüfskripte laden sie).
 *
 * Regionsseiten bleiben über die Leistungsseiten, den Footer (IT-Support nach Region) und die Sitemap
 * verlinkt; die Detailseiten des KI-Bereichs über ihre Übersichtsseiten, den Footer und die Sitemap.
 */
import { KI_BASIS, KI_PREISE_PFAD } from '@/components/ki-telefonassistent/seiten';
import { GESCHAEFTSFELDER, ICON_NAMEN, NEU, PRODUKTE, PRODUKTE_PFAD, type IconName } from '@/lib/angebot';

export { NEU };

/** zulässige Icon-Namen (lucide-react 0.562), gleiche Liste wie im Angebotsmodul */
export const NAV_ICON_NAMEN = ICON_NAMEN;
export type NavIconName = IconName;

export interface NavLink {
    titel: string;
    href: string;
    badge?: string;
    icon?: NavIconName;
    /** kurzer Gattungsbegriff neben dem Produktnamen (nur Produkte) */
    gattung?: string;
}

export interface NavGruppe {
    id: string;
    titel: string;
    /** Link der Gruppenüberschrift (z. B. Anker auf /leistungen) */
    href?: string;
    links: NavLink[];
}

/** Dropdowns der Leiste */
export type PanelId = 'leistungen' | 'produkte' | 'unternehmen';
/** Direktlinks der Leiste */
export type DirektId = 'it-support' | 'referenzen';

/* ---------------------------------------------------------------- Leistungen */

/** Die vier Geschäftsfelder als Gruppen; Überschrift verlinkt den Abschnitt auf /leistungen */
export const LEISTUNGEN: NavGruppe[] = GESCHAEFTSFELDER.map((feld) => ({
    id: feld.id,
    titel: feld.titel,
    href: `/leistungen#${feld.id}`,
    links: feld.leistungen.map((l) => ({ titel: l.titel, href: l.href, icon: l.icon, ...(l.badge ? { badge: l.badge } : {}) })),
}));

/** Spalten des Dropdowns «Leistungen»: links IT und Telefonie, rechts Web und KI */
export const LEISTUNGEN_SPALTEN: NavGruppe[][] = [
    [LEISTUNGEN[0], LEISTUNGEN[1]],
    [LEISTUNGEN[2], LEISTUNGEN[3]],
];

export const LEISTUNGEN_UEBERSICHT: NavLink = { titel: 'Alle Leistungen im Überblick', href: '/leistungen' };

/* ---------------------------------------------------------------- Produkte */

/** Die eigenen Produkte mit Gattungsbegriff */
export const PRODUKT_LINKS: NavLink[] = PRODUKTE.map((p) => ({
    titel: p.name,
    href: p.href,
    icon: p.icon,
    gattung: p.gattung,
    ...(p.badge ? { badge: p.badge } : {}),
}));

/** Die wichtigsten Unterseiten von OneCall AI (alle übrigen: Footer, Hub, Sitemap) */
export const ONECALL_LINKS: NavLink[] = [
    { titel: 'Übersicht und Live-Test', href: KI_BASIS, icon: 'AudioLines' },
    { titel: 'Funktionen', href: `${KI_BASIS}/funktionen`, icon: 'ListChecks' },
    { titel: 'So funktioniert es', href: `${KI_BASIS}/so-funktioniert-es`, icon: 'Workflow' },
    { titel: 'Schweizerdeutsch', href: `${KI_BASIS}/schweizerdeutsch`, icon: 'Languages' },
    { titel: 'Preise', href: KI_PREISE_PFAD, icon: 'Tag' },
    { titel: 'Branchen', href: `${KI_BASIS}/branchen`, icon: 'Building2' },
];

export const PRODUKTE_MENUE: NavGruppe[] = [
    { id: 'produkte', titel: 'Eigene Produkte', href: PRODUKTE_PFAD, links: PRODUKT_LINKS },
    { id: 'onecall', titel: 'OneCall AI', href: KI_BASIS, links: ONECALL_LINKS },
];

export const PRODUKTE_UEBERSICHT: NavLink = { titel: 'Alle Produkte im Überblick', href: PRODUKTE_PFAD };

/**
 * «KI-Anruf testen»: im Desktop-Dropdown «Produkte» als schmaler Knopf, im mobilen Menü als Karte
 * (unverändert seit AUFTRAG-113/114).
 */
export const KI_KARTE: { titel: string; text: string; aktion: string; href: string; icon: NavIconName } = {
    titel: 'KI-Anruf testen',
    text: 'Website eingeben, OneCall AI ruft Sie an.',
    aktion: 'Demo starten',
    href: KI_BASIS,
    icon: 'PhoneCall',
};

/* ---------------------------------------------------------------- Direktlinks und Unternehmen */

export const IT_SUPPORT: NavLink = { titel: 'IT-Support', href: '/it-support' };
export const REFERENZEN: NavLink = { titel: 'Referenzen', href: '/referenzen' };

export const UNTERNEHMEN: NavLink[] = [
    { titel: 'Über uns', href: '/unternehmen', icon: 'Building2' },
    { titel: 'Partner', href: '/partner', icon: 'Handshake' },
    { titel: 'Blog', href: '/blog', icon: 'Newspaper' },
    { titel: 'Kontakt', href: '/kontakt', icon: 'Mail' },
];

export const ERSTGESPRAECH: NavLink = { titel: 'Kostenloses Erstgespräch', href: '/kontakt' };

/** Reihenfolge der Leiste (Desktop) und des Akkordeons (Mobil) */
export const LEISTE: ReadonlyArray<{ titel: string; panel: PanelId | null; direkt?: DirektId }> = [
    { titel: 'Leistungen', panel: 'leistungen' },
    { titel: 'Produkte', panel: 'produkte' },
    { titel: IT_SUPPORT.titel, panel: null, direkt: 'it-support' },
    { titel: REFERENZEN.titel, panel: null, direkt: 'referenzen' },
    { titel: 'Unternehmen', panel: 'unternehmen' },
];

/** Alle Adressen im Header (für Tests und Prüfskripte) */
export function headerLinks(): NavLink[] {
    return [
        ...LEISTUNGEN.flatMap((g) => g.links),
        LEISTUNGEN_UEBERSICHT,
        ...PRODUKTE_MENUE.flatMap((g) => g.links),
        PRODUKTE_UEBERSICHT,
        { titel: KI_KARTE.titel, href: KI_KARTE.href, icon: KI_KARTE.icon },
        IT_SUPPORT,
        REFERENZEN,
        ...UNTERNEHMEN,
        ERSTGESPRAECH,
    ];
}

/** Pfad ohne Anker, für den Vergleich mit der aktuellen Route */
export function pfadVon(href: string): string {
    const i = href.indexOf('#');
    const ohneAnker = i < 0 ? href : href.slice(0, i);
    const q = ohneAnker.indexOf('?');
    return q < 0 ? ohneAnker : ohneAnker.slice(0, q);
}

const unter = (pfad: string, basis: string) => pfad === basis || pfad.startsWith(`${basis}/`);

/**
 * Welcher Leisteneintrag gehört zur aktuellen Route (Hervorhebung)?
 * - /ki-telefonassistent/**, /produkte/**, /digital-signage → Produkte
 * - /it-support und IT-Support-Regionen → Direktlink IT-Support
 * - /referenzen/** → Direktlink Referenzen
 * - Leistungsseiten, /leistungen, Cloud-Telefonie (auch Regionen und Varianten), Webdesign (auch Regionen) → Leistungen
 * - Über uns, Partner, Blog (auch Beiträge), Kontakt → Unternehmen
 */
export function aktiverEintrag(pfad: string): PanelId | DirektId | null {
    if (unter(pfad, KI_BASIS) || unter(pfad, PRODUKTE_PFAD) || pfad === '/digital-signage') return 'produkte';
    if (unter(pfad, IT_SUPPORT.href)) return 'it-support';
    if (unter(pfad, REFERENZEN.href)) return 'referenzen';
    if (unter(pfad, '/cloud-telefonie') || unter(pfad, '/webdesign')) return 'leistungen';
    if (pfad === LEISTUNGEN_UEBERSICHT.href || LEISTUNGEN.some((g) => g.links.some((l) => pfadVon(l.href) === pfad))) return 'leistungen';
    if (unter(pfad, '/blog') || UNTERNEHMEN.some((l) => l.href === pfad)) return 'unternehmen';
    return null;
}
