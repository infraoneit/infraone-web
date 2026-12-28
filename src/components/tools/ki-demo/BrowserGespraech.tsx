'use client';

/**
 * Laufendes Gespräch im Browser: Zustand mit Pegel, Mitlesetext, Stumm und Auflegen.
 * Der Mitlesetext ist für Screenreader lesbar, wird aber nicht laufend angesagt (er spräche in das Gespräch hinein).
 */
import { useEffect, useRef, type RefObject } from 'react';
import { Mic, MicOff, PhoneOff } from 'lucide-react';
import styles from '../KiDemo.module.css';
import { dauerAnzeige } from '@/lib/demo/zustand';
import type { StimmeZeile } from '@/lib/stimme/gespraech-client';
import type { GespraechStand } from './useBrowserGespraech';

interface Props {
    name: string;
    stand: GespraechStand;
    dauerSek: number;
    zeilen: StimmeZeile[];
    stumm: boolean;
    pegelRef: RefObject<HTMLSpanElement | null>;
    onStumm: (an: boolean) => void;
    onAuflegen: () => void;
    titelKlasse: string;
}

export function BrowserGespraech({ name, stand, dauerSek, zeilen, stumm, pegelRef, onStumm, onAuflegen, titelKlasse }: Props) {
    const verlauf = useRef<HTMLDivElement>(null);
    // Mitlaufen, ausser der Besucher liest weiter oben nach
    const amEnde = useRef(true);
    useEffect(() => {
        const el = verlauf.current;
        if (el && amEnde.current) el.scrollTop = el.scrollHeight;
    }, [zeilen]);

    const verbunden = stand !== 'verbindet';
    const text = stand === 'verbindet' ? 'Verbindung wird aufgebaut …' : stumm ? 'Ihr Mikrofon ist stumm' : stand === 'spricht' ? `${name} spricht` : `${name} hört zu`;
    return (
        <div data-ki-demo-gespraech={stand} className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-shrink-0 items-center gap-3.5">
                <span ref={pegelRef} className={styles.pegel} data-stand={stand} aria-hidden="true">
                    {stumm ? <MicOff className="size-5" /> : <Mic className="size-5" />}
                </span>
                <div className="min-w-0 flex-1">
                    <h2 id="ki-demo-anruf-titel" className={titelKlasse}>
                        Gespräch mit {name}
                    </h2>
                    <p className="text-sm text-text-secondary" role="status">
                        {text}
                    </p>
                </div>
                <span className="flex-shrink-0 text-lg font-semibold text-text-primary tabular-nums" aria-label={`Gesprächsdauer ${dauerAnzeige(dauerSek)}`} role="timer">
                    {dauerAnzeige(dauerSek)}
                </span>
            </div>

            <div
                ref={verlauf}
                role="group"
                aria-label="Mitlesetext"
                tabIndex={0}
                data-blatt-scroll=""
                data-ki-demo-mitlesen=""
                onScroll={(e) => {
                    const el = e.currentTarget;
                    amEnde.current = el.scrollHeight - el.clientHeight - el.scrollTop < 24;
                }}
                className="mt-4 h-[15rem] min-h-[8rem] shrink max-lg:h-auto max-lg:flex-1 space-y-2.5 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-3.5 text-[0.9375rem] leading-snug focus-visible:outline-2 focus-visible:outline-primary"
            >
                {zeilen.length === 0 ? (
                    <p className="flex h-full items-center justify-center px-4 text-center text-sm text-text-secondary">
                        {verbunden ? 'Sprechen Sie einfach los, zum Beispiel: «Wann haben Sie offen?»' : 'Gleich begrüsst Sie Ihr Assistent.'}
                    </p>
                ) : (
                    zeilen
                        .filter((z) => z.text.trim())
                        .map((z) => (
                            <p
                                key={z.id}
                                data-rolle={z.rolle}
                                className={`w-fit max-w-[88%] rounded-2xl px-3.5 py-2 text-text-primary [overflow-wrap:anywhere] ${
                                    z.rolle === 'anrufer' ? 'ml-auto rounded-br-md bg-primary/15' : 'rounded-bl-md border border-border bg-card'
                                }`}
                            >
                                <span className="sr-only">{z.rolle === 'anrufer' ? 'Sie: ' : `${name}: `}</span>
                                {z.text}
                            </p>
                        ))
                )}
            </div>

            <div className="mt-4 grid flex-shrink-0 grid-cols-2 gap-3">
                <button
                    type="button"
                    aria-pressed={stumm}
                    disabled={!verbunden}
                    onClick={() => onStumm(!stumm)}
                    className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-border bg-card px-4 text-base font-bold text-text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
                >
                    {stumm ? <MicOff className="size-5" aria-hidden="true" /> : <Mic className="size-5" aria-hidden="true" />}
                    Stumm
                </button>
                <button
                    type="button"
                    id="ki-demo-auflegen"
                    onClick={onAuflegen}
                    className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#b42318] px-4 text-base font-bold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b42318] dark:focus-visible:outline-white"
                >
                    <PhoneOff className="size-5" aria-hidden="true" />
                    Auflegen
                </button>
            </div>
            <p className="mt-2.5 flex-shrink-0 text-center text-xs text-text-secondary">Höchstens drei Minuten. Der Ton wird nicht gespeichert.</p>
        </div>
    );
}
