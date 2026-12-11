/**
 * Angebot von InfraOne: vier Geschäftsfelder, eigene Produkte und publizierte Preise.
 *
 * [10.12.2026] S2027 (Sitzung A): EINE Quelle für Navigation (navigation.ts), Startseite, Footer, /leistungen,
 * /produkte, /ai-information und die Maschinendateien /llms.txt und /llms-full.txt. Wer hier etwas ändert,
 * ändert es überall gleichzeitig.
 *
 * [11.12.2026] Inhaberentscheid: InfraOne Central ist noch nicht sichtbar. Jeder Central-Eintrag hängt am Schalter
 * CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts); wo ein Text Central nennt, steht daneben eine eigenständige
 * Fassung ohne Central. Beide Fassungen bleiben im Code, der Schalter wählt.
 *
 * Regeln (S2027-HINTERGRUND, claude.txt Abschnitte 4 und 5):
 * - Nur bestehende Seiten verlinken (Ausnahme: /produkte/infraone-central entsteht in Sitzung B, nur bei CENTRAL_SICHTBAR).
 * - Jede Aussage stammt aus der bestehenden Website oder aus claude.txt; keine Zahlen ohne Beleg.
 * - Preise werden NIE abgetippt, sondern aus den Preis-Modulen gelesen (ki-telefonassistent-preise.ts,
 *   telefonie-paket.ts, support-kosten.ts). Webdesign und Digital Signage haben kein eigenes Modul: ihre
 *   Beträge stehen unten als Konstante, und scripts/s2027-einheit-test.mjs prüft sie gegen die Seiten.
 * - Deutsch (Schweiz), ss statt Eszett, keine Gedankenstriche, Sie-Form.
 *
 * Reines TypeScript ohne React- und Next-Importe (Node-Prüfskripte laden die Datei direkt).
 */
import { KI_BASIS, KI_PREISE_PFAD } from '@/components/ki-telefonassistent/seiten';
import {
    abPreis,
    chf,
    EINRICHTUNG_EINMALIG,
    LAUFZEIT_HINWEIS,
    MWST_HINWEIS,
    PAKETE,
    PREIS_ZUSATZMINUTE,
} from '@/lib/ki-telefonassistent-preise';
import {
    ANFAHRT_PAUSCHALE,
    BETREUUNG_GRUNDPAUSCHALE,
    REMOTE_STUNDENSATZ,
    VOR_ORT_STUNDENSATZ,
} from '@/lib/support-kosten';
import {
    berechneInfraOnePaket,
    LIZENZPAKETE,
    MODELL_NAME,
    OFFERTE_AB_BENUTZER,
    PREIS_FESTE_IP,
    PREIS_FLATRATE_CH,
    PREIS_FLATRATE_CH_EU,
    PREIS_INTERNET_10GBIT,
    PREIS_INTERNET_1GBIT,
} from '@/lib/telefonie-paket';
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';
// [11.12.2026] S2027 gesamt: Produktname aus einer Quelle (Sitzung C), damit ein Namensentscheid an einer Stelle greift
import { GATTUNG, PRODUKT } from '@/lib/ki-produkt';

/** Adresse der Produktseite InfraOne Central (entsteht in Sitzung B). Verlinkt nur bei CENTRAL_SICHTBAR. */
export const CENTRAL_PFAD = '/produkte/infraone-central';
export const PRODUKTE_PFAD = '/produkte';

/**
 * Name eines lucide-Icons als Text. Die Abbildung auf Komponenten steht in
 * src/components/layout/nav-icons.tsx (vollständig, TypeScript prüft es).
 */
export const ICON_NAMEN = [
    'Headset',
    'Server',
    'ShieldCheck',
    'Cloud',
    'Wifi',
    'Video',
    'Phone',
    'AudioLines',
    'Palette',
    'Tv',
    'Code',
    'ListChecks',
    'Workflow',
    'Languages',
    'Tag',
    'LayoutGrid',
    'Building2',
    'CircleHelp',
    'PhoneForwarded',
    'Users',
    'Router',
    'Handshake',
    'Newspaper',
    'Mail',
    'PhoneCall',
    'Sparkles',
    'Boxes',
    'Award',
    'MonitorSmartphone',
    'Network',
    'MessagesSquare',
] as const;
export type IconName = (typeof ICON_NAMEN)[number];

