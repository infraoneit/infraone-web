'use client';

/**
 * Abschnittsleiste: das «Untermenü» einer Seite auf dem Handy (S2027-D, Variante 2 «Wegweiser plus Verdichten»).
 *
 * - Echte Sprunglinks (`<a href="#id">`) in `<nav aria-label="Auf dieser Seite">`: funktioniert ohne JavaScript.
 * - Steht im Seitenfluss direkt nach dem Hero und klebt danach unter der Kopfzeile (`position: sticky`).
 *   Nur unter `md` (768 px) sichtbar; ab `md` display: none (auch für Hilfstechnik nicht vorhanden).
 * - Form «Zeile» (Standard): eine Zeile, 48 px hoch, seitlich wischbar, Verlauf am Rand, wenn es weitergeht.
 *   Form «Raster» (zwei Spalten wie bei SDS) nur über die Adresse `?leiste=raster`, zum Vergleich für den Inhaber.
 * - Aktueller Abschnitt über IntersectionObserver: Markiert ist der letzte Abschnitt, dessen Anfang den oberen
 *   Lesebereich erreicht hat (Linie ein Viertel der freien Bildhöhe unter der Leiste, `aria-current="location"`);
 *   der Eintrag rollt in der Leiste ins Bild, ohne die Seite zu bewegen.
 *   Grosse Sprünge (Pos1, «nach oben», Anker) überspringen das 1-px-Band des Beobachters: Darum prüft die Leiste
 *   zusätzlich einmal, wenn das Rollen zur Ruhe kommt. Über dem ersten Abschnitt ist nichts markiert.
 * - Angedockt (`data-klebt`): Kopfzeile und Leiste werden eine Fläche (Schatten nur noch unter der Leiste).
 *
 * Gewählte Gestaltung (von drei Varianten, Begründung im Bericht S2027-D): Textreiter mit grünem Balken auf der
 * Trennlinie. Verworfen: Pillen (höher, unruhiger) und Raster (belegt bis 150 px dauerhaft, bleibt als Vergleich).
 */
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import styles from './mobil.module.css';
import { useWischHinweis } from './wischHinweis';
import { bewegungReduziert } from './useHandy';

export interface AbschnittsEintrag {
    /** id des Sprungziels auf der Seite (ohne #) */
    id: string;
    /** ein bis zwei Wörter */
    label: string;
}

