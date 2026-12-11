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
 * - Das Element der Karte bleibt, was es war: Standard <div>, `als="article"` oder `als="li"` (dann `als="ul"` an
 *   Aufklappzeilen), wenn die Karte vorher ein Artikel oder ein Listenpunkt war.
 * - `davor`: Inhalt, der in der Karte VOR der Überschrift steht (z. B. eine Schrittnummer), damit die Lesereihenfolge
 *   bleibt wie bisher; der Aufrufer blendet ihn auf dem Handy aus (max-md:hidden).
 * - Einblendung wie am Desktop bisher: Klasse in `karteKlasse` plus `stil` (Verzögerung), oder, wenn die Karte bisher in
 *   einer eigenen Hülle stand (Hülle blendet ein, Karte hebt sich beim Darüberfahren), `huelleKlasse` und `huelleStil`.
 * - Breites Symbol (z. B. Logo): `symbolKlasse` und die Variable --zeilen-symbol an der Karte (Standard 2.25rem).
 *
 * Gewählte Gestaltung (von drei Varianten, Begründung im Bericht): Zeilen mit Symbolkachel und Pfeil.
 * Verworfen: nur Titel ohne Symbol (Zeilen schwer zu unterscheiden) und Wischkarten (versteckt fünf von sechs Fällen).
 */
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './mobil.module.css';
import { useHandy } from './useHandy';

/** Hülle um die Zeilen: bisherige Rasterklassen (ab md), auf dem Handy ein Stapel ohne Abstand */
export function Aufklappzeilen({ rasterKlasse, als = 'div', children }: { rasterKlasse: string; als?: 'div' | 'ul' | 'ol'; children: ReactNode }) {
    const Huelle = als;
    return <Huelle className={`${rasterKlasse} ${styles.zeilen}`}>{children}</Huelle>;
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
    /** Element der Karte, so wie es vorher war (Standard: div); «li», wenn Aufklappzeilen eine Liste ist */
    als?: 'div' | 'article' | 'li';
    /** Inhalt in der Karte vor der Überschrift (Lesereihenfolge wie bisher); auf dem Handy vom Aufrufer auszublenden */
    davor?: ReactNode;
    /** Inline-Stil der Karte, z. B. die Verzögerung der Einblendung */
    stil?: CSSProperties;
    /** Klassen einer Hülle um die Karte (bisheriges StaggerItem); ohne Angabe gibt es keine Hülle */
    huelleKlasse?: string;
    /** Inline-Stil der Hülle, z. B. die Verzögerung der Einblendung */
    huelleStil?: CSSProperties;
    /** zusätzliche Klassen des Symbol-Felds (Handy), z. B. für ein breites Logo */
    symbolKlasse?: string;
    /** Text und Link: auf dem Desktop direkt in der Karte, auf dem Handy zum Aufklappen */
    children: ReactNode;
}

export function Aufklappzeile({
    karteKlasse,
    titelKlasse,
    titelAbstand = 'mt-4',
    symbol,
    titel,
    ebene = 'h3',
    offen: anfangsOffen = false,
    als = 'div',
    davor,
    stil,
    huelleKlasse,
    huelleStil,
    symbolKlasse = '',
    children,
}: AufklappzeileProps) {
    const handy = useHandy();
    const [offen, setOffen] = useState(anfangsOffen);
    const inhaltId = useId();
    const Ebene = ebene;
    const Karte = als;

    const kopf = (
        <>
            <span className={`flex ${styles.zeilenSymbol}${symbolKlasse ? ` ${symbolKlasse}` : ''}`}>{symbol}</span>
            <span className={`block ${titelAbstand} ${styles.zeilenText}`}>{titel}</span>
            <ChevronDown className={`md:hidden ${styles.zeilenPfeil}`} aria-hidden="true" />
        </>
    );

    const karte = (
        <Karte className={`${karteKlasse} ${styles.zeile}`} style={stil} data-offen={offen}>
            {davor}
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
        </Karte>
    );

    if (!huelleKlasse) return karte;
    return (
        <div className={`${huelleKlasse} ${styles.zeilenHuelle}`} style={huelleStil}>
            {karte}
        </div>
    );
}
