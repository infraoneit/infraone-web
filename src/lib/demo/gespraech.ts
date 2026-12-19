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
];

/**
 * Die ersten drei Fähigkeiten stammen vom Scan. Wissen und Reihenfolge bleiben
 * unangetastet. Auch ein Aufruf ohne angehängte Hinweise braucht eine eigene
 * Profilkopie für Farben, Logo und Stimme der konkreten Sitzung.
 */
export function gespraechsProfil(profil: Profil): Profil {
    const faehigkeiten: string[] = [];
    const gesehen = new Set<string>();
    for (const wert of [...(profil.faehigkeiten ?? []), ...GESPRAECHSHINWEISE]) {
        if (typeof wert !== 'string') continue;
        const text = wert.trim();
        const key = text.toLowerCase();
        if (!text || text.length > 120 || gesehen.has(key)) continue;
        gesehen.add(key);
        faehigkeiten.push(text);
        if (faehigkeiten.length === 10) break;
    }
    return { ...profil, faehigkeiten };
}
