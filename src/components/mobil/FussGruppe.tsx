'use client';

/**
 * FussGruppe: eine Linkgruppe der Fusszeile als Zeile zum Aufklappen auf dem Handy (S2027-D).
 *
 * - Unter 768 px: Zeile mit Titel und Pfeil (Knopf mit aria-expanded), beim Laden geschlossen. Der Inhalt bleibt
 *   im DOM; geschlossen ist er unsichtbar (visibility), also weder fokussierbar noch vorgelesen.
 * - Ab 768 px: Knopf display: none, alle Hüllen display: contents. Der übergebene Inhalt (bisheriges Markup der
 *   Spalte, samt Spaltentitel) steht damit genau wie vorher im Raster der Fusszeile, offen und bildpunktgleich.
 * - Alle Links bleiben im ausgelieferten HTML (interne Verlinkung, Inhaltsvergleich prüft jedes Linkziel).
 *
 * Gewählte Gestaltung (von drei Varianten, Begründung im Bericht): volle Zeile als Knopf, 44 px, Pfeil rechts.
 * Verworfen: Titel als Link plus separater Pfeilknopf (zwei Ziele in einer Zeile, Fehlgriffe) und Kacheln im
 * Raster 2 x 3 (geöffneter Inhalt erscheint weit weg vom angetippten Titel).
 */
import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './mobil.module.css';

interface FussGruppeProps {
    /** Titel der Zeile auf dem Handy */
    titel: string;
    /** Klassen der Hülle auf dem Handy (Reihenfolge, Trennlinie oben), z. B. «max-md:order-3» */
    className?: string;
    children: ReactNode;
}

export function FussGruppe({ titel, className = '', children }: FussGruppeProps) {
    const [offen, setOffen] = useState(false);
    const inhaltId = useId();
    return (
        <div className={`md:contents ${styles.fussGruppe} ${className}`} data-offen={offen}>
            <button type="button" aria-expanded={offen} aria-controls={inhaltId} onClick={() => setOffen((o) => !o)} className={`md:hidden ${styles.fussKnopf}`}>
                {titel}
                <ChevronDown className={styles.fussPfeil} aria-hidden="true" />
            </button>
            <div id={inhaltId} className={`md:contents ${styles.klappe}`}>
                <div className={`md:contents ${styles.klappeInnen}`}>
                    <div className={`md:contents ${styles.fussInhalt}`}>{children}</div>
                </div>
            </div>
        </div>
    );
}
