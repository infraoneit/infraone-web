/**
 * InfraOne Central: alle Texte der Produktseite an einer Stelle (S2027-B, 10.12.2026).
 *
 * Regel: Jede Produktaussage hier braucht einen Beleg. Die Belegliste steht im Bericht
 * auftraege/ergebnisse/S2027-B-central-bericht.md. Quelle der zehn Funktionen ist das
 * Pflichtenheft des Inhabers (claude.txt, Abschnitt 5); Einzelheiten stammen nur aus
 * Funktionen, die in den Produktnotizen als fertig und im Einsatz beschrieben sind.
 * Kein Preis, keine Kundennamen, keine Kennzahlen.
 */

export const CENTRAL_PFAD = '/produkte/infraone-central';
export const CENTRAL_NAME = 'InfraOne Central';

export const META = {
    /** höchstens 60 Zeichen, absolut (ohne Template-Zusatz) */
    titel: 'InfraOne Central: Business OS für Schweizer KMU | InfraOne',
    /** 120 bis 155 Zeichen */
    beschreibung:
        'InfraOne Central verbindet Kunden, Offerten, Verträge, Rechnungen und Buchhaltung auf einer Plattform, mit Microsoft 365 und KI-Assistent. Demo anfragen.',
    keywords: [
        'InfraOne Central',
        'Business OS',
        'ERP KMU Schweiz',
        'Offerten und Rechnungen Software',
        'Geschäftsprozessautomatisierung',
        'KI-Assistent ERP',
        'Microsoft 365 Integration',
    ],
} as const;

/** Anker der Seite */
export const ANKER = {
    ablauf: 'ablauf',
    plattform: 'plattform',
    ki: 'ki-assistent',
    funktionen: 'funktionen',
    stand: 'stand',
    faq: 'faq',
    demo: 'demo',
} as const;

export const HERO = {
    ueberzeile: 'Eigenes Produkt von InfraOne',
    h1: 'InfraOne Central: Ihr Unternehmen auf einer Plattform',
    lead: 'Kunden, Offerten, Verträge, Rechnungen und Buchhaltung in einem System, verbunden mit Microsoft 365 und über Schnittstellen offen für weitere Anwendungen. Für KMU jeder Branche, die Abläufe digitalisieren und weniger von Hand erledigen wollen.',
    kiZeile: 'Mit integriertem KI-Assistenten. Alle Grundfunktionen arbeiten auch ohne KI.',
    knopfDemo: 'Demo anfragen',
    knopfAblauf: 'So funktioniert es',
    fakten: ['Bei InfraOne selbst im Einsatz', 'Branchenübergreifend', 'Von InfraOne aus Winterthur'],
} as const;

/* ------------------------------------------------------------------ */
/* Ablauf: ein Geschäftsvorgang von Anfang bis Ende                    */
/* ------------------------------------------------------------------ */

export type SchrittId = 'kunde' | 'offerte' | 'auftrag' | 'vertrag' | 'rechnung' | 'buchhaltung';

export interface Schritt {
    id: SchrittId;
    kurz: string;
    titel: string;
    text: string;
}

export const ABLAUF_TITEL = 'Ein Vorgang, ein System';
export const ABLAUF_INTRO =
    'Was einmal erfasst ist, fliesst weiter. Aus dem Kunden wird die Offerte, aus der angenommenen Offerte der Auftrag, daraus Vertrag und Rechnung, und die Zahlen landen in der Buchhaltung. Niemand muss dieselben Angaben ein zweites Mal abtippen.';

