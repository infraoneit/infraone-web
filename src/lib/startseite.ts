/**
 * Texte der Startseite, die auch maschinenlesbar ausgegeben werden (FAQ-Schema, /ai-information).
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 6): neu. Ersetzt die doppelt gepflegten FAQ in
 * page.tsx und HomepageFAQSection.tsx. Korrigiert gegenüber der alten Fassung:
 * - «Reaktion in der Regel innerhalb von 2 bis 4 Stunden» und «24/7-Notfall-Support» waren
 *   unbelegt und widersprachen /it-support (Notfall bis 23 Uhr, 23 bis 8 Uhr nur mit SLA).
 * - Schreibweise mit Eszett («Groesse») und Gedankenstriche entfernt.
 * Jede Aussage stammt aus bestehenden Seiten (Quelle im Kommentar) oder aus den Datenmodulen.
 * [11.12.2026] Inhaberentscheid: Texte mit InfraOne Central haben eine eigenständige Fassung ohne Central;
 * der Schalter CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts) wählt.
 *
 * Reines TypeScript (Node-Prüfskripte laden die Datei direkt).
 */
import { KI_BASIS } from '@/components/ki-telefonassistent/seiten';
import { abPreis, chf } from '@/lib/ki-telefonassistent-preise';
import { BETREUUNG_GRUNDPAUSCHALE, REMOTE_STUNDENSATZ } from '@/lib/support-kosten';
import { CENTRAL_PFAD, GESCHAEFTSFELDER, WEBDESIGN_PAKETE, type IconName } from '@/lib/angebot';
import { FIRMA, STANDORTE } from '@/lib/firma';
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';

export interface Frage {
    question: string;
    answer: string;
}

const felderText = GESCHAEFTSFELDER.map(
    (f) => `${f.titel} (${f.leistungen.filter((l) => !l.produkt).map((l) => l.titel).join(', ')})`,
).join('; ');

