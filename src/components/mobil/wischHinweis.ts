'use client';

/**
 * Verlauf am Rand einer seitlich wischbaren Zeile: zeigt rechts (bzw. links) einen weichen Auslauf, solange es
 * in diese Richtung weitergeht. Setzt nur `data-rechts` / `data-links` am Element (keine React-Zustände, also
 * kein erneutes Rendern beim Wischen); das Aussehen steht in mobil.module.css (.verlauf).
 */
import { useEffect, type RefObject } from 'react';

export function useWischHinweis(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let rahmen = 0;
        const pruefen = () => {
            rahmen = 0;
            const rest = el.scrollWidth - el.clientWidth - el.scrollLeft;
            el.dataset.links = String(el.scrollLeft > 2);
            el.dataset.rechts = String(rest > 2);
        };
        const planen = () => {
            if (!rahmen) rahmen = requestAnimationFrame(pruefen);
        };
        pruefen();
        el.addEventListener('scroll', planen, { passive: true });
        const beobachter = new ResizeObserver(planen);
        beobachter.observe(el);
        return () => {
            cancelAnimationFrame(rahmen);
            el.removeEventListener('scroll', planen);
            beobachter.disconnect();
        };
    }, [ref]);
}