export const ABLAUF: Schritt[] = [
    {
        id: 'kunde',
        kurz: 'Kunde',
        titel: 'Kunde erfassen',
        text: 'Kontaktdaten und Adressen an einem Ort. Jede Offerte und Rechnung greift auf denselben Kundenstamm zu.',
    },
    {
        id: 'offerte',
        kurz: 'Offerte',
        titel: 'Offerte erstellen',
        text: 'Positionen aus dem eigenen Produktkatalog, Rabatte und Zwischensummen. Der Status zeigt, ob die Offerte gesendet, angenommen oder abgelehnt ist.',
    },
    {
        id: 'auftrag',
        kurz: 'Auftrag',
        titel: 'Auftrag abwickeln',
        text: 'Die angenommene Offerte wird zum Projekt mit Aufgaben, Material und Änderungen. Nachträge werden im Projekt festgehalten.',
    },
    {
        id: 'vertrag',
        kurz: 'Vertrag',
        titel: 'Vertrag generieren',
        text: 'Verträge entstehen aus Ihren Vorlagen und Bausteinen als Word- und PDF-Dokument. Für wiederkehrende Leistungen legt Central je Periode die Rechnungsentwürfe an.',
    },
    {
        id: 'rechnung',
        kurz: 'Rechnung',
        titel: 'Rechnung stellen',
        text: 'Rechnungen direkt aus der Offerte, auch als Teilrechnung, mit Schweizer QR-Rechnung. Offene Beträge und Mahnungen behalten Sie im Blick.',
    },
    {
        id: 'buchhaltung',
        kurz: 'Buchhaltung',
        titel: 'Buchhaltung',
        text: 'Umsätze, offene Forderungen und Eingangsrechnungen an einem Ort, mit Auswertungen nach Jahr, Quartal und Kategorie und Export nach Excel.',
    },
];

/* ------------------------------------------------------------------ */
/* Plattform: Drehscheibe zwischen Team, KI, Microsoft 365, Schnittstellen */
/* ------------------------------------------------------------------ */

export const PLATTFORM_TITEL = 'Die Drehscheibe Ihres Unternehmens';
export const PLATTFORM_INTRO =
    'InfraOne Central ist nicht einfach ein weiteres Programm neben vielen. Es verbindet die Menschen, die Daten und die Systeme, mit denen Ihr Unternehmen arbeitet, und macht daraus durchgehende Abläufe.';

export const PLATTFORM = {
    zugaenge: {
        titel: 'Wer damit arbeitet',
        eintraege: [
            { titel: 'Ihr Team', text: 'Erfasst, prüft und gibt frei.' },
            { titel: 'KI-Assistent', text: 'Löst Vorgänge im Chat aus.' },
        ],
    },
    kern: {
        titel: 'InfraOne Central',
        untertitel: 'Ein System, gemeinsame Daten',
        module: ['Kunden', 'Produkte', 'Offerten', 'Aufträge', 'Verträge', 'Rechnungen', 'Buchhaltung', 'Automatisierung'],
    },
    verbindungen: {
        titel: 'Womit es verbunden ist',
        eintraege: [
            { titel: 'Microsoft 365', text: 'E-Mail-Versand aus Central.' },
            { titel: 'Externe Systeme', text: 'Anbindung über Schnittstellen.' },
        ],
    },
} as const;

export const PLATTFORM_PUNKTE = [
    {
        titel: 'Gemeinsame Daten',
        text: 'Kunden und Produkte existieren einmal. Ändern Sie Bild oder Beschreibung eines Produkts, übernehmen offene Offertentwürfe die Änderung automatisch.',
    },
    {
        titel: 'Microsoft 365 eingebunden',
        text: 'Offerten und Rechnungen gehen direkt aus Central per E-Mail über Microsoft 365 hinaus, ohne Umweg über ein separates Mailprogramm.',
    },
    {
        titel: 'Offen für andere Systeme',
        text: 'Über Schnittstellen lassen sich externe Systeme anbinden. Welche Anbindung bei Ihnen sinnvoll ist, klären wir im Gespräch.',
    },
] as const;

/* ------------------------------------------------------------------ */
/* KI-Assistent: Beispiel im Chatfenster                                */
/* ------------------------------------------------------------------ */

export const KI_TITEL = 'Ein Geschäftsvorgang per Chat';
export const KI_INTRO =
    'Der integrierte KI-Assistent nimmt Aufträge in normaler Sprache entgegen und führt sie in Central aus, zum Beispiel eine Offerte oder eine Rechnung erstellen. Er arbeitet mit denselben Daten wie Ihr Team.';

export const KI_CHAT = {
    kopf: 'KI-Assistent',
    frage: 'Erstelle für die Beispiel AG eine Offerte für Material und Montage.',
    antwort: 'Erledigt. Die Offerte für die Beispiel AG liegt als Entwurf in Central bereit.',
    beleg: { titel: 'Offerte · Entwurf', zeilen: ['Beispiel AG', 'Material', 'Montage'] },
    status: 'Status: Entwurf',
    hinweis: 'Beispiel, vereinfacht dargestellt. Die Beispiel AG ist frei erfunden.',
} as const;

