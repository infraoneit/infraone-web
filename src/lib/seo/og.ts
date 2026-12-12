import type { Metadata } from 'next';
import { BASE_URL } from '@/lib/constants';

/*
 * [12.12.2026] OpenGraph und Twitter pro Seite.
 *
 * Hintergrund: Ein `openGraph` auf Seitenebene ERSETZT das des Layouts vollstaendig
 * (Next.js fuehrt nicht tief zusammen). Ohne eigenes `openGraph` erbte jede Seite
 * Titel, Beschreibung und `og:url` der Startseite. Dieser Helfer liefert darum alles,
 * was das Layout `src/app/(website)/layout.tsx` sonst mitgibt (siteName, locale, type,
 * Standardbild mit Breite/Hoehe/alt, twitter card), aber mit den Werten der Seite.
 * Vorbild: `kiMetadata` in src/components/ki-telefonassistent/meta.ts.
 */

/** Standardbild wie im Layout (1200×630) */
export const STANDARD_OG_BILD = {
    url: '/images/infraone-og-image.jpg',
    width: 1200,
    height: 630,
    alt: 'InfraOne IT Solutions - Telefonie, IT Security, Server Systeme, Microsoft, Firewall, Netzwerk, Cloud, Automatisierung',
} as const;

/** Titel-Vorlage des Layouts: `template: "%s | InfraOne"` */
const TITEL_ZUSATZ = ' | InfraOne';

/**
 * Bildet den Titel so, wie er nach der Vorlage des Layouts im `<title>` steht.
 * Nur fuer Seiten verwenden, die `title` als einfachen Text setzen (nicht `absolute`).
 */
export function vorlagenTitel(titel: string): string {
    return `${titel}${TITEL_ZUSATZ}`;
}

export interface OgBild {
    /** Pfad ab Domain oder absolute URL */
    url: string;
    width?: number;
    height?: number;
    alt?: string;
}

interface OgEingabe {
    /** Pfad ab Domain (z. B. /kontakt) oder bereits absolute URL (= Canonical der Seite) */
    pfad: string;
    /** genau der Text, der im fertigen `<title>` steht */
    titel: string;
    /** Meta-Beschreibung der Seite */
    beschreibung: string;
    /** eigenes Bild, sonst Standardbild des Layouts */
    bild?: OgBild;
    /** 'article' fuer Blogartikel, sonst 'website' */
    typ?: 'website' | 'article';
    /** nur bei typ 'article': Veroeffentlichungsdatum (ISO, z. B. 2025-01-15) */
    veroeffentlicht?: string;
}

/**
 * Liefert `openGraph` und `twitter` fuer eine Seite. Im Metadaten-Objekt per Spread einsetzen:
 * `...seitenOg({ pfad: '/kontakt', titel: vorlagenTitel('Kontakt'), beschreibung: '…' })`
 */
export function seitenOg({ pfad, titel, beschreibung, bild, typ = 'website', veroeffentlicht }: OgEingabe): Pick<Metadata, 'openGraph' | 'twitter'> {
    const url = /^https?:\/\//.test(pfad) ? pfad : `${BASE_URL}${pfad}`;
    const ogBild = bild ?? STANDARD_OG_BILD;
    const gemeinsam = {
        locale: 'de_CH',
        url,
        siteName: 'InfraOne IT Solutions',
        title: titel,
        description: beschreibung,
        images: [{ ...ogBild, alt: ogBild.alt ?? titel }],
    };
    return {
        openGraph:
            typ === 'article'
                ? { ...gemeinsam, type: 'article', ...(veroeffentlicht && { publishedTime: veroeffentlicht }) }
                : { ...gemeinsam, type: 'website' },
        twitter: {
            card: 'summary_large_image',
            title: titel,
            description: beschreibung,
            images: [ogBild.url],
        },
    };
}
