import Image from 'next/image';
import type { ReactNode } from 'react';
import { PRODUKTBILDER, type BildPlatz } from './bilder';

/**
 * Zeigt das echte Produktbild eines Platzes, sobald es in bilder.ts eingetragen ist,
 * sonst die übergebene schematische Grafik.
 */
export function Bildplatz({ platz, children, prioritaet = false }: { platz: BildPlatz; children: ReactNode; prioritaet?: boolean }) {
    const bild = PRODUKTBILDER[platz];
    if (!bild) return <div data-bildplatz={platz} data-bildplatz-leer="">{children}</div>;
    return (
        <figure data-bildplatz={platz} className="min-w-0">
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_60px_-28px_rgba(0,0,0,0.35)]">
                <Image src={bild.src} alt={bild.alt} width={bild.breite} height={bild.hoehe} priority={prioritaet} sizes="(min-width: 1024px) 40vw, 100vw" className="h-auto w-full" />
            </div>
            <figcaption className="mt-3 text-xs font-medium tracking-wide text-text-secondary">{bild.legende}</figcaption>
        </figure>
    );
}
