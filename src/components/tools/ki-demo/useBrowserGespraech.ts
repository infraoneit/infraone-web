'use client';

/**
 * Gespräch im Browser für die Demo: Mikrofon anfragen, Schein einlösen, Mitlesetext sammeln, auflegen.
 *
 * Das Mikrofon wird VOR dem Schein angefragt. Lehnt der Besucher ab, ist kein Testplatz verbraucht. Der erste
 * Mikrofonstrom bleibt offen, bis der Baustein seinen eigenen hat; so bleibt die Tonausgabe auch in Safari erlaubt.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { STIMME_URL } from '@/lib/onecall-stimme';
import type { StimmeEnde, StimmeGespraech, StimmeZeile } from '@/lib/stimme/gespraech-client';

export type GespraechStand = 'verbindet' | 'hoert' | 'spricht';

/** Klartext je Fehlergrund des Sprachdienstes; jeder Text nennt den nächsten Schritt */
export const STIMME_FEHLER: Record<string, string> = {
    mikrofon: 'Ihr Browser gibt das Mikrofon nicht frei. Erlauben Sie es in der Adresszeile und versuchen Sie es nochmals, oder wählen Sie «Anruf erhalten».',
    browser: 'Dieser Browser unterstützt das Gespräch nicht. Bitte wählen Sie «Anruf erhalten».',
    schein: 'Das Gespräch konnte nicht starten. Bitte versuchen Sie es nochmals.',
    abgelaufen: 'Der Start hat zu lange gedauert. Bitte versuchen Sie es nochmals.',
    belegt: 'Im Moment sind alle Leitungen besetzt. Bitte versuchen Sie es in ein paar Minuten nochmals oder wählen Sie «Anruf erhalten».',
    limit: 'Für heute sind die Testgespräche aufgebraucht. Gerne zeigen wir Ihnen den Assistenten persönlich: 052 222 18 18.',
    technisch: 'Die Verbindung hat nicht geklappt. Bitte versuchen Sie es nochmals oder wählen Sie «Anruf erhalten».',
};

/** Aufnahme und Wiedergabe; Worklet und Baustein (lib/stimme/gespraech-client.ts) sind im Konto dieselben */
const WORKLET_URL = '/stimme/stimme-worklet.js';

interface Rueckrufe {
    verbunden: () => void;
    /** `folgt`: aufgelegt, die Zusammenfassung ist noch unterwegs */
    beendet: (e: { dauer_s: number | null; zusammenfassung: string | null; folgt: boolean }) => void;
    gescheitert: (text: string) => void;
}

export function useBrowserGespraech(rueckrufe: Rueckrufe) {
    const [stand, setStand] = useState<GespraechStand>('verbindet');
    const [zeilen, setZeilen] = useState<StimmeZeile[]>([]);
    const [stumm, setStumm] = useState(false);
    /** Element, das den Pegel als CSS-Variable --pegel trägt (ohne React-Durchlauf je Takt) */
    const pegelRef = useRef<HTMLSpanElement>(null);
    const rufe = useRef(rueckrufe);
    const probe = useRef<MediaStream | null>(null);
    const gespraech = useRef<StimmeGespraech | null>(null);
    const verbunden = useRef(false);
    // Ein Lauf je Gespräch: Meldungen eines abgebrochenen Gesprächs zählen nicht mehr
    const lauf = useRef(0);

    useEffect(() => {
        rufe.current = rueckrufe;
    });

    const probeAus = useCallback(() => {
        probe.current?.getTracks().forEach((t) => t.stop());
        probe.current = null;
    }, []);

    const abbrechen = useCallback(() => {
        lauf.current++;
        gespraech.current?.beenden();
        gespraech.current = null;
        probeAus();
    }, [probeAus]);

    // Seite verlassen: Mikrofon und Verbindung sofort schliessen
    useEffect(() => abbrechen, [abbrechen]);

    /** Fragt das Mikrofon an (aus dem Klick heraus); null = bereit, sonst der Fehlertext */
    const mikrofon = useCallback(async (): Promise<string | null> => {
        // Baustein gleichzeitig laden, damit nach der Freigabe nichts mehr wartet
        void import('@/lib/stimme/gespraech-client').catch(() => undefined);
        if (!navigator.mediaDevices?.getUserMedia) return STIMME_FEHLER.browser;
        try {
            probeAus();
            probe.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            return null;
        } catch {
            return STIMME_FEHLER.mikrofon;
        }
    }, [probeAus]);

    const starte = useCallback(
        async (schein: { daten: string; sig: string }) => {
            const dieser = ++lauf.current;
            const gilt = () => lauf.current === dieser;
            let fertig = false;
            verbunden.current = false;
            setZeilen([]);
            setStumm(false);
            setStand('verbindet');
            try {
                const { starteStimme } = await import('@/lib/stimme/gespraech-client');
                if (!gilt()) return;
                const g = await starteStimme({
                    url: STIMME_URL,
                    workletUrl: WORKLET_URL,
                    schein,
                    aufZustand: (z, grund) => {
                        if (!gilt()) return;
                        if (z === 'fehler') {
                            fertig = true;
                            gespraech.current = null;
                            rufe.current.gescheitert(STIMME_FEHLER[grund ?? 'technisch'] ?? STIMME_FEHLER.technisch);
                        } else if (z === 'hoert' || z === 'spricht') {
                            verbunden.current = true;
                            setStand(z);
                            rufe.current.verbunden();
                        } else if (z === 'beendet') {
                            // Aufgelegt oder verabschiedet: Das Mikrofon ist zu, die Zusammenfassung folgt mit aufEnde
                            rufe.current.beendet({ dauer_s: null, zusammenfassung: null, folgt: true });
                        }
                    },
                    aufZeile: (n) => {
                        if (!gilt()) return;
                        setZeilen((alt) => {
                            const i = alt.findIndex((x) => x.id === n.id);
                            return i < 0 ? [...alt, n].sort((a, b) => a.id - b.id) : alt.map((x, j) => (j === i ? n : x));
                        });
                    },
                    aufPegel: ({ ein, aus }) => pegelRef.current?.style.setProperty('--pegel', Math.max(ein, aus).toFixed(2)),
                    aufEnde: (e: StimmeEnde) => {
                        if (!gilt()) return;
                        fertig = true;
                        gespraech.current = null;
                        rufe.current.beendet({ dauer_s: e.dauer_s, zusammenfassung: e.zusammenfassung, folgt: false });
                    },
                });
                if (gilt() && !fertig) gespraech.current = g;
                else if (!gilt()) g.beenden();
            } catch {
                if (gilt() && !fertig) rufe.current.gescheitert(STIMME_FEHLER.technisch);
            } finally {
                probeAus();
            }
        },
        [probeAus],
    );

    const auflegen = useCallback(() => {
        if (gespraech.current && verbunden.current) {
            gespraech.current.beenden();
            return;
        }
        // noch im Aufbau: ohne Gespräch zurück ins Formular
        abbrechen();
        rufe.current.gescheitert('');
    }, [abbrechen]);

    const stummSchalten = useCallback((an: boolean) => {
        gespraech.current?.stumm(an);
        setStumm(an);
    }, []);

    return { stand, zeilen, stumm, pegelRef, mikrofon, probeAus, starte, auflegen, stummSchalten, abbrechen };
}
