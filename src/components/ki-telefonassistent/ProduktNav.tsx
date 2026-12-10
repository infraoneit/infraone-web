/**
 * Produkt-Navigation «OneCall AI» auf den Unterseiten des Bereichs (S2027-C, 10.12.2026).
 *
 * Eine Reiterleiste wie in einer App (Unterstrich an der aktuellen Seite): mobil waagrecht wischbar (innerhalb
 * der Zeile, die Seite scrollt nie seitwärts). Die aktuelle Seite (bzw. bei Anwendungen und Branchen die Übersicht dazu) ist
 * mit aria-current markiert. Ist der aktive Reiter mobil ausserhalb der Zeile, wird nur die Zeile (nicht die
 * Seite) so verschoben, dass er sichtbar ist. Die Hauptnavigation der Website bleibt bei Sitzung A.
 */
'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { PRODUKT } from '@/lib/ki-produkt';
import { KI_BASIS } from './seiten';

export const PRODUKT_NAV: Array<{ text: string; pfad: string }> = [
    { text: 'Übersicht', pfad: KI_BASIS },
    { text: 'Funktionen', pfad: `${KI_BASIS}/funktionen` },
    { text: 'So funktioniert es', pfad: `${KI_BASIS}/so-funktioniert-es` },
    { text: 'Preise', pfad: `${KI_BASIS}/preise` },
    { text: 'Anwendungen', pfad: `${KI_BASIS}/anwendungen` },
    { text: 'Branchen', pfad: `${KI_BASIS}/branchen` },
    { text: 'FAQ', pfad: `${KI_BASIS}/faq` },
    { text: 'Datenschutz', pfad: `${KI_BASIS}/sicherheit-datenschutz` },
];

function aktiv(pfad: string, eintrag: string): boolean {
    if (eintrag === KI_BASIS) return pfad === KI_BASIS;
    return pfad === eintrag || pfad.startsWith(`${eintrag}/`);
}

export function ProduktNav({ pfad, className = '' }: { pfad: string; className?: string }) {
    const zeile = useRef<HTMLUListElement>(null);
    useEffect(() => {
        const ul = zeile.current;
        const aktuell = ul?.querySelector<HTMLElement>('[aria-current]');
        if (!ul || !aktuell) return;
        // 48 px Luft rechts: der nächste Reiter bleibt angeschnitten sichtbar und zeigt, dass die Zeile weitergeht.
        const rechts = aktuell.offsetLeft + aktuell.offsetWidth + 48;
        if (rechts > ul.scrollLeft + ul.clientWidth) ul.scrollLeft = rechts - ul.clientWidth;
    }, [pfad]);
    return (
        <nav aria-label={`${PRODUKT}: Seiten`} className={cn('-mx-4 sm:mx-0', className)} data-produkt-nav="">
            <ul ref={zeile} className="flex relative gap-x-5 sm:gap-x-6 overflow-x-auto px-4 sm:px-0 border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {PRODUKT_NAV.map((e) => {
                    const ist = aktiv(pfad, e.pfad);
                    return (
                        <li key={e.pfad} className="flex-shrink-0">
                            <Link
                                href={e.pfad}
                                aria-current={pfad === e.pfad ? 'page' : ist ? 'true' : undefined}
                                className={cn(
                                    '-mb-px inline-flex items-center h-11 border-b-2 text-sm font-medium whitespace-nowrap transition-colors',
                                    ist ? 'border-primary text-text-primary font-semibold' : 'border-transparent text-text-secondary hover:border-primary/50 hover:text-text-primary',
                                )}
                            >
                                {e.text}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
