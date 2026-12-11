'use client';

/**
 * Aufklappzeilen: kompakte Zeilen auf dem Handy, bisherige Karten ab `md` (S2027-D).
 *
 * - Unter 768 px: schlichte Zeilen mit Trennlinie (keine Rahmenkarten). Zeile = Knopf mit Symbol, Titel und
 *   Pfeil (wie die «Häufigen Fragen»), Antippen klappt Text und Link darunter auf. Die erste Zeile ist offen,
 *   mehrere dürfen offen sein. Muster nach WAI-ARIA: Überschrift enthält den Knopf (aria-expanded, aria-controls).
 * - Ab 768 px: dieselben Elemente als Karte, bildpunktgleich wie vorher (Symbol oben, 1rem Abstand, Titel; die
 *   Hüllen um Text und Link sind display: contents, sie stehen also direkt in der Karte).
 * - Vor dem Laden und ab 768 px ist der Titel ein <span>, nur auf dem Handy nach dem Laden ein <button>:
 *   keine Knopf-Rolle und kein Tab-Halt dort, wo nichts aufklappt.
 * - Kein Layout-Sprung: Der Server liefert die erste Zeile offen, die übrigen zu aus (data-offen, CSS).
 *
 * Gewählte Gestaltung (von drei Varianten, Begründung im Bericht): Zeilen mit Symbolkachel und Pfeil.
 * Verworfen: nur Titel ohne Symbol (Zeilen schwer zu unterscheiden) und Wischkarten (versteckt fünf von sechs Fällen).
 */
import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './mobil.module.css';
import { useHandy } from './useHandy';

/** Hülle um die Zeilen: bisherige Rasterklassen (ab md), auf dem Handy ein Stapel ohne Abstand */
export function Aufklappzeilen({ rasterKlasse, children }: { rasterKlasse: string; children: ReactNode }) {
    return <div className={`${rasterKlasse} ${styles.zeilen}`}>{children}</div>;
}

interface AufklappzeileProps {
    /** Klassen der bisherigen Karte (ab md unverändert) */
    karteKlasse: string;
    /** Klassen der bisherigen Titel-Überschrift OHNE Aussenabstand oben (der Abstand zum Symbol steht in titelAbstand) */
    titelKlasse: string;
    /** Abstand zwischen Symbol und Titel auf dem Desktop, bisher der margin-top der Überschrift */
    titelAbstand?: string;
    symbol: ReactNode;
    titel: ReactNode;
    /** Überschriftenebene des Titels, Standard h3 */
    ebene?: 'h2' | 'h3' | 'h4';
    /** offen beim Laden (die erste Zeile) */
    offen?: boolean;
    /** Text und Link: auf dem Desktop direkt in der Karte, auf dem Handy zum Aufklappen */
    children: ReactNode;
}

export function Aufklappzeile({ karteKlasse, titelKlasse, titelAbstand = 'mt-4', symbol, titel, ebene = 'h3', offen: anfangsOffen = false, children }: AufklappzeileProps) {
    const handy = useHandy();
    const [offen, setOffen] = useState(anfangsOffen);
    const inhaltId = useId();
    const Ebene = ebene;

    const kopf = (
        <>
            <span className={`flex ${styles.zeilenSymbol}`}>{symbol}</span>
            <span className={`block ${titelAbstand} ${styles.zeilenText}`}>{titel}</span>
            <ChevronDown className={`md:hidden ${styles.zeilenPfeil}`} aria-hidden="true" />
        </>
    );

    return (
        <article className={`${karteKlasse} ${styles.zeile}`} data-offen={offen}>
            <Ebene className={`${titelKlasse} ${styles.zeilenTitel}`}>
                {handy ? (
                    <button
                        type="button"
                        aria-expanded={offen}
                        aria-controls={inhaltId}
                        onClick={() => setOffen((o) => !o)}
                        className={`flex flex-col ${styles.zeilenKnopf}`}
                    >
                        {kopf}
                    </button>
                ) : (
                    <span className={`flex flex-col ${styles.zeilenKnopf}`}>{kopf}</span>
                )}
            </Ebene>
            <div id={inhaltId} className={`md:contents ${styles.klappe}`}>
                <div className={`md:contents ${styles.klappeInnen}`}>{children}</div>
            </div>
        </article>
    );
}