/* ------------------------------------------------------------------------------------------------
 * Vier Geschäftsfelder (claude.txt Abschnitt 4)
 * ---------------------------------------------------------------------------------------------- */

export type FeldId = 'it-infrastruktur' | 'telefonie-kommunikation' | 'web-software' | 'ki-automatisierung';

export interface Leistung {
    /** Bezeichnung in Navigation und Listen */
    titel: string;
    href: string;
    /** ein sachlicher Satz (Startseite, /leistungen, /ai-information) */
    kurz: string;
    icon: IconName;
    /** Technik und Marken, wie bisher auf /leistungen (Untertitel der Karten) */
    technik?: string;
    /** eigenes Produkt von InfraOne */
    produkt?: boolean;
    badge?: string;
}

export interface Geschaeftsfeld {
    id: FeldId;
    titel: string;
    /** ein Satz: worum es geht */
    einleitung: string;
    /** Alltagsbegriffe, an denen sich klassische IT-Kunden sofort wiederfinden (claude.txt Abschnitt 3) */
    stichworte: string[];
    icon: IconName;
    leistungen: Leistung[];
}

/** Badge für Neuheiten (wie bisher am KI-Telefonassistenten) */
export const NEU = 'Neu';

/**
 * Feld «KI & Automatisierung» mit und ohne InfraOne Central (Schalter in central-sichtbarkeit.ts).
 * Ohne Central bliebe dort nur «KI für KMU» (eine einzelne Karte auf /leistungen, eine Zeile im Menü). Die Fassung
 * ohne Central zeigt deshalb die beiden Angebote, die /software-entwicklung schon heute getrennt beschreibt
 * (Anker #ki-potenzialanalyse und #ki-integration); alle Sätze stammen von dort.
 */
const KI_FELD_EINLEITUNG = CENTRAL_SICHTBAR
    ? 'KI dort einsetzen, wo sie Zeit spart: Abläufe automatisieren, Systeme verbinden und Geschäftsprozesse zentral steuern.'
    : 'KI dort einsetzen, wo sie Zeit spart: Potenzial prüfen, Abläufe automatisieren und Systeme verbinden.';
const KI_FUER_KMU_KURZ = CENTRAL_SICHTBAR
    ? 'KI-Potenzialanalyse und KI in bestehende Abläufe einbauen.'
    : 'KI-Potenzialanalyse: wo KI in Ihren Abläufen wirklich Zeit spart, und wo nicht.';
/** ohne Central steht «KI-Integration» als eigene Karte daneben; /software-entwicklung: «Beratung zu CHF 200 pro Stunde» */
const KI_FUER_KMU_TECHNIK = CENTRAL_SICHTBAR ? 'KI-Potenzialanalyse · KI-Integration' : 'KI-Potenzialanalyse · Beratung';
const CENTRAL_LEISTUNG: Leistung = { titel: 'InfraOne Central', href: CENTRAL_PFAD, kurz: 'Das Business OS von InfraOne: Kunden, Offerten, Rechnungen und Abläufe an einem Ort.', icon: 'Boxes', produkt: true, badge: NEU };
const KI_INTEGRATION_LEISTUNG: Leistung = {
    titel: 'KI-Integration',
    href: '/software-entwicklung#ki-integration',
    kurz: 'KI in bestehende Abläufe einbauen: Dokumente, die sich selbst ablegen, vorsortierte E-Mails, ein Assistent für Ihre eigenen Unterlagen.',
    icon: 'Workflow',
    technik: 'Dokumente · E-Mail · Assistent',
};