export const STARTSEITE_FAQ: Frage[] = [
    {
        question: 'Welche Leistungen bietet InfraOne an?',
        answer: CENTRAL_SICHTBAR
            ? `InfraOne arbeitet in vier Geschäftsfeldern: ${felderText}. Dazu kommen eigene Produkte: der KI-Telefonassistent OneCall AI, das Business OS InfraOne Central und eine eigene Digital-Signage-Software.`
            : `InfraOne arbeitet in vier Geschäftsfeldern: ${felderText}. Dazu kommen eigene Produkte: der KI-Telefonassistent OneCall AI und eine eigene Digital-Signage-Software.`,
    },
    {
        question: 'Für wen sind die Dienstleistungen geeignet?',
        answer: 'Für kleine und mittlere Unternehmen in der Deutschschweiz, vom Einzelunternehmen bis zum mittelgrossen Betrieb, zum Beispiel Handwerk und Haustechnik, Praxen, Treuhand, Immobilien und Gewerbe. IT-Support vor Ort und per Fernwartung bieten wir auch Privatpersonen an. Schwerpunkt sind Winterthur, Zürich, Schaffhausen, Thurgau, St. Gallen und die übrige Ostschweiz.',
    },
    {
        // Quelle: /it-support (H1, Notfallblock, Zuschläge)
        question: 'Wie schnell können Sie bei IT-Problemen helfen?',
        answer: `Per Fernwartung sind wir oft in Minuten dabei, vor Ort meist am selben Tag. Bei IT-Notfällen erreichen Sie uns bis 23 Uhr unter ${FIRMA.notfall}, auch an Wochenenden und Feiertagen (mit Zuschlag). Zwischen 23 und 8 Uhr sind Einsätze nur mit einem SLA möglich.`,
    },
    {
        question: 'Was kostet ein Erstgespräch, und wo finde ich Preise?',
        answer: `Das Erstgespräch ist kostenlos und unverbindlich. Viele Preise stehen offen auf der Website: IT-Support per Fernwartung CHF ${REMOTE_STUNDENSATZ} pro Stunde, der KI-Telefonassistent OneCall AI ab CHF ${chf(abPreis())} pro Monat inkl. MwSt., Websites ab CHF ${chf(WEBDESIGN_PAKETE[0].preis)}. Für IT-Support und Cloud-Telefonie gibt es einen Online-Kostenrechner.`,
    },
    CENTRAL_SICHTBAR
        ? {
              question: 'Was sind OneCall AI und InfraOne Central?',
              answer: 'Beides sind eigene Produkte von InfraOne. OneCall AI ist ein KI-Telefonassistent: Er nimmt Anrufe entgegen, wenn niemand Zeit hat, versteht Schweizerdeutsch und schickt nach jedem Gespräch eine Notiz per E-Mail. InfraOne Central ist ein Business OS: Kunden, Offerten, Rechnungen, Buchhaltung und Abläufe in einem System, auf Wunsch mit einem KI-Assistenten im Chatfenster.',
          }
        : {
              // Quelle: /ki-telefonassistent (Live-Test ohne Anmeldung), src/lib/angebot.ts (PRODUKTE, OneCall AI)
              question: 'Was ist OneCall AI?',
              answer: 'OneCall AI ist ein eigenes Produkt von InfraOne, ein KI-Telefonassistent: Er nimmt Anrufe entgegen, wenn niemand Zeit hat, versteht Schweizerdeutsch und schickt nach jedem Gespräch eine Notiz per E-Mail. Auf der Website können Sie ihn mit Ihrer eigenen Website live testen, ohne Anmeldung.',
          },
    {
        question: 'Arbeiten Sie auch mit bestehenden IT-Systemen?',
        answer: 'Ja. Wir übernehmen bestehende Umgebungen, ob Microsoft 365, Windows- oder Linux-Server, Cloud-Dienste oder lokale Systeme, und bauen darauf auf, statt alles zu ersetzen.',
    },
    {
        question: 'Wie läuft eine Zusammenarbeit mit InfraOne ab?',
        answer: `Am Anfang steht ein kostenloses Erstgespräch. Danach klären wir die Anforderungen, Sie erhalten eine schriftliche Offerte, und wir setzen um. Für die laufende Betreuung gibt es den IT-Dienstleistungsvertrag ab CHF ${BETREUUNG_GRUNDPAUSCHALE} pro Monat, monatlich kündbar.`,
    },
];

/** Konkrete Anwendungsfälle (claude.txt Abschnitt 6): Alltagsproblem, Lösung, passende Seite. Keine Kundenbehauptungen. */
export interface Anwendungsfall {
    situation: string;
    loesung: string;
    link: { label: string; href: string };
    icon: IconName;
}

