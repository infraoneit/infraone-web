'use client';

/**
 * Legt die Herkunft der Sitzung ab und meldet Klicks auf Messpunkte (siehe src/lib/messung.ts).
 * Rendert nichts, lädt nichts nach, sendet nichts an Dritte.
 *
 * [11.12.2026] S2027 (Sitzung A): neu, eingebunden im Layout (website).
 */
import { useEffect } from 'react';
import { herkunftMerken, messen, messpunktVon } from '@/lib/messung';

export function MessungsBeobachter() {
    useEffect(() => {
        herkunftMerken();
        const beiKlick = (e: MouseEvent) => {
            if (!(e.target instanceof Element)) return;
            const treffer = messpunktVon(e.target);
            if (treffer) messen(treffer.punkt, treffer.ziel ? { ziel: treffer.ziel } : {});
        };
        // capture: auch Links, die selbst stopPropagation aufrufen, und Klicks vor einem Seitenwechsel
        document.addEventListener('click', beiKlick, { capture: true });
        return () => document.removeEventListener('click', beiKlick, { capture: true });
    }, []);
    return null;
}