export const GESCHAEFTSFELDER: Geschaeftsfeld[] = [
    {
        id: 'it-infrastruktur',
        titel: 'IT & Infrastruktur',
        einleitung: 'Arbeitsplätze, Server, Netzwerk, Microsoft 365 und Sicherheit: eingerichtet, betreut und erreichbar, wenn etwas klemmt.',
        stichworte: ['IT-Support', 'Arbeitsplätze', 'Server', 'WLAN', 'Backup', 'Microsoft 365'],
        icon: 'Server',
        leistungen: [
            { titel: 'IT-Support', href: '/it-support', kurz: 'Hilfe per Fernwartung und vor Ort, mit offenen Preisen und Kostenrechner.', icon: 'Headset', technik: 'Fernwartung · Vor-Ort-Einsatz · IT-Dienstleistungsvertrag' },
            { titel: 'IT-Systeme & Netzwerke', href: '/it-netzwerke', kurz: 'Server, Virtualisierung, Netzwerk und Cloud planen, aufbauen und betreuen.', icon: 'Server', technik: 'Server · Virtualisierung · Backup · Netzwerk' },
            { titel: 'IT-Sicherheit', href: '/it-sicherheit', kurz: 'Firewall, Endpoint-Schutz, geprüfte Backups und Updates als Grundschutz.', icon: 'ShieldCheck', technik: 'Fortinet · Sophos · Veeam' },
            { titel: 'Microsoft 365', href: '/microsoft-365', kurz: 'E-Mail, Teams und Office einrichten, migrieren und betreuen.', icon: 'Cloud', technik: 'Einrichtung · Migration · Betrieb' },
            { titel: 'WLAN', href: '/wlan', kurz: 'Firmen-WLAN für Büro, Werkstatt und Lager: ausgeleuchtet, installiert, überwacht.', icon: 'Wifi', technik: 'Ubiquiti UniFi · TP-Link Omada' },
            { titel: 'Videoüberwachung', href: '/videoueberwachung', kurz: 'Kameras und Videomanagement mit Milestone, UniFi Protect und Aluha.', icon: 'Video', technik: 'Milestone · UniFi Protect · Aluha' },
        ],
    },
    {
        id: 'telefonie-kommunikation',
        titel: 'Telefonie & Kommunikation',
        einleitung: 'Cloud-Telefonanlagen, Internetanschluss und ein KI-Telefonassistent: erreichbar bleiben, ohne eigene Anlage im Keller.',
        stichworte: ['Telefonanlage', 'VoIP', 'Internet', 'Microsoft Teams'],
        icon: 'Phone',
        leistungen: [
            { titel: 'Cloud-Telefonie', href: '/cloud-telefonie', kurz: 'Telefonanlagen mit Peoplefone, 3CX und Yeastar, dazu Internet von iway.', icon: 'Phone', technik: 'Peoplefone · 3CX · Yeastar · iway' },
            { titel: 'Microsoft Teams Telefonie', href: '/cloud-telefonie/ms-teams', kurz: 'Microsoft Teams als Telefonanlage, zum Beispiel per Direct Routing über Peoplefone.', icon: 'Users', technik: 'Direct Routing · Peoplefone' },
            { titel: PRODUKT, href: KI_BASIS, kurz: 'Der KI-Telefonassistent nimmt Anrufe an, wenn niemand Zeit hat.', icon: 'AudioLines', produkt: true, badge: NEU },
        ],
    },
    {
        id: 'web-software',
        titel: 'Web & Software',
        einleitung: 'Websites mit offenen Preisen, Software nach Mass, Schnittstellen zwischen Systemen und Digital Signage mit eigener Software.',
        stichworte: ['Website', 'Webanwendung', 'Schnittstellen', 'Infoscreens'],
        icon: 'Code',
        leistungen: [
            { titel: 'Webdesign', href: '/webdesign', kurz: 'Websites für KMU mit Wix, WordPress oder Next.js, Preise online.', icon: 'Palette', technik: 'WordPress · Wix · Next.js' },
            { titel: 'Software nach Mass', href: '/software-entwicklung#software-nach-mass', kurz: 'Webanwendungen, Schnittstellen und Automatisierungen, wenn Standardsoftware nicht passt.', icon: 'Code', technik: 'Webanwendungen · Schnittstellen · Automatisierung' },
            { titel: 'Digital Signage', href: '/digital-signage', kurz: 'Werbebildschirme und Infoscreens mit eigener Software, ohne Abo.', icon: 'Tv', technik: 'Eigene Software · Lokal betrieben', produkt: true },
        ],
    },
    {
        id: 'ki-automatisierung',
        titel: 'KI & Automatisierung',
        einleitung: KI_FELD_EINLEITUNG,
        stichworte: ['KI-Beratung', 'KI-Assistenten', 'Prozessautomatisierung', 'Integration'],
        icon: 'Sparkles',
        leistungen: [
            { titel: 'KI für KMU', href: '/software-entwicklung', kurz: KI_FUER_KMU_KURZ, icon: 'Sparkles', technik: KI_FUER_KMU_TECHNIK },
            CENTRAL_SICHTBAR ? CENTRAL_LEISTUNG : KI_INTEGRATION_LEISTUNG,
        ],
    },
];

