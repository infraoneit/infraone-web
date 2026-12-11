'use client';

/**
 * WischZeile: eine Liste kleiner Einträge (Chips, Ablaufschritte, Knöpfe), die auf dem Handy in EINER Zeile steht
 * und seitlich wischbar ist, statt in drei, vier Zeilen umzubrechen. Ab `md` (768 px) bleibt die Liste genau wie
 * vorher: Die übergebenen Klassen gelten unverändert, die Handy-Regeln (mobil.module.css) nur unter 768 px.
 *
 * Die Zeile läuft bis an den Bildschirmrand, der erste Eintrag fluchtet mit dem Inhalt, ohne sichtbaren
 * Rollbalken. Ein Verlauf am Rand zeigt, dass es weitergeht. Einträge mit Tastatur erreichbar: Der Browser rollt
 * den fokussierten Eintrag selbst ins Bild.
 */
import { useRef, type ReactNode } from 'react';
import styles from './mobil.module.css';
import { useWischHinweis } from './wischHinweis';

interface WischZeileProps {
    /** Listenelement, Standard `ul` */
    als?: 'ul' | 'ol';
    /** bisherige Klassen der Liste (gelten ab `md` unverändert, auf dem Handy als Grundlage) */
    className?: string;
    'aria-label'?: string;
    children: ReactNode;
}

export function WischZeile({ als = 'ul', className = '', children, ...aria }: WischZeileProps) {
    const ref = useRef<HTMLUListElement & HTMLOListElement>(null);
    useWischHinweis(ref);
    const Liste = als;
    return (
        <Liste ref={ref} className={`${className} ${styles.wischZeile} ${styles.verlauf}`} {...aria}>
            {children}
        </Liste>
    );
}
