'use client';

/**
 * MobilReiter: Reiter auf dem Handy, bisheriges Raster ab `md` (S2027-D).
 *
 * - Unter 768 px: Reiterknöpfe als Raster (zwei Spalten, bei drei Einträgen drei), darunter genau EIN sichtbarer
 *   Inhalt. Die übrigen Inhalte bleiben im DOM (Suchmaschinen, Inhaltsvergleich) und sind nur per CSS ausgeblendet.
 * - Ab 768 px: Reiterknöpfe display: none (für Auge und Hilfstechnik nicht vorhanden), jede Inhaltshülle ist
 *   display: contents, die Inhalte stehen also wie bisher direkt im Raster (`rasterKlasse`), bildpunktgleich.
 * - ARIA-Rollen (tablist, tab, tabpanel) nur, solange die Reiter aktiv sind (Handy, nach dem Laden).
 *   Tastatur: Pfeil links/rechts (und auf/ab zeilenweise), Pos1, Ende; Auswahl folgt dem Fokus.
 * - Zeigt die Adresse (#…) auf einen Inhalt oder ein Element darin, öffnet sich dieser Reiter. Ist das Ziel der
 *   Inhalt selbst, rollt die Seite zu den Reitern (der gewählte Reiter bleibt im Bild), sonst zum Element.
 * - Kein Layout-Sprung: Der Server liefert schon den ersten Reiter offen aus, die Sichtbarkeit regelt CSS.
 * - Ohne JavaScript (scripting: none) entfallen die Reiterknöpfe, alle Inhalte stehen untereinander wie früher;
 *   Titel, die auf dem Handy nur für Hilfstechnik da sind (max-md:sr-only, weil der Reiter sie nennt), werden dann sichtbar.
 *
 * Die Inhalte kommen als Kinder vom Server (Server-Markup), in derselben Reihenfolge wie `eintraege`.
 *
 * Gewählte Gestaltung (von drei Varianten, Begründung im Bericht S2027-D): Reiter als Kacheln mit Symbol im
 * Raster 2 x 2 wie bei SDS, gewählter Reiter grün umrandet. Verworfen: Segmentleiste (lange Namen passen nicht in
 * eine Zeile) und Unterstrich-Reiter in einer Wischzeile (versteckt die Hälfte der Felder).
 */
