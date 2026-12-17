/** Vorschau der kurzen Telefonbegrüssung, je Stimme wie im Demo-Orchestrator. */
import type { Sprache, Stimme } from './typen';

/** Vorlagen für die männliche Stimme (`{name}`/`{firma}` werden ersetzt, nicht formatiert). */
export const BEGRUESSUNGEN: Record<Sprache, string> = {
    dialekt_auto:
        'Grüezi, do isch {name}, de digitali Assistänt vo {firma}. Was wänd Sie wüsse?',
    hochdeutsch:
        'Hallo, hier ist {name}, der digitale Assistent von {firma}. Was möchten Sie wissen?',
    englisch:
        "Hello, this is {name}, the digital assistant of {firma}. What would you like to know?",
};

/** Weibliche Formen laut AUFTRAG-094 («digital assistant» bleibt). */
export const BEGRUESSUNGEN_WEIBLICH: Record<Sprache, string> = {
    dialekt_auto:
        'Grüezi, do isch {name}, d digitali Assistäntin vo {firma}. Was wänd Sie wüsse?',
    hochdeutsch:
        'Hallo, hier ist {name}, die digitale Assistentin von {firma}. Was möchten Sie wissen?',
    englisch: BEGRUESSUNGEN.englisch,
};

export function begruessungFuer(sprache: Sprache, name: string, firma: string, stimme: Stimme, nachStimme = true): string {
    const vorlage = nachStimme && stimme === 'weiblich' ? BEGRUESSUNGEN_WEIBLICH[sprache] : BEGRUESSUNGEN[sprache];
    return vorlage.replace('{name}', name).replace('{firma}', firma);
}

/**
 * Rolle auf der Karte: «KI-Telefonassistentin von FIRMA» / «KI-Telefonassistent von FIRMA»;
 * AUFTRAG-098: bei «English» «AI phone assistant of FIRMA» (für beide Stimmen).
 */
export function rolleFuer(stimme: Stimme, sprache: Sprache = 'hochdeutsch'): string {
    if (sprache === 'englisch') return 'AI phone assistant';
    return stimme === 'weiblich' ? 'KI-Telefonassistentin' : 'KI-Telefonassistent';
}

/** Standard-Fähigkeiten (Regel-Profil bzw. Auffüllung des KI-Profils, AUFTRAG-092). */
export const STANDARD_FAEHIGKEITEN = [
    'Rund um die Uhr erreichbar',
    'Beantwortet Fragen aus Ihrer Website',
    'Nimmt Anliegen und Rückrufwünsche auf',
];

/** AUFTRAG-098: feste englische Fassung, gleiche Reihenfolge (Karte bei «English»). */
export const STANDARD_FAEHIGKEITEN_EN = [
    'Available around the clock',
    'Answers questions from your website',
    'Takes requests and callback wishes',
];

/**
 * AUFTRAG-102: zusätzlicher Punkt unter «Kann» — nur wenn auf der Website Personen
 * gefunden wurden (Profil-Feld `personen`). Steht nur auf der Karte, nicht in
 * `faehigkeiten` (die Schnittstelle zur Anlage erwartet genau drei).
 */
export const KANN_ANSPRECHPERSONEN = 'Kennt Ansprechpersonen';
export const KANN_ANSPRECHPERSONEN_EN = 'Knows the contact persons';

/** «Kann»-Zeilen der Karte: drei Fähigkeiten, dazu «Kennt Ansprechpersonen», wenn Personen bekannt sind. */
export function kannZeilen(faehigkeiten: string[] | null, personen: number, englisch: boolean): string[] | null {
    if (!faehigkeiten) return null;
    const drei = faehigkeiten.slice(0, 3);
    return personen > 0 ? [...drei, englisch ? KANN_ANSPRECHPERSONEN_EN : KANN_ANSPRECHPERSONEN] : drei;
}

/** Englische Fassung, wenn alle Fähigkeiten Standard sind (ohne Server-Aufruf), sonst null. */
export function standardAufEnglisch(de: string[]): string[] | null {
    const en = de.slice(0, 3).map((d) => STANDARD_FAEHIGKEITEN_EN[STANDARD_FAEHIGKEITEN.indexOf(d)]);
    return en.length === 3 && en.every(Boolean) ? en : null;
}

/** Ganze Rollenzeile der Karte, z. B. «AI phone assistant of Muster AG». */
export function rollenZeile(stimme: Stimme, sprache: Sprache, firma: string): string {
    return `${rolleFuer(stimme, sprache)} ${sprache === 'englisch' ? 'of' : 'von'} ${firma}`;
}
