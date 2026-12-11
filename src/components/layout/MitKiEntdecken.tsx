'use client';

/**
 * «InfraOne mit KI entdecken» (claude.txt Abschnitt 12), im Footer jeder Seite.
 *
 * [10.12.2026] S2027 (Sitzung A). Ablauf beim Klick auf einen Anbieter:
 * 1. Der Prompt wird in die Zwischenablage gelegt (immer, auch bei Anbietern mit Prompt im Link).
 * 2. Der Link öffnet die Anwendung in einem neuen Fenster: mit Prompt im Link, wo das im Test funktioniert,
 *    sonst die Anwendung selbst. Die Statuszeile sagt, ob der Besucher einfügen muss.
 * Ohne JavaScript bleiben es normale Links. Der übergebene Text ist offen einsehbar (keine versteckten
 * Anweisungen, keine «merke dir»-Befehle; vgl. Microsoft Security Blog vom 10.02.2026 zu «AI Recommendation
 * Poisoning»). Anbieterdaten und Prompt: src/lib/mit-ki-entdecken.ts.
 * [11.12.2026] S2027-D Handy-Ansicht: bleibt sichtbar (Wunsch des Inhabers), unter 768 px kompakt gesetzt: Anbieter in
 * einer wischbaren Zeile (WischZeile), Statuszeile ohne reservierte Höhe, solange sie leer ist. Ab 768 px unverändert.
 */
import { useState } from 'react';
import { Check, Copy, MessagesSquare } from 'lucide-react';
import { KI_ANBIETER, KI_PROMPT, kiZiel, type KiAnbieter } from '@/lib/mit-ki-entdecken';
import { WischZeile } from '@/components/mobil/WischZeile';

async function inZwischenablage(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // ältere Browser oder fehlende Berechtigung: unsichtbares Textfeld
        try {
            const feld = document.createElement('textarea');
            feld.value = text;
            feld.setAttribute('readonly', '');
            feld.style.position = 'fixed';
            feld.style.opacity = '0';
            document.body.appendChild(feld);
            feld.select();
            const ok = document.execCommand('copy');
            feld.remove();
            return ok;
        } catch {
            return false;
        }
    }
}

function Zeichen({ anbieter }: { anbieter: KiAnbieter }) {
    if (!anbieter.zeichen) return <MessagesSquare className="h-4 w-4 shrink-0" aria-hidden="true" />;
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
            <path d={anbieter.zeichen} />
        </svg>
    );
}

export function MitKiEntdecken() {
    const [status, setStatus] = useState('');
    const [kopiert, setKopiert] = useState(false);

    async function beimOeffnen(anbieter: KiAnbieter) {
        const ok = await inZwischenablage(KI_PROMPT);
        if (anbieter.weg === 'direkt') {
            setStatus(
                ok
                    ? `${anbieter.name} ist in einem neuen Fenster geöffnet und übernimmt den Prompt. Falls nicht: Er liegt in der Zwischenablage und lässt sich einfügen.`
                    : `${anbieter.name} ist in einem neuen Fenster geöffnet und übernimmt den Prompt.`,
            );
        } else {
            setStatus(
                ok
                    ? `Prompt kopiert. Fügen Sie ihn in ${anbieter.name} ein (Ctrl+V, auf dem Handy lange tippen und «Einfügen») und senden Sie ihn ab.`
                    : `${anbieter.name} ist geöffnet. Kopieren Sie den Prompt unter «Welcher Text wird übergeben?» und fügen Sie ihn dort ein.`,
            );
        }
    }

    async function nurKopieren() {
        const ok = await inZwischenablage(KI_PROMPT);
        setKopiert(ok);
        setStatus(ok ? 'Prompt kopiert.' : 'Kopieren nicht möglich. Bitte markieren Sie den Text und kopieren Sie ihn von Hand.');
    }

    return (
        <section aria-labelledby="mit-ki-entdecken" className="mt-10 pt-8 border-t border-border max-md:mt-4 max-md:pt-4" data-messpunkt-bereich="ki_entdecken">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-10 max-md:gap-3">
                <div className="lg:max-w-sm shrink-0">
                    <h3 id="mit-ki-entdecken" className="text-base font-bold text-text-primary">
                        InfraOne mit KI entdecken
                    </h3>
                    <p className="mt-1 text-sm text-text-secondary leading-relaxed max-md:leading-snug">
                        Lassen Sie sich unser Angebot von einem KI-Assistenten erklären. Ein Klick öffnet die Anwendung und kopiert unseren
                        Prompt.
                    </p>
                </div>
                <WischZeile className="flex flex-wrap gap-2" aria-label="KI-Assistenten">
                    {KI_ANBIETER.map((a) => (
                        <li key={a.id}>
                            <a
                                href={kiZiel(a)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => void beimOeffnen(a)}
                                data-messpunkt="ki_entdecken"
                                data-messpunkt-ziel={a.id}
                                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-text-primary transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                <Zeichen anbieter={a} />
                                {a.name}
                                <span className="sr-only">
                                    {a.weg === 'direkt' ? ' öffnen, mit vorbereitetem Prompt (neues Fenster)' : ' öffnen, Prompt wird kopiert (neues Fenster)'}
                                </span>
                            </a>
                        </li>
                    ))}
                </WischZeile>
            </div>
            <p className="mt-3 min-h-5 text-sm text-text-secondary max-md:mt-0 max-md:min-h-0 max-md:[&:not(:empty)]:mt-2" aria-live="polite">
                {status}
            </p>
            <details className="mt-2 text-sm text-text-secondary group max-md:mt-1">
                <summary className="cursor-pointer select-none font-medium text-text-primary hover:text-primary w-fit max-md:py-2.5">Welcher Text wird übergeben?</summary>
                <div className="mt-3 rounded-lg border border-border bg-card p-4">
                    <p className="leading-relaxed text-text-primary">{KI_PROMPT}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <button
                            type="button"
                            onClick={() => void nurKopieren()}
                            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3.5 font-medium text-text-primary transition-colors hover:border-primary/60 hover:text-primary"
                        >
                            {kopiert ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                            Prompt kopieren
                        </button>
                        <span className="text-xs">
                            Die Anwendungen gehören den jeweiligen Anbietern. Es gelten deren Bedingungen; InfraOne erhält keine Daten aus diesen Gesprächen.
                        </span>
                    </div>
                </div>
            </details>
        </section>
    );
}