export const KI_SCHRITTE = [
    { wer: 'Sie', titel: 'Auftrag im Chat', text: 'Sie schreiben, was zu tun ist, so wie Sie es einer Mitarbeiterin sagen würden.' },
    { wer: 'KI', titel: 'Central führt aus', text: 'Der Assistent führt den Auftrag in Central aus und legt zum Beispiel die Offerte an.' },
    { wer: 'Sie', titel: 'Sie behalten den Überblick', text: 'Die Offerte liegt als Entwurf in Central wie jede andere. Sie prüfen sie, passen sie bei Bedarf an und senden sie.' },
] as const;

export const KI_REGELN = [
    {
        titel: 'Funktioniert auch ohne KI',
        text: 'Alle Grundfunktionen von Central sind ohne künstliche Intelligenz voll nutzbar. Der Assistent ist eine Erweiterung, keine Voraussetzung.',
    },
    {
        titel: 'Sie bestimmen, wie viel automatisch läuft',
        text: 'Für automatisierbare Abläufe wählen Sie die Stufe: aus, nur Vorschläge, mit Einspruchsfrist oder selbständig. Eine von Ihnen gesetzte Betragsgrenze hat immer Vorrang.',
    },
] as const;

/* ------------------------------------------------------------------ */
/* Funktionen: gruppiert, die zehn bestätigten Funktionen               */
/* ------------------------------------------------------------------ */

export type FunktionIcon =
    | 'kunden'
    | 'offerten'
    | 'produkte'
    | 'vertraege'
    | 'automatisierung'
    | 'rechnungen'
    | 'buchhaltung'
    | 'microsoft'
    | 'schnittstellen'
    | 'ki';

export interface Funktion {
    icon: FunktionIcon;
    titel: string;
    text: string;
}

export interface FunktionsGruppe {
    titel: string;
    funktionen: Funktion[];
}

export const FUNKTIONEN_TITEL = 'Was InfraOne Central abdeckt';
export const FUNKTIONEN_INTRO = 'Zehn Bereiche, ein System. Sie nutzen, was Ihr Unternehmen braucht.';

export const FUNKTIONEN: FunktionsGruppe[] = [
    {
        titel: 'Verkauf',
        funktionen: [
            { icon: 'kunden', titel: 'Kundenverwaltung', text: 'Kundenstamm mit Kontaktdaten als Grundlage für jedes Dokument.' },
            { icon: 'offerten', titel: 'Offerten', text: 'Offerten mit Katalogpositionen, Rabatten und Status bis zur Annahme.' },
            { icon: 'produkte', titel: 'Produktverwaltung', text: 'Eigener Produktkatalog mit Kategorien, Bildern und Preisen.' },
        ],
    },
    {
        titel: 'Abwicklung',
        funktionen: [
            { icon: 'vertraege', titel: 'Vertragsgenerierung', text: 'Verträge aus Vorlagen und Bausteinen, als Word- und PDF-Dokument.' },
            { icon: 'automatisierung', titel: 'Geschäftsprozessautomatisierung', text: 'Wiederkehrende Abläufe automatisieren, in Stufen vom Vorschlag bis zur selbständigen Ausführung.' },
        ],
    },
    {
        titel: 'Finanzen',
        funktionen: [
            { icon: 'rechnungen', titel: 'Rechnungen', text: 'Rechnungen aus Offerten, mit QR-Rechnung und Mahnwesen.' },
            { icon: 'buchhaltung', titel: 'Buchhaltung', text: 'Umsätze, offene Forderungen und Eingangsrechnungen mit Auswertungen.' },
        ],
    },
    {
        titel: 'Vernetzung',
        funktionen: [
            { icon: 'microsoft', titel: 'Microsoft 365', text: 'Offerten und Rechnungen per E-Mail über Microsoft 365 versenden.' },
            { icon: 'schnittstellen', titel: 'Externe Systeme und Schnittstellen', text: 'Anbindung weiterer Anwendungen über Schnittstellen.' },
            { icon: 'ki', titel: 'KI-Assistent', text: 'Geschäftsvorgänge per Chat auslösen, ergänzend zur normalen Bedienung.' },
        ],
    },
];

/* ------------------------------------------------------------------ */
/* Stand und Einführung                                                 */
/* ------------------------------------------------------------------ */