import { Children, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import styles from './mobil.module.css';
import { HANDY_ABFRAGE, useHandy } from './useHandy';

export interface ReiterEintrag {
    /** eindeutig innerhalb des Bausteins (wird Teil der Element-ids) */
    id: string;
    label: string;
    /** Symbol (z. B. <AngebotIcon …/>), wird dekorativ gezeigt */
    symbol?: ReactNode;
    /** kleine zweite Zeile, z. B. Gattungsbegriff oder Preis */
    zusatz?: ReactNode;
    /** kleines Badge, z. B. «Neu» */
    badge?: string;
}

interface MobilReiterProps {
    /** Präfix für die Element-ids, z. B. «felder» */
    name: string;
    /** Beschriftung der Reiterliste für Hilfstechnik */
    label: string;
    eintraege: ReiterEintrag[];
    /** bisherige Klassen des Rasters (gelten ab `md` unverändert) */
    rasterKlasse: string;
    /** Abstand der Reiter zum Inhalt usw. (nur Handy, die Reiter sind ab md nicht vorhanden) */
    reiterKlasse?: string;
    children: ReactNode;
}

export function MobilReiter({ name, label, eintraege, rasterKlasse, reiterKlasse = '', children }: MobilReiterProps) {
    const handy = useHandy();
    const [aktiv, setAktiv] = useState(0);
    const rasterRef = useRef<HTMLDivElement>(null);
    const listeRef = useRef<HTMLDivElement>(null);
    const knopfRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const inhalte = Children.toArray(children);
    const spalten = eintraege.length === 3 ? 3 : 2;

    const reiterId = (i: number) => `${name}-reiter-${eintraege[i]?.id ?? i}`;
    const inhaltId = (i: number) => `${name}-inhalt-${eintraege[i]?.id ?? i}`;

    // Sprungadresse (#…) zeigt in einen verborgenen Inhalt: diesen Reiter öffnen und hinrollen
    useEffect(() => {
        const pruefen = () => {
            // ab md stehen alle Inhalte offen im Raster: Der Browser springt wie bisher selbst
            if (!window.matchMedia(HANDY_ABFRAGE).matches) return;
            const id = decodeURIComponent(window.location.hash.slice(1));
            const raster = rasterRef.current;
            if (!id || !raster) return;
            const ziel = document.getElementById(id);
            if (!ziel || !raster.contains(ziel)) return;
            const huellen = Array.from(raster.querySelectorAll<HTMLElement>(':scope > [data-reiter-inhalt]'));
            const index = huellen.findIndex((h) => h.contains(ziel));
            if (index < 0) return;
            setAktiv(index);
            const huelle = huellen[index];
            // nach dem Umschalten (zwei Bilder später ist der Inhalt sichtbar) hinrollen: Beginnt das Ziel mit dem
            // Inhalt, zu den Reitern (sonst stünde der gewählte Reiter über dem Bildschirmrand), sonst zum Ziel
            requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                    const amAnfang = Math.abs(ziel.getBoundingClientRect().top - huelle.getBoundingClientRect().top) < 2;
                    (amAnfang && listeRef.current ? listeRef.current : ziel).scrollIntoView({ block: 'start' });
                }),
            );
        };
        const rahmen = requestAnimationFrame(pruefen);
        window.addEventListener('hashchange', pruefen);
        return () => {
            cancelAnimationFrame(rahmen);
            window.removeEventListener('hashchange', pruefen);
        };
    }, []);

    const waehlen = (i: number, fokus: boolean) => {
        const n = eintraege.length;
        const neu = ((i % n) + n) % n;
        setAktiv(neu);
        if (fokus) knopfRefs.current[neu]?.focus();
    };

    const taste = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
        const n = eintraege.length;
        let ziel: number | null = null;
        if (e.key === 'ArrowRight') ziel = i + 1;
        else if (e.key === 'ArrowLeft') ziel = i - 1;
        else if (e.key === 'ArrowDown' && n > spalten) ziel = i + spalten;
        else if (e.key === 'ArrowUp' && n > spalten) ziel = i - spalten;
        else if (e.key === 'Home') ziel = 0;
        else if (e.key === 'End') ziel = n - 1;
        if (ziel === null) return;
        e.preventDefault();
        waehlen(ziel, true);
    };

    return (
        <div>
            <div
                ref={listeRef}
                role={handy ? 'tablist' : undefined}
                aria-label={handy ? label : undefined}
                className={`${styles.reiterListe} ${reiterKlasse} md:hidden`}
                data-spalten={spalten}
                style={{ '--reiter-spalten': spalten } as CSSProperties}
            >
                {eintraege.map((e, i) => (
                    <button
                        key={e.id}
                        ref={(el) => {
                            knopfRefs.current[i] = el;
                        }}
                        type="button"
                        id={reiterId(i)}
                        role={handy ? 'tab' : undefined}
                        aria-selected={handy ? i === aktiv : undefined}
                        aria-controls={handy ? inhaltId(i) : undefined}
                        tabIndex={handy && i !== aktiv ? -1 : undefined}
                        data-gewaehlt={i === aktiv}
                        onClick={() => waehlen(i, false)}
                        onKeyDown={taste(i)}
                        className={styles.reiter}
                    >
                        {e.symbol && (
                            <span className={styles.reiterSymbol} aria-hidden="true">
                                {e.symbol}
                            </span>
                        )}
                        <span className={styles.reiterText}>
                            <span>
                                {e.label}
                                {e.badge && <span className={styles.reiterBadge}>{e.badge}</span>}
                            </span>
                            {e.zusatz && <span className={styles.reiterZusatz}>{e.zusatz}</span>}
                        </span>
                    </button>
                ))}
            </div>
            <div ref={rasterRef} className={rasterKlasse}>
                {inhalte.map((inhalt, i) => (
                    <div
                        key={eintraege[i]?.id ?? i}
                        id={inhaltId(i)}
                        data-reiter-inhalt=""
                        role={handy ? 'tabpanel' : undefined}
                        aria-labelledby={handy ? reiterId(i) : undefined}
                        className={`md:contents ${styles.reiterInhalt} ${i === aktiv ? '' : 'max-md:hidden'}`}
                    >
                        {inhalt}
                    </div>
                ))}
            </div>
        </div>
    );
}
