'use client';

/**
 * Expliziter Cloudflare-Turnstile-Hook der KI-Demo. Ein Widget je Aktion («onecall_scan», «onecall_call»).
 * Token gelten nur einmal: `verbrauche()` liefert das Token und holt sofort ein frisches. Läuft ein Token ab,
 * erneuert das Widget es selbst; bei einem Fehler zeigt der Status «fehler», `neu()` rendert das Widget frisch.
 * Ohne Site-Key bleibt der Status «aus» und es gibt nie ein Token (kein Umgehen).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { TURNSTILE_SCRIPT_ID, TURNSTILE_SCRIPT_SRC, turnstileOptionen, type TurnstileAktion } from './ablauf';

declare global {
    interface Window {
        turnstile?: {
            render: (el: HTMLElement, opt: Record<string, unknown>) => string;
            reset: (id?: string) => void;
            remove: (id: string) => void;
        };
    }
}

export type TurnstileStatus = 'aus' | 'laedt' | 'bereit' | 'interaktiv' | 'fehler';

export function useTurnstile(siteKey: string | undefined, aktion: TurnstileAktion, aktiv: boolean, schluessel = '') {
    const behaelterRef = useRef<HTMLDivElement>(null);
    const widgetRef = useRef<string | null>(null);
    const tokenRef = useRef<string | null>(null);
    const [token, setTokenState] = useState<string | null>(null);
    const [status, setStatus] = useState<TurnstileStatus>('aus');
    const [versuch, setVersuch] = useState(0);

    const setToken = useCallback((t: string | null) => {
        tokenRef.current = t;
        setTokenState(t);
    }, []);

    useEffect(() => {
        if (!siteKey || !aktiv) {
            setToken(null);
            setStatus('aus');
            return;
        }
        let aktuell = true;
        setToken(null);
        setStatus('laedt');
        const rendern = () => {
            const el = behaelterRef.current;
            if (!aktuell || !el || !window.turnstile || widgetRef.current) return;
            try {
                widgetRef.current = window.turnstile.render(
                    el,
                    turnstileOptionen(
                        siteKey,
                        aktion,
                        {
                            erfolg: (t) => {
                                if (!aktuell) return;
                                setToken(t);
                                setStatus('bereit');
                            },
                            abgelaufen: () => {
                                if (!aktuell) return;
                                setToken(null);
                                setStatus('laedt');
                            },
                            fehler: () => {
                                if (!aktuell) return;
                                setToken(null);
                                setStatus('fehler');
                            },
                            interaktiv: () => aktuell && setStatus('interaktiv'),
                            fertigInteraktiv: () => aktuell && setStatus((s) => (s === 'interaktiv' ? 'laedt' : s)),
                        },
                        schluessel === 'kompakt',
                    ),
                );
            } catch {
                setStatus('fehler');
            }
        };
        const beiSkriptFehler = () => {
            document.getElementById(TURNSTILE_SCRIPT_ID)?.remove();
            if (aktuell) setStatus('fehler');
        };
        if (window.turnstile) {
            rendern();
        } else {
            let s = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
            if (!s) {
                s = document.createElement('script');
                s.id = TURNSTILE_SCRIPT_ID;
                s.src = TURNSTILE_SCRIPT_SRC;
                s.async = true;
                document.head.appendChild(s);
            }
            s.addEventListener('load', rendern, { once: true });
            s.addEventListener('error', beiSkriptFehler, { once: true });
        }
        return () => {
            aktuell = false;
            const id = widgetRef.current;
            widgetRef.current = null;
            if (id && window.turnstile) {
                try {
                    window.turnstile.remove(id);
                } catch {
                    /* Widget schon weg */
                }
            }
        };
    }, [siteKey, aktion, aktiv, schluessel, versuch, setToken]);

    /** Token einmal verwenden: danach gilt es nicht mehr, das Widget holt ein frisches */
    const verbrauche = useCallback((): string | null => {
        const t = tokenRef.current;
        setToken(null);
        setStatus('laedt');
        const id = widgetRef.current;
        if (id && window.turnstile) {
            try {
                window.turnstile.reset(id);
            } catch {
                setVersuch((v) => v + 1);
            }
        } else {
            setVersuch((v) => v + 1);
        }
        return t;
    }, [setToken]);

    /** Widget frisch rendern (nach einem Fehler) */
    const neu = useCallback(() => setVersuch((v) => v + 1), []);

    return { behaelterRef, token, status, verbrauche, neu };
}