export function Abschnittsleiste({ eintraege }: { eintraege: AbschnittsEintrag[] }) {
    const navRef = useRef<HTMLElement>(null);
    const listeRef = useRef<HTMLUListElement>(null);
    const [aktiv, setAktiv] = useState<string | null>(null);
    const [form, setForm] = useState<'zeile' | 'raster'>('zeile');
    const [klebt, setKlebt] = useState(false);
    /** Nach einem Klick: Markierung festhalten, bis das Rollen vorbei ist (sonst wandert sie durch alle Abschnitte) */
    const sprungBis = useRef(0);

    // Vergleichsform nur über die Adresse; beim Server-Rendern gilt immer die Zeile
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('leiste') !== 'raster') return;
        const rahmen = requestAnimationFrame(() => setForm('raster'));
        return () => cancelAnimationFrame(rahmen);
    }, []);

    useWischHinweis(listeRef);

    // Vergleichsform Raster ist höher als 48 px: Sprungziele rechnen mit ihrer echten Höhe (mobil.module.css)
    useEffect(() => {
        const nav = navRef.current;
        const wurzel = document.documentElement;
        if (!nav || form !== 'raster') return;
        wurzel.style.setProperty('--leiste-hoehe', `${nav.offsetHeight}px`);
        return () => {
            wurzel.style.removeProperty('--leiste-hoehe');
        };
    }, [form]);

    // Aktueller Abschnitt: IntersectionObserver meldet, wenn ein Abschnittsanfang die Linie unter der Leiste kreuzt
    useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const ziele = eintraege.map((e) => document.getElementById(e.id)).filter((z): z is HTMLElement => !!z);
        if (!ziele.length) return;

        const linie = () => {
            // Unterkante der angedockten Leiste plus ein Viertel der freien Bildhöhe (mindestens 16 px): Markiert ist der
            // Abschnitt, der den oberen Lesebereich füllt. Mit der Linie direkt unter der Leiste blieb der vorige
            // Abschnitt markiert, obwohl von ihm nur noch der leere Abstand zu sehen war (am 11.12.2026 beobachtet).
            const oben = parseFloat(getComputedStyle(nav).top) || 0;
            const unterkante = oben + nav.offsetHeight;
            return unterkante + Math.max(16, (window.innerHeight - unterkante) * 0.25);
        };
        const bestimmen = () => {
            if (performance.now() < sprungBis.current) return;
            const y = linie();
            let gefunden: string | null = null;
            for (const z of ziele) if (z.getBoundingClientRect().top <= y) gefunden = z.id;
            // ganz unten angekommen: letzter Eintrag, auch wenn sein Anfang die Linie nie erreicht
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) gefunden = ziele[ziele.length - 1].id;
            setAktiv(gefunden);
        };

        let beobachter: IntersectionObserver | null = null;
        const aufbauen = () => {
            beobachter?.disconnect();
            const y = Math.round(linie());
            // 1 px hohes Band auf der Linie: jede Kante, die es kreuzt, löst eine Meldung aus
            beobachter = new IntersectionObserver(bestimmen, {
                rootMargin: `-${y}px 0px -${Math.max(0, window.innerHeight - y - 1)}px 0px`,
                threshold: [0, 1],
            });
            ziele.forEach((z) => beobachter!.observe(z));
        };
        aufbauen();
        const rahmen = requestAnimationFrame(bestimmen);
        // Nachprüfung, wenn das Rollen ruht (deckt Sprünge über das Band hinweg ab)
        let ruhe = 0;
        const beimRollen = () => {
            window.clearTimeout(ruhe);
            ruhe = window.setTimeout(bestimmen, 120);
        };
        window.addEventListener('resize', aufbauen);
        window.addEventListener('scroll', beimRollen, { passive: true });
        return () => {
            cancelAnimationFrame(rahmen);
            window.clearTimeout(ruhe);
            beobachter?.disconnect();
            window.removeEventListener('resize', aufbauen);
            window.removeEventListener('scroll', beimRollen);
        };
    }, [eintraege, form]);

    // Angedockt? Die Leiste steht dann genau auf ihrem sticky-top.
    useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        let rahmen = 0;
        const pruefen = () => {
            rahmen = 0;
            const oben = parseFloat(getComputedStyle(nav).top) || 0;
            const sichtbar = nav.offsetParent !== null;
            setKlebt(sichtbar && Math.abs(nav.getBoundingClientRect().top - oben) < 1);
        };
        const planen = () => {
            if (!rahmen) rahmen = requestAnimationFrame(pruefen);
        };
        planen();
        window.addEventListener('scroll', planen, { passive: true });
        window.addEventListener('resize', planen);
        return () => {
            cancelAnimationFrame(rahmen);
            window.removeEventListener('scroll', planen);
            window.removeEventListener('resize', planen);
        };
    }, []);

    // Kopfzeile ohne eigenen Schatten, solange die Leiste angedockt ist (Regel in globals.css)
    useEffect(() => {
        const wurzel = document.documentElement;
        if (klebt) wurzel.setAttribute('data-leiste-klebt', '');
        else wurzel.removeAttribute('data-leiste-klebt');
        return () => wurzel.removeAttribute('data-leiste-klebt');
    }, [klebt]);

    // Markierten Eintrag in der Leiste ins Bild rollen (nur die Leiste, nie die Seite)
    useEffect(() => {
        const liste = listeRef.current;
        if (!liste || form !== 'zeile' || liste.scrollWidth <= liste.clientWidth) return;
        const link = aktiv ? liste.querySelector<HTMLElement>(`a[href="#${CSS.escape(aktiv)}"]`) : null;
        // ohne Markierung (über dem ersten Abschnitt) zurück an den Anfang
        const ziel = link ? link.offsetLeft - (liste.clientWidth - link.offsetWidth) / 2 : 0;
        liste.scrollTo({ left: Math.max(0, ziel), behavior: bewegungReduziert() ? 'auto' : 'smooth' });
    }, [aktiv, form]);

    const beimKlick = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
        // Sprung selbst übernimmt der Browser (Anker, auch ohne JavaScript); hier nur die Markierung
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        setAktiv(id);
        sprungBis.current = performance.now() + (bewegungReduziert() ? 150 : 900);
    };

    return (
        <nav
            ref={navRef}
            aria-label="Auf dieser Seite"
            className={`${styles.leiste} md:hidden`}
            data-form={form}
            data-klebt={klebt}
        >
            <ul ref={listeRef} className={`${styles.leisteListe} ${form === 'zeile' ? styles.verlauf : ''}`}>
                {eintraege.map((e) => (
                    <li key={e.id}>
                        <a
                            href={`#${e.id}`}
                            onClick={beimKlick(e.id)}
                            aria-current={aktiv === e.id ? 'location' : undefined}
                            className={styles.leisteLink}
                        >
                            {e.label}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
