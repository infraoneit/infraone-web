import { anweisungenFuer, type AufgabeId } from './aufgaben';
import type { Profil } from './typen';

/** Für jeden Rückruf gleich. Aus einzelnen Wörtern im Scan folgt kein Gesprächsauftrag. */
const GESPRAECHSHINWEISE = [
    'Mit der Frage des Anrufers beginnen und beim aktuellen Anliegen bleiben',
    'Korrekturen des Anrufers sofort aufgreifen und im Gespräch berücksichtigen',
    'Ein «Ja» oder «jo» als Zustimmung zum letzten Angebot verstehen und direkt darauf eingehen',
    'Im laufenden Gespräch bleiben, ohne erneut zu begrüssen oder nach jeder Antwort weitere Hilfe anzubieten',
    'Bei Unklarheit konkret und kurz nachfragen, bei einzelnen fremd klingenden Wörtern in der gewählten Sprache',
    'Nur belegte Angebote nennen. Beispiele, Zutaten oder passende Beilagen sind keine eigenen Produkte',
    'Falls Angaben fehlen, gezielt nachfragen und keine Preise oder Termine erfinden',
] as const;

/**
 * Reihenfolge, in der Hinweise bei vielen gewählten Aufgaben Platz bekommen (Index in GESPRAECHSHINWEISE): zuerst nichts
 * erfinden und nur Belegtes nennen, dann beim Anliegen bleiben. Das Profil fasst höchstens zehn Einträge.
 */
const HINWEIS_VORRANG = [6, 5, 0, 1, 3, 2, 4];
const FAEHIGKEITEN_MAX = 10;
const FAEHIGKEIT_ZEICHEN = 120;

/**
 * Profil für ein Gespräch. Ohne Auswahl stammen die ersten Fähigkeiten vom Scan. Mit Auswahl («Was soll Ihr Assistent
 * tun?») treten die gewählten Aufgaben an ihre Stelle, damit eine abgewählte Aufgabe nicht über den Scan zurückkommt.
 * Wissen und Reihenfolge bleiben unangetastet. Auch ein Aufruf ohne angehängte Hinweise braucht eine eigene
 * Profilkopie für Farben, Logo und Stimme der konkreten Sitzung.
 */
export function gespraechsProfil(profil: Profil, aufgaben?: readonly AufgabeId[]): Profil {
    const anweisungen = Array.isArray(aufgaben) ? anweisungenFuer(aufgaben) : [];
    let hinweise: readonly string[] = GESPRAECHSHINWEISE;
    if (anweisungen.length) {
        const platz = new Set(HINWEIS_VORRANG.slice(0, FAEHIGKEITEN_MAX - anweisungen.length));
        hinweise = GESPRAECHSHINWEISE.filter((_, i) => platz.has(i));
    }
    const faehigkeiten: string[] = [];
    const gesehen = new Set<string>();
    for (const wert of [...(anweisungen.length ? anweisungen : (profil.faehigkeiten ?? [])), ...hinweise]) {
        if (typeof wert !== 'string') continue;
        const text = wert.trim();
        const key = text.toLowerCase();
        if (!text || text.length > FAEHIGKEIT_ZEICHEN || gesehen.has(key)) continue;
        gesehen.add(key);
        faehigkeiten.push(text);
        if (faehigkeiten.length === FAEHIGKEITEN_MAX) break;
    }
    return { ...profil, faehigkeiten };
}