export const ANWENDUNGSFAELLE: Anwendungsfall[] = [
    {
        situation: 'Das Telefon klingelt, während alle beschäftigt sind.',
        loesung: 'OneCall AI nimmt ab, beantwortet Standardfragen und schickt Ihnen eine Notiz mit Name, Anliegen und Rückrufnummer.',
        link: { label: 'Erreichbarkeit mit OneCall AI', href: `${KI_BASIS}/anwendungen/erreichbarkeit` },
        icon: 'AudioLines',
    },
    {
        // Quelle: /cloud-telefonie (Portierung unterbruchfrei, mehrere Nummern)
        situation: 'Die alte Telefonanlage muss ersetzt werden.',
        loesung: 'Wir stellen auf Cloud-Telefonie um und übernehmen Ihre bestehenden Nummern. Die Portierung läuft ohne Unterbruch.',
        link: { label: 'Cloud-Telefonie', href: '/cloud-telefonie' },
        icon: 'Phone',
    },
    {
        situation: 'Neue Mitarbeitende brauchen Laptop, E-Mail und Teams.',
        loesung: 'Wir richten Arbeitsplatz, Microsoft 365 und Berechtigungen ein und betreuen alles danach weiter.',
        link: { label: 'Microsoft 365', href: '/microsoft-365' },
        icon: 'Cloud',
    },
    CENTRAL_SICHTBAR
        ? {
              situation: 'Offerten, Rechnungen und Kundendaten liegen in verschiedenen Programmen.',
              loesung: 'InfraOne Central führt sie in einem System zusammen und automatisiert wiederkehrende Abläufe.',
              link: { label: 'InfraOne Central', href: CENTRAL_PFAD },
              icon: 'Boxes',
          }
        : {
              // Quelle: /software-entwicklung#software-nach-mass («Schnittstellen zwischen Systemen, die sich nicht kennen,
              // Automatisierungen für Abläufe, die heute von Hand laufen»)
              situation: 'Offerten, Rechnungen und Kundendaten liegen in verschiedenen Programmen.',
              loesung: 'Wir verbinden die Programme über Schnittstellen und automatisieren Abläufe, die heute von Hand laufen.',
              link: { label: 'Software nach Mass', href: '/software-entwicklung#software-nach-mass' },
              icon: 'Workflow',
          },
    {
        situation: 'Backups laufen, aber niemand hat sie je geprüft.',
        loesung: 'Wir richten einen Grundschutz mit Firewall, Endpoint-Schutz, Updates und geprüften Backups ein.',
        link: { label: 'IT-Sicherheit', href: '/it-sicherheit' },
        icon: 'ShieldCheck',
    },
    {
        situation: 'Die Website ist veraltet und auf dem Handy kaum lesbar.',
        loesung: `Eine neue Website zu festen Paketpreisen ab CHF ${chf(WEBDESIGN_PAKETE[0].preis)}, gebaut mit Next.js und Keystatic CMS.`,
        link: { label: 'Webdesign', href: '/webdesign' },
        icon: 'Palette',
    },
];

/** Gründe für eine Zusammenarbeit: nur Überprüfbares (Preise, Standorte, Verträge, eigene Produkte) */
export interface Grund {
    titel: string;
    text: string;
    icon: IconName;
}

export const GRUENDE: Grund[] = [
    {
        titel: 'Offene Preise',
        text: 'Stundensätze, Paketpreise und Online-Kostenrechner stehen auf der Website, bevor Sie anfragen.',
        icon: 'Tag',
    },
    {
        titel: 'Ein Ansprechpartner',
        text: 'IT, Telefonie, Website, Software und KI aus einer Hand, ohne Abstimmung zwischen mehreren Firmen.',
        icon: 'Handshake',
    },
    {
        titel: 'Eigene Software',
        // Ohne Central: die beiden sichtbaren eigenen Produkte (angebot.ts), «ohne Abo» wie auf /digital-signage
        text: CENTRAL_SICHTBAR
            ? 'Wir entwickeln eigene Produkte wie OneCall AI und InfraOne Central. InfraOne Central setzen wir im eigenen Betrieb ein.'
            : 'Wir entwickeln eigene Produkte: den KI-Telefonassistenten OneCall AI und eine Digital-Signage-Software ohne Abo.',
        icon: 'Code',
    },
    {
        titel: 'Vor Ort in der Region',
        text: `${STANDORTE.length} Standorte: ${STANDORTE.map((s) => s.ort).join(', ').replace(/, ([^,]+)$/, ' und $1')}.`,
        icon: 'Building2',
    },
    {
        titel: 'Monatlich kündbar',
        text: `Der IT-Dienstleistungsvertrag ab CHF ${BETREUUNG_GRUNDPAUSCHALE} pro Monat hat keine Mindestlaufzeit.`,
        icon: 'ListChecks',
    },
    {
        titel: 'Schnell erreichbar',
        text: `${FIRMA.antwortzusage}. Bei IT-Notfällen erreichen Sie uns bis 23 Uhr.`,
        icon: 'Headset',
    },
];
