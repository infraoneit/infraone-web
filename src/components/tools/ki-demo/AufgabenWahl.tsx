'use client';

/**
 * «Was soll Ihr Assistent tun?»: Aufgaben als antippbare Karten mit Haken (echte Kontrollkästchen).
 *
 * `karten`: am Desktop direkt sichtbar, zwei Spalten. `zeile`: am Handy eine Zeile «3 Aufgaben ausgewählt», die die Liste
 * aufklappt. Mindestens eine Aufgabe bleibt gewählt: Die letzte lässt sich nicht abwählen (mit Hinweis statt stumm).
 */
import { useId, useState } from 'react';
import { Check, ChevronDown, ListChecks } from 'lucide-react';
import { AUFGABEN, auswahlText, ordneAufgaben, type AufgabeId } from '@/lib/demo/aufgaben';

interface Props {
    gewaehlt: readonly AufgabeId[];
    onWahl: (ids: AufgabeId[]) => void;
    gesperrt: boolean;
    art: 'karten' | 'zeile';
    /** Überschrift der Gruppe für Screenreader */
    titel: string;
}

const MINDESTENS_EINE = 'Eine Aufgabe braucht Ihr Assistent mindestens.';

export function AufgabenWahl({ gewaehlt, onWahl, gesperrt, art, titel }: Props) {
    const id = useId();
    const [offen, setOffen] = useState(false);
    const [hinweis, setHinweis] = useState(false);

    const schalte = (a: AufgabeId, an: boolean) => {
        const neu = an ? [...gewaehlt, a] : gewaehlt.filter((x) => x !== a);
        setHinweis(neu.length === 0);
        if (neu.length) onWahl(ordneAufgaben(neu));
    };

    const liste = (
        <fieldset disabled={gesperrt} className="min-w-0 disabled:opacity-70" data-ki-demo-aufgaben="">
            <legend className="sr-only">{titel}</legend>
            <div className={art === 'karten' ? 'grid grid-cols-2 gap-2' : 'divide-y divide-border'}>
                {AUFGABEN.map((a) => {
                    const an = gewaehlt.includes(a.id);
                    return (
                        <label
                            key={a.id}
                            className={`group relative flex min-w-0 items-start gap-3 text-left has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${gesperrt ? 'cursor-default' : 'cursor-pointer'} ${
                                art === 'karten'
                                    ? `rounded-xl border px-3 py-2.5 transition-colors ${an ? 'border-primary/60 bg-primary/[.07]' : 'border-border bg-card hover:border-primary/60'}`
                                    : 'min-h-[3.25rem] px-3 py-2'
                            }`}
                        >
                            <input type="checkbox" className="sr-only" checked={an} onChange={(e) => schalte(a.id, e.target.checked)} aria-describedby={`${id}-${a.id}`} aria-label={a.titel} />
                            <span
                                aria-hidden="true"
                                className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${an ? 'border-primary bg-primary text-white' : 'border-text-secondary/50 bg-background text-transparent'}`}
                            >
                                <Check className="size-3.5" strokeWidth={3.5} />
                            </span>
                            <span className="min-w-0">
                                <span className="block text-[0.9375rem] font-semibold leading-snug text-text-primary">{a.titel}</span>
                                <span id={`${id}-${a.id}`} className="block text-[0.8125rem] leading-snug text-text-secondary">
                                    {a.beschreibung}
                                </span>
                            </span>
                        </label>
                    );
                })}
                {art === 'karten' && (
                    <p role="status" className="flex items-center px-3 text-[0.8125rem] leading-snug text-text-secondary">
                        {hinweis ? MINDESTENS_EINE : 'Tippen Sie an, was am Telefon wichtig ist.'}
                    </p>
                )}
            </div>
            {art === 'zeile' && hinweis && (
                <p role="status" className="px-3 pb-2 text-[0.8125rem] font-medium text-text-primary">
                    {MINDESTENS_EINE}
                </p>
            )}
        </fieldset>
    );

    if (art === 'karten') return liste;
    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <button
                type="button"
                aria-expanded={offen}
                aria-controls={`${id}-liste`}
                data-ki-demo-aufgaben-zeile=""
                onClick={() => setOffen((o) => !o)}
                className="flex min-h-12 w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            >
                <ListChecks className="size-5 shrink-0 text-primary-hover dark:text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1 font-semibold">{auswahlText(gewaehlt.length)}</span>
                <span className="text-xs font-medium text-text-secondary">{offen ? 'Fertig' : 'Anpassen'}</span>
                <ChevronDown className={`size-4 shrink-0 transition-transform motion-reduce:transition-none ${offen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            <div id={`${id}-liste`} hidden={!offen} className="border-t border-border">
                {liste}
            </div>
        </div>
    );
}
