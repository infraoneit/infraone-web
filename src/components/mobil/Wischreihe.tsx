'use client';

/**
 * Wischreihe: Karten seitlich wischen auf dem Handy, bisheriges Raster ab `md` (S2027-D).
 *
 * - Unter 768 px: eine Reihe mit scroll-snap, Karten rund 84 % breit (die nächste ist angeschnitten sichtbar),
 *   bis an den Bildschirmrand, erste Karte bündig mit dem Inhalt, ohne sichtbaren Rollbalken. Darunter Punkte als
 *   dezente Positionsanzeige. Die Seite selbst scrollt nicht seitlich (html/body: overflow-x clip).
 * - Ab 768 px: die übergebenen Rasterklassen unverändert, keine Punkte, kein zusätzlicher Tab-Halt.
 * - Tastatur (Handy, nach dem Laden): Die Reihe ist fokussierbar (role="region" mit aria-label),
 *   Pfeil links/rechts springt eine Karte weiter, Pos1/Ende an den Anfang/das Ende.
 *
 * Die Karten kommen als Kinder vom Server. Gewählte Gestaltung (von drei Varianten, Begründung im Bericht):
 * angeschnittene Folgekarte plus Punkte. Verworfen: Pfeilknöpfe (zusätzliche Tippziele, auf dem Handy
 * unüblich) und «1 von 3» als Text (lauter als nötig).
 */
import { Children, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './mobil.module.css';
import { bewegungReduziert, useHandy } from './useHandy';

interface WischreiheProps {
    /** Beschriftung der Reihe für Hilfstechnik, z. B. «Kundenstimmen» */
    label: string;
    /** bisherige Klassen des Rasters (gelten ab `md` unverändert) */
    rasterKlasse: string;
    children: ReactNode;
}

export function Wischreihe({ label, rasterKlasse, children }: WischreiheProps) {
    const handy = useHandy();
    const reiheRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState(0);
    const anzahl = Children.count(children);

    useEffect(() => {
        const reihe = reiheRef.current;
        if (!reihe) return;
        let rahmen = 0;
        const messen = () => {
            rahmen = 0;
            const karten = Array.from(reihe.children) as HTMLElement[];
            if (!karten.length) return;
            const start = karten[0].offsetLeft;
            // ganz am Ende: letzte Karte (sie kann nicht ganz nach links rollen)
            if (reihe.scrollLeft >= reihe.scrollWidth - reihe.clientWidth - 2) {
                setPosition(karten.length - 1);
                return;
            }
            let beste = 0;
            let abstand = Infinity;
            karten.forEach((k, i) => {
                const d = Math.abs(k.offsetLeft - start - reihe.scrollLeft);
                if (d < abstand) {
                    abstand = d;
                    beste = i;
                }
            });
            setPosition(beste);
        };
        const planen = () => {
            if (!rahmen) rahmen = requestAnimationFrame(messen);
        };
        reihe.addEventListener('scroll', planen, { passive: true });
        return () => {
            cancelAnimationFrame(rahmen);
            reihe.removeEventListener('scroll', planen);
        };
    }, []);

    const zuKarte = (i: number) => {
        const reihe = reiheRef.current;
        const karten = reihe ? (Array.from(reihe.children) as HTMLElement[]) : [];
        if (!reihe || !karten.length) return;
        const ziel = Math.max(0, Math.min(karten.length - 1, i));
        reihe.scrollTo({ left: karten[ziel].offsetLeft - karten[0].offsetLeft, behavior: bewegungReduziert() ? 'auto' : 'smooth' });
    };

    const taste = (e: KeyboardEvent<HTMLDivElement>) => {
        if (!handy || e.target !== e.currentTarget) return;
        const ziel = e.key === 'ArrowRight' ? position + 1 : e.key === 'ArrowLeft' ? position - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? anzahl - 1 : null;
        if (ziel === null) return;
        e.preventDefault();
        zuKarte(ziel);
    };

    return (
        <div>
            <div
                ref={reiheRef}
                role={handy ? 'region' : undefined}
                aria-label={handy ? label : undefined}
                tabIndex={handy ? 0 : undefined}
                onKeyDown={taste}
                className={`${rasterKlasse} ${styles.reihe}`}
            >
                {children}
            </div>
            {anzahl > 1 && (
                <div className={`${styles.punkte} md:hidden`} aria-hidden="true">
                    {Array.from({ length: anzahl }, (_, i) => (
                        <span key={i} className={styles.punkt} data-aktiv={i === position} />
                    ))}
                </div>
            )}
        </div>
    );
}
