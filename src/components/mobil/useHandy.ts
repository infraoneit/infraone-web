'use client';

/**
 * Handy-Ansicht erkennen (S2027-D, Handy-Ansicht verdichten).
 *
 * Grenze wie Tailwind `md`: unter 768 px Breite gelten die Handy-Muster (Reiter, Wischreihen, Aufklappzeilen),
 * ab 768 px das bisherige Layout. Beim Server-Rendern und beim ersten Rendern im Browser ist der Wert immer
 * `false` (gleiches HTML wie der Server, kein Hydrationsfehler); direkt danach gilt der echte Wert.
 *
 * Wofür der Wert gebraucht wird: nur für ARIA-Rollen, Tastaturbedienung und Fokus. Was sichtbar ist, steuert
 * allein CSS (Tailwind `max-md:` / `md:` und mobil.module.css). Darum springt beim Laden nichts.
 */
import { useSyncExternalStore } from 'react';

/** Gleichbedeutend mit Tailwinds `max-md` (`width < 48rem`), als max-width auch für ältere Browser lesbar */
export const HANDY_ABFRAGE = '(max-width: 767.98px)';

function abonnieren(melden: () => void) {
    const mq = window.matchMedia(HANDY_ABFRAGE);
    mq.addEventListener('change', melden);
    return () => mq.removeEventListener('change', melden);
}

const imBrowser = () => window.matchMedia(HANDY_ABFRAGE).matches;
const aufDemServer = () => false;

export function useHandy(): boolean {
    return useSyncExternalStore(abonnieren, imBrowser, aufDemServer);
}

/** Bewegung reduzieren? (für JavaScript-gesteuertes Rollen; CSS-Übergänge regeln das selbst) */
export function bewegungReduziert(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
