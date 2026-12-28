/**
 * «Was soll Ihr Assistent tun?» — Aufgaben der OneCall-Demo (reine Logik, Browser und Server).
 *
 * Schlüssel, Titel und Anweisungen sind im Konto gleich; Änderungen immer an beiden Orten.
 * Der Browser schickt nur Schlüssel. Die Anweisung an den Assistenten entsteht
 * auf dem Server (`gespraechsProfil`), so gelangt kein freier Text aus dem Browser in den Gesprächsleitfaden.
 */
export type AufgabeId = 'auskunft' | 'rueckruf' | 'termin' | 'offerte' | 'stoerung' | 'notfall' | 'bestellung';

export interface Aufgabe {
    id: AufgabeId;
    titel: string;
    /** Karte im Telefon bei «English» */
    titelEn: string;
    /** Für den Menschen, in wenigen Wörtern (eine Zeile auf der Karte) */
    beschreibung: string;
    /** Für den Assistenten, höchstens 120 Zeichen (Grenze von DemoProfil.faehigkeiten) */
    anweisung: string;
}

export const AUFGABEN: readonly Aufgabe[] = [
    {
        id: 'auskunft',
        titel: 'Fragen beantworten',
        titelEn: 'Answers questions',
        beschreibung: 'Angebot, Zeiten, Standort',
        anweisung: 'Fragen zu Angebot, Öffnungszeiten und Standort aus den Firmenangaben beantworten',
    },
    {
        id: 'rueckruf',
        titel: 'Rückruf aufnehmen',
        titelEn: 'Takes callback requests',
        beschreibung: 'Anliegen, Name, Wunschzeit',
        anweisung: 'Rückruf: zuerst das Anliegen klären, dann Name und gewünschte Zeit aufnehmen',
    },
    {
        id: 'termin',
        titel: 'Terminwunsch aufnehmen',
        titelEn: 'Takes appointment requests',
        beschreibung: 'Tag und Zeit, Sie bestätigen',
        anweisung: 'Terminwunsch: Anliegen, Tag und ungefähre Zeit aufnehmen, nichts verbindlich zusagen',
    },
    {
        id: 'offerte',
        titel: 'Offertanfrage aufnehmen',
        titelEn: 'Takes quote requests',
        beschreibung: 'Vorhaben, Ort und Zeitrahmen',
        anweisung: 'Offerte: Vorhaben, Ort und Zeitrahmen klären, dann Name aufnehmen, keinen Preis zusagen',
    },
    {
        id: 'stoerung',
        titel: 'Störung melden',
        titelEn: 'Takes fault reports',
        beschreibung: 'Was, seit wann, wie dringend',
        anweisung: 'Störung: fragen, was seit wann nicht geht und wie dringend es ist, dann Rückruf aufnehmen',
    },
    {
        id: 'notfall',
        titel: 'Notfall erkennen',
        titelEn: 'Recognises emergencies',
        beschreibung: 'Merkt, wenn es eilt',
        anweisung: 'Dringendes sofort erkennen, Ort und Lage kurz klären und als dringend kennzeichnen',
    },
    {
        id: 'bestellung',
        titel: 'Bestellung aufnehmen',
        titelEn: 'Takes orders and bookings',
        beschreibung: 'Menge, Tag und Name',
        anweisung: 'Bestellung oder Reservation: Was, Menge oder Personen, Tag und Name aufnehmen',
    },
];

/**
 * Dritte Aufgabe je Branche (Schlüssel aus dem Scan, `bestimmeBranche` bzw. KI-Profil). «Fragen beantworten» und
 * «Rückruf aufnehmen» sind immer vorgewählt; ohne Treffer ist es der Terminwunsch.
 */
const DRITTE_AUFGABE: ReadonlyArray<[RegExp, AufgabeId]> = [
    [/gastro|restaurant|hotel|cafe|pizz|b(?:ae|ä)?ck|metzg|cater|wein|handel|shop|laden|blumen|florist/, 'bestellung'],
    [/elektro|haustechnik|sanit|heiz|l(?:ue|ü)ft|klima|k(?:ae|ä)lte|lift|aufzug|informatik|software|telefonie|zahlung|immobil|verwaltung|bewirtschaft|^it$|^it_|_it$/, 'stoerung'],
    [/handwerk|maler|gips|schrein|zimmer|holzbau|metallbau|^bau|_bau|garten|dach|spengler|reinigung|umzug|transport|druck|werbe|webdesign|agentur|event/, 'offerte'],
];

/** Genau drei Aufgaben als Vorwahl, passend zur Branche aus dem Scan */
export function vorwahlAufgaben(branche: string | null | undefined): AufgabeId[] {
    const b = (branche ?? '').trim().toLowerCase();
    const dritte = DRITTE_AUFGABE.find(([muster]) => muster.test(b))?.[1] ?? 'termin';
    return ordneAufgaben(['auskunft', 'rueckruf', dritte]);
}

/** Bekannte Schlüssel ohne Doppelte in der Reihenfolge des Katalogs */
export function ordneAufgaben(ids: readonly AufgabeId[]): AufgabeId[] {
    return AUFGABEN.filter((a) => ids.includes(a.id)).map((a) => a.id);
}

/**
 * Prüft das Feld `aufgaben` einer Anfrage. Fehlt es (ältere Seite im Browser-Cache), gilt `undefined` = keine Auswahl.
 * Alles andere als eine Liste von einem bis sieben bekannten, verschiedenen Schlüsseln ist ungültig (`null`).
 */
export function pruefeAufgaben(roh: unknown): AufgabeId[] | undefined | null {
    if (roh === undefined) return undefined;
    if (!Array.isArray(roh) || roh.length === 0 || roh.length > AUFGABEN.length) return null;
    const bekannt = roh.filter((x): x is AufgabeId => AUFGABEN.some((a) => a.id === x));
    if (bekannt.length !== roh.length || new Set(bekannt).size !== roh.length) return null;
    return ordneAufgaben(bekannt);
}

/** Anweisungen an den Assistenten zu den gewählten Schlüsseln */
export function anweisungenFuer(ids: readonly AufgabeId[]): string[] {
    return AUFGABEN.filter((a) => ids.includes(a.id)).map((a) => a.anweisung);
}

/** Zeilen auf der Karte im Telefon: die gewählten Aufgaben, ab der fünften als Zahl */
export const KARTE_ZEILEN_MAX = 4;
export function aufgabenZeilen(ids: readonly AufgabeId[], englisch: boolean): string[] {
    const titel = AUFGABEN.filter((a) => ids.includes(a.id)).map((a) => (englisch ? a.titelEn : a.titel));
    if (titel.length <= KARTE_ZEILEN_MAX) return titel;
    const rest = titel.length - (KARTE_ZEILEN_MAX - 1);
    return [...titel.slice(0, KARTE_ZEILEN_MAX - 1), englisch ? `and ${rest} more` : `und ${rest} weitere`];
}

/** «3 Aufgaben ausgewählt» */
export function auswahlText(anzahl: number): string {
    return anzahl === 1 ? '1 Aufgabe ausgewählt' : `${anzahl} Aufgaben ausgewählt`;
}