export const STAND_TITEL = 'Wo InfraOne Central heute steht';
export const STAND = [
    {
        titel: 'Im eigenen Betrieb im Einsatz',
        text: 'InfraOne wickelt das eigene Geschäft mit Central ab: Kunden, Offerten, Aufträge, Rechnungen und Buchhaltung. Was wir Ihnen zeigen, nutzen wir selbst.',
    },
    {
        titel: 'Jetzt für weitere Unternehmen',
        text: 'Central ist branchenübergreifend aufgebaut und steht nun auch anderen Unternehmen offen. Ob es zu Ihren Abläufen passt, klären wir ehrlich im Gespräch.',
    },
] as const;

export const EINFUEHRUNG_TITEL = 'So lernen Sie Central kennen';
export const EINFUEHRUNG = [
    { titel: 'Demo anfragen', text: 'Sie schicken uns Ihre Anfrage über das Formular auf dieser Seite oder rufen an.' },
    { titel: 'Central live sehen', text: 'Wir zeigen Ihnen Central an Beispieldaten und gehen dabei auf Ihre Abläufe ein.' },
    { titel: 'Gemeinsam entscheiden', text: 'Sie wissen danach, was Central bei Ihnen abdecken würde und wie die nächsten Schritte aussehen.' },
] as const;

/* ------------------------------------------------------------------ */
/* FAQ                                                                  */
/* ------------------------------------------------------------------ */

export interface FaqEintrag {
    frage: string;
    antwort: string;
}

export const FAQ: FaqEintrag[] = [
    {
        frage: 'Was ist InfraOne Central?',
        antwort:
            'InfraOne Central ist das Business OS von InfraOne: eine Plattform, auf der Kundenverwaltung, Offerten, Rechnungen, Buchhaltung, Produktverwaltung und Vertragsgenerierung zusammenlaufen. Central verbindet diese Bereiche mit Microsoft 365 und externen Systemen und automatisiert wiederkehrende Abläufe.',
    },
    {
        frage: 'Ist InfraOne Central ein ERP?',
        antwort:
            'Central deckt Aufgaben eines ERP ab, ist aber als zentrale Plattform gedacht: Es verbindet Daten, Abläufe und bestehende Systeme Ihres Unternehmens, statt nur ein weiteres Programm daneben zu sein. Es ist ein einziges Produkt, nicht mehrere Systeme.',
    },
    {
        frage: 'Für welche Unternehmen eignet sich Central?',
        antwort:
            'Für kleine und mittlere Unternehmen jeder Branche, die Offerten, Aufträge, Verträge und Rechnungen heute auf mehrere Programme, Tabellen und Dokumente verteilen und das in einem System zusammenführen wollen.',
    },
    {
        frage: 'Brauche ich die KI, um Central zu nutzen?',
        antwort:
            'Nein. Alle grundlegenden Funktionen arbeiten unabhängig von künstlicher Intelligenz. Der KI-Assistent ist eine Erweiterung: Er löst Vorgänge wie Offerten oder Rechnungen über ein Chatfenster aus.',
    },
    {
        frage: 'Wer entscheidet, was der KI-Assistent ausführt?',
        antwort:
            'Sie. Der Assistent führt aus, was Sie ihm im Chat auftragen, und das Ergebnis liegt in Central wie jeder andere Vorgang: Sie können es prüfen und ändern. Unabhängig vom Assistenten legen Sie für automatisierbare Abläufe fest, ob Central nur Vorschläge macht, mit Einspruchsfrist handelt oder selbständig arbeitet. Eine von Ihnen gesetzte Betragsgrenze hat immer Vorrang.',
    },
    {
        frage: 'Lässt sich Central mit Microsoft 365 verbinden?',
        antwort:
            'Ja. Central ist mit Microsoft 365 verbunden: Offerten und Rechnungen werden direkt aus Central per E-Mail über Microsoft 365 versendet.',
    },
    {
        frage: 'Können wir bestehende Programme weiter nutzen?',
        antwort:
            'Central lässt sich über Schnittstellen mit externen Systemen verbinden. Welche Ihrer Programme sinnvoll angebunden werden und was dafür nötig ist, klären wir im Gespräch.',
    },
    {
        frage: 'Was kostet InfraOne Central?',
        antwort:
            'Den Preis besprechen wir mit Ihnen persönlich, abgestimmt auf Ihr Unternehmen. Fragen Sie eine Demo oder Beratung an, dann erhalten Sie ein konkretes Angebot.',
    },
    {
        frage: 'Wie läuft eine Demo ab?',
        antwort:
            'Sie senden uns eine Anfrage über das Formular oder rufen uns an. Wir melden uns innert einem Arbeitstag und zeigen Ihnen Central an Beispieldaten.',
    },
    {
        frage: 'Was ist der Unterschied zu OneCall AI?',
        antwort:
            'OneCall AI ist der KI-Telefonassistent von InfraOne: Er nimmt Anrufe entgegen und hält Anliegen fest. InfraOne Central ist die Plattform für die Abläufe im Unternehmen, von der Offerte bis zur Buchhaltung. Es sind zwei eigenständige Produkte.',
    },
];