/** Alle Leistungen der vier Felder (ohne Doppel) */
export function alleLeistungen(): Leistung[] {
    const gesehen = new Set<string>();
    return GESCHAEFTSFELDER.flatMap((f) => f.leistungen).filter((l) => (gesehen.has(l.href) ? false : (gesehen.add(l.href), true)));
}

/* ------------------------------------------------------------------------------------------------
 * Eigene Produkte (claude.txt Abschnitt 5)
 * ---------------------------------------------------------------------------------------------- */

export type ProduktId = 'onecall-ai' | 'infraone-central' | 'digital-signage';

export interface Produkt {
    id: ProduktId;
    name: string;
    /** Gattungsbegriff (Suchbegriff), steht immer neben dem Namen */
    gattung: string;
    href: string;
    icon: IconName;
    /** ein Satz: welches Problem gelöst wird */
    kurz: string;
    /** zwei bis drei Sätze, sachlich */
    beschreibung: string;
    /** belegte Funktionen */
    merkmale: string[];
    /** Ablauf als Prozessgrafik (drei bis fünf Schritte, je ein bis drei Wörter) */
    ablauf: string[];
    /** Preis als Text aus dem Preis-Modul; null = kein bestätigter Preis */
    preis: string | null;
    /** Stand des Produkts, nur Belegtes */
    stand: string;
    cta: { label: string; href: string };
    nebenCta?: { label: string; href: string };
    badge?: string;
}

/** «ab CHF 49 pro Monat, inkl. MwSt.» aus dem Preis-Modul */
export function oneCallAbPreisText(): string {
    return `ab CHF ${chf(abPreis())} pro Monat, ${MWST_HINWEIS}`;
}

/** Alle eigenen Produkte, auch die ausgeblendeten. Angezeigt wird PRODUKTE (unten). */
const ALLE_PRODUKTE: Produkt[] = [
    {
        id: 'onecall-ai',
        name: PRODUKT,
        gattung: GATTUNG,
        href: KI_BASIS,
        icon: 'AudioLines',
        kurz: 'Nimmt Anrufe entgegen, wenn niemand Zeit hat, und schickt nach jedem Gespräch eine Notiz per E-Mail.',
        beschreibung:
            'OneCall AI führt das Telefongespräch selbst: Er beantwortet Fragen aus dem Wissen Ihrer Website und Ihren Angaben, erfasst Name, Anliegen und Rückrufnummer und meldet Notfälle weiter. Er versteht Schweizerdeutsch, Hochdeutsch und Englisch.',
        merkmale: [
            'Antwortet rund um die Uhr',
            'Gesprächsnotiz per E-Mail nach jedem Anruf',
            // [11.12.2026] Paketmerkmal laut ki-telefonassistent-preise.ts (Business), Hinweis Sitzung C
            'Weiterleitung an eine Person und Notfallmeldung (ab Paket Business)',
            'Eigene Nummer behalten oder neue Nummer',
        ],
        ablauf: ['Anruf geht ein', 'KI führt das Gespräch', 'Notiz per E-Mail', 'Weiterleitung bei Bedarf'],
        preis: oneCallAbPreisText(),
        stand: 'Funktionsfähig und buchbar. Live-Test mit Ihrer eigenen Website, ohne Anmeldung.',
        cta: { label: 'Live-Test starten', href: KI_BASIS },
        nebenCta: { label: 'Preise ansehen', href: KI_PREISE_PFAD },
        badge: NEU,
    },
    {
        id: 'infraone-central',
        name: 'InfraOne Central',
        gattung: 'Business OS',
        href: CENTRAL_PFAD,
        icon: 'Boxes',
        kurz: 'Eine zentrale Plattform für Kunden, Offerten, Rechnungen, Buchhaltung und Abläufe statt vieler Einzellösungen.',
        beschreibung:
            // [11.12.2026] erster Satz wortgleich wie von Sitzung B für die /produkte-Karte gewünscht (S2027-B-central-bericht.md)
            'Das Business OS von InfraOne verbindet Kundenverwaltung, Offerten, Verträge, Rechnungen und Buchhaltung auf einer Plattform, mit Microsoft 365 und einem integrierten KI-Assistenten. Alle Grundfunktionen arbeiten auch ohne KI. Wiederkehrende Abläufe lassen sich automatisieren, externe Systeme über Schnittstellen anbinden.',
        merkmale: [
            'Kunden, Offerten, Rechnungen und Buchhaltung',
            'Produkte und Vertragsgenerierung',
            'Automatisierung von Geschäftsprozessen',
            'Integration von Microsoft 365 und externen Systemen',
            'Optionaler KI-Assistent im Chatfenster',
        ],
        ablauf: ['Anfrage', 'Offerte', 'Auftrag und Vertrag', 'Rechnung', 'Buchhaltung'],
        preis: null,
        stand: 'Im eigenen Betrieb von InfraOne im Einsatz. Demo und Beratung auf Anfrage.',
        cta: { label: 'InfraOne Central ansehen', href: CENTRAL_PFAD },
        nebenCta: { label: 'Demo anfragen', href: '/kontakt?subject=InfraOne%20Central' },
        badge: NEU,
    },
    {
        id: 'digital-signage',
        name: 'Digital Signage',
        gattung: 'Eigene Signage-Software',
        href: '/digital-signage',
        icon: 'Tv',
        kurz: 'Werbebildschirme und Infoscreens mit selbst entwickelter Software, einmal bezahlt, ohne Abo.',
        beschreibung:
            'Die Signage-Software von InfraOne läuft lokal auf einem Mini-Server, ohne Cloud-Abhängigkeit und ohne Abo-Kosten. Display, Mini-Server, Installation, Design und Schulung sind im Komplettpaket enthalten.',
        merkmale: ['Keine monatlichen Kosten', 'Lokal betrieben, ohne Cloud', 'Installation, Design und Schulung inklusive'],
        ablauf: ['Inhalte gestalten', 'Zeitplan festlegen', 'Bildschirme zeigen an'],
        preis: null, // wird unten aus SIGNAGE_AB_EINMALIG gesetzt
        stand: 'Eigene Software von InfraOne. Die Seite zeigt die Bedienung mit echten Ansichten.',
        cta: { label: 'Digital Signage ansehen', href: '/digital-signage' },
    },
];

