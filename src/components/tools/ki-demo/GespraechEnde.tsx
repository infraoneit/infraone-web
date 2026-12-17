'use client';

import { useEffect, useRef } from 'react';
import { ArrowUpRight, Check, RefreshCw, PhoneCall } from 'lucide-react';
import { ANFRAGE_FIRMA_SCHLUESSEL, ANFRAGE_ID } from '@/lib/ki-anfrage';
import css from './GespraechEnde.module.css';

interface Abschluss {
    firma: string;
    assistent: string;
    dauer: number | null;
    nochmal: () => void;
    neu: () => void;
}

export function GespraechEnde({ firma, assistent, dauer, nochmal, neu }: Abschluss) {
    const tafel = useRef<HTMLElement>(null);
    useEffect(() => {
        tafel.current?.focus({ preventScroll: true });
        tafel.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }, []);
    const s = typeof dauer === 'number' && Number.isFinite(dauer) && dauer > 0 ? Math.floor(dauer) : 0;
    const zeit = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    return (
        <section ref={tafel} tabIndex={-1} aria-labelledby="demo-fertig" className={css.ende}>
            <div className={css.kopf}>
                <span className={css.status}><Check size={20} aria-hidden />Gespräch beendet</span>
                {s > 0 && <time dateTime={'PT' + s + 'S'}>{zeit} Min.</time>}
            </div>
            <div className={css.inhalt}>
                <div className={css.gruss}>
                    <p>{firma}</p>
                    <h1 id="demo-fertig">Was soll {assistent} noch wissen?</h1>
                    <p>Ein kurzer Website-Scan zeigt erste Möglichkeiten. Für Ihren Betrieb passen wir Wissen und Gesprächsführung gezielt an.</p>
                </div>
                <div className={css.details}>
                    <h2>Hat eine Antwort gefehlt?</h2>
                    <p>Fehlende oder ungenaue Antworten können Sie im Kundenportal nachpflegen. Auf Wunsch übernehmen wir das für Sie.</p>
                    <p className={css.beispiel}>Zum Beispiel können Sie festlegen, wann {assistent} nachfragt und welche Anliegen direkt an Ihr Team gehen.</p>
                    <a className={css.cta} href={'#' + ANFRAGE_ID} data-anfrage-knopf="" onClick={() => {
                        try { window.sessionStorage.setItem(ANFRAGE_FIRMA_SCHLUESSEL, firma.slice(0, 200)); } catch { /* Formular auch ohne Vorbelegung nutzbar. */ }
                    }}>Persönliche Einrichtung anfragen <ArrowUpRight size={18} aria-hidden /></a>
                    <a className={css.preis} href="/ki-telefonassistent/preise">Pakete und Kosten ansehen</a>
                </div>
            </div>
            <div className={css.fuss}>
                <button type="button" onClick={nochmal}><PhoneCall size={17} aria-hidden />Nochmals testen</button>
                <button type="button" onClick={neu}><RefreshCw size={16} aria-hidden />Andere Website</button>
            </div>
        </section>
    );
}