/* ------------------------------------------------------------------ */
/* Demo-Anfrage                                                         */
/* ------------------------------------------------------------------ */

/** bestehender Betreff des Kontaktformulars (VALID_SUBJECTS in ContactSection) für den Rückfall auf /kontakt */
export const KONTAKT_BETREFF_RUECKFALL = 'KI & Software-Entwicklung';
/** Betreff im Netlify-Formular «contact» beim Direktversand */
export const DEMO_BETREFF = 'InfraOne Central';

export const DEMO = {
    ueberzeile: 'Demo und Beratung',
    titel: 'Central in Ihrem Unternehmen? Sehen Sie es sich an.',
    lead: 'Sagen Sie uns kurz, wie Sie heute arbeiten. Wir melden uns persönlich und zeigen Ihnen Central an Beispieldaten.',
    punkte: ['Persönlich, an Beispieldaten', 'Antwort innert einem Arbeitstag', 'Unverbindlich'],
    telefonText: 'Lieber direkt sprechen?',
    telefon: '052 222 18 18',
    telefonHref: 'tel:+41522221818',
    anliegen: ['Demo ansehen', 'Beratung zu meinen Abläufen', 'Allgemeine Frage'],
    felder: {
        name: 'Name',
        firma: 'Firma',
        email: 'E-Mail',
        telefon: 'Telefon',
        anliegen: 'Ihr Anliegen',
        nachricht: 'Wie arbeiten Sie heute?',
        nachrichtHilfe: 'Zum Beispiel: Kunden in Excel, Offerten in Word, Rechnungen in einem separaten Programm.',
        optional: '(optional)',
    },
    knopf: 'Demo anfragen',
    einwilligung: 'Mit dem Senden stimmen Sie der Bearbeitung Ihrer Angaben gemäss Datenschutzerklärung zu.',
    einwilligungLinkwort: 'Datenschutzerklärung',
    einwilligungLink: '/datenschutz#formulare',
    erfolg: 'Danke, Ihre Anfrage ist bei uns. Wir melden uns innert einem Arbeitstag persönlich bei Ihnen.',
    fehler: 'Das Senden hat nicht geklappt. Wir leiten Sie auf das Kontaktformular weiter, Ihre Angaben sind dort vorbereitet.',
    weiterleitungMs: 1800,
} as const;

/** Nachrichtentext für Formular und Rückfall */
export function demoNachricht(anliegen: string, firma: string, nachricht: string): string {
    const teile = [`[InfraOne Central] ${anliegen}`];
    if (firma.trim()) teile.push(`Firma: ${firma.trim()}`);
    if (nachricht.trim()) teile.push('', nachricht.trim());
    return teile.join('\n');
}

/** vorbefülltes /kontakt für den Rückfall (lokal ohne Netlify oder bei Netzfehlern) */
export function demoKontaktHref(anliegen: string, firma: string, nachricht: string): string {
    const params = new URLSearchParams({ subject: KONTAKT_BETREFF_RUECKFALL, message: demoNachricht(anliegen, firma, nachricht) });
    return `/kontakt?${params.toString()}`;
}

export const QUERVERWEISE = [
    { href: '/ki-telefonassistent', titel: 'OneCall AI', text: 'Der KI-Telefonassistent nimmt Anrufe an und hält Anliegen fest.' },
    { href: '/software-entwicklung', titel: 'Software-Entwicklung', text: 'Individuelle Software, Schnittstellen und Integrationen.' },
    { href: '/microsoft-365', titel: 'Microsoft 365', text: 'Einrichtung und Betreuung von Microsoft 365 für KMU.' },
] as const;