/* ------------------------------------------------------------------------------------------------
 * Preise, die kein eigenes Modul haben (Wert hier, Prüfung gegen die Seiten in s2027-einheit-test.mjs)
 * ---------------------------------------------------------------------------------------------- */

/** Digital Signage: Komplettpaket einmalig ab (digital-signage/page.tsx, schema.ts) */
export const SIGNAGE_AB_EINMALIG = 1590;
/** Webdesign-Pakete (WebdesignContent.tsx, webdesign/page.tsx) */
export const WEBDESIGN_PAKETE = [
    { name: 'Starter', preis: 990 },
    { name: 'KMU', preis: 2490 },
    { name: 'Pro', preis: 4990 },
] as const;

ALLE_PRODUKTE.find((p) => p.id === 'digital-signage')!.preis = `ab CHF ${chf(SIGNAGE_AB_EINMALIG)} einmalig, keine Abo-Kosten`;

/**
 * Die sichtbaren eigenen Produkte: bei CENTRAL_SICHTBAR alle drei (OneCall AI, InfraOne Central, Digital Signage),
 * sonst OneCall AI und Digital Signage. Navigation, Startseite, Footer, /produkte, /ai-information und das Schema lesen nur diese Liste.
 */
export const PRODUKTE: Produkt[] = ALLE_PRODUKTE.filter((p) => CENTRAL_SICHTBAR || p.id !== 'infraone-central');

/** Namen der sichtbaren Produkte als Aufzählung: «OneCall AI, InfraOne Central und Digital Signage» bzw. «OneCall AI und Digital Signage» */
export function produktNamenText(): string {
    const namen = PRODUKTE.map((p) => p.name);
    return namen.length < 2 ? namen.join('') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`;
}

/* ------------------------------------------------------------------------------------------------
 * Preisübersicht (für /ai-information und /llms.txt): alles aus den Modulen zusammengesetzt
 * ---------------------------------------------------------------------------------------------- */

export interface PreisBlock {
    titel: string;
    href: string;
    zeilen: string[];
    hinweis?: string;
}

const bis = (label: string) => label.replace('–', ' bis ');

export function preisUebersicht(): PreisBlock[] {
    const beispiel = berechneInfraOnePaket({ modell: 'plus', benutzer: 20, flatrate: 'cheu', flatPakete: 1, rufnummern: 10, internet: '1g', festeIp: true });
    return [
        {
            titel: 'IT-Support',
            href: '/it-support',
            zeilen: [
                `Fernwartung: CHF ${REMOTE_STUNDENSATZ} pro Stunde, im 15-Minuten-Takt`,
                `Vor Ort für KMU: CHF ${VOR_ORT_STUNDENSATZ} pro Stunde, mindestens 30 Minuten`,
                `Anfahrt: CHF ${ANFAHRT_PAUSCHALE} pauschal, in Winterthur und Andelfingen keine Anfahrt`,
                `IT-Dienstleistungsvertrag (Support und IT-Verwaltung pauschal): ab CHF ${BETREUUNG_GRUNDPAUSCHALE} pro Monat, monatlich kündbar`,
            ],
            // [11.12.2026] Inhaber: nur KI-Telefonassistent und Cloud-Telefonie inkl. MwSt., alles andere exkl. MwSt.
            hinweis: 'Preise exkl. MwSt. Zuschläge ausserhalb der Bürozeiten und der Online-Kostenrechner stehen auf /it-support.',
        },
        {
            titel: 'Cloud-Telefonie und Internet',
            href: '/cloud-telefonie',
            zeilen: [
                `${MODELL_NAME.basic}: ${LIZENZPAKETE.basic.map((s) => `${bis(s.label)} Benutzer CHF ${s.preis}`).join(', ')} pro Monat`,
                `${MODELL_NAME.plus}: ${LIZENZPAKETE.plus.map((s) => `${bis(s.label)} Benutzer CHF ${s.preis}`).join(', ')} pro Monat; über ${OFFERTE_AB_BENUTZER} Benutzer Offerte`,
                `Flatrate Schweiz CHF ${PREIS_FLATRATE_CH}, Flatrate Schweiz und EU CHF ${PREIS_FLATRATE_CH_EU} pro Paket und Monat`,
                `Internet (iway Glasfaser): 1 Gbit/s CHF ${PREIS_INTERNET_1GBIT}, 10 Gbit/s CHF ${PREIS_INTERNET_10GBIT} pro Monat, feste IP-Adresse CHF ${PREIS_FESTE_IP}`,
                ...(beispiel ? [`Beispiel 20 Benutzer mit vPBX PLUS, Flatrate Schweiz und EU, 10 Rufnummern, Internet 1 Gbit/s und fester IP: CHF ${beispiel.summe} pro Monat`] : []),
            ],
            hinweis: 'Alle Preise inkl. MwSt. Der Preis der Telefonanlage gilt pauschal je Benutzerstufe, ohne zusätzliche Grundgebühr. Laufzeit 24 Monate.',
        },
        {
            titel: `${PRODUKT} (${GATTUNG})`,
            href: KI_PREISE_PFAD,
            zeilen: [
                ...PAKETE.map((p) =>
                    p.preisMonat === null
                        ? `${p.name}: auf Anfrage`
                        : `${p.name}: CHF ${chf(p.preisMonat)} pro Monat, ${p.minuten} Gesprächsminuten`,
                ),
                `Einrichtung einmalig CHF ${chf(EINRICHTUNG_EINMALIG)}, jede zusätzliche Gesprächsminute CHF ${chf(PREIS_ZUSATZMINUTE)}`,
            ],
            hinweis: `Alle Preise ${MWST_HINWEIS}, ${LAUFZEIT_HINWEIS}.`,
        },
        {
            titel: 'Webdesign',
            href: '/webdesign',
            zeilen: WEBDESIGN_PAKETE.map((p) => `${p.name}-Paket: CHF ${chf(p.preis)}`),
            hinweis: 'Preise exkl. MwSt.',
        },
        {
            titel: 'Digital Signage',
            href: '/digital-signage',
            zeilen: [`Komplettpaket ab CHF ${chf(SIGNAGE_AB_EINMALIG)} einmalig (Display, Mini-Server, Installation, Design, Schulung), keine Abo-Kosten`],
            hinweis: 'Preis exkl. MwSt.',
        },
        ...(CENTRAL_SICHTBAR
            ? [
                  {
                      titel: 'InfraOne Central',
                      href: CENTRAL_PFAD,
                      zeilen: ['Kein öffentlicher Preis. Demo und Offerte auf Anfrage.'],
                  },
              ]
            : []),
    ];
}
