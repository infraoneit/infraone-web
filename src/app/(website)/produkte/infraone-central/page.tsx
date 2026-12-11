import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BASE_URL } from '@/lib/constants';
import { CENTRAL_SEITE_ERREICHBAR, CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';
import { CENTRAL_PFAD, META } from '@/components/infraone-central/inhalte';
import { centralBreadcrumbSchema, centralFaqSchema, centralSoftwareSchema, centralWebPageSchema } from '@/components/infraone-central/schema';
import { Ablauf, Demo, Fragen, Funktionen, Hero, KiAssistent, Plattform, Querverweise, Stand } from '@/components/infraone-central/Abschnitte';

/**
 * Produktseite InfraOne Central (S2027-B, 10.12.2026).
 * Aufbau: Hero mit Drehscheibe, Plattform, Ablauf, KI-Assistent, Funktionen, Stand, FAQ, Demo-Anfrage.
 * Das OG-Bild entsteht aus opengraph-image.tsx im selben Ordner (Next setzt og:image selbst).
 *
 * [11.12.2026] Ausgeblendet per Schalter in src/lib/central-sichtbarkeit.ts:
 * CENTRAL_SEITE_ERREICHBAR false = 404 (notFound). Nur über CENTRAL_VORSCHAU=1 erreichbar = noindex, nofollow.
 * Inhalt und Aufbau bleiben unverändert.
 */
const URL = `${BASE_URL}${CENTRAL_PFAD}`;

const METADATEN: Metadata = {
    title: { absolute: META.titel },
    description: META.beschreibung,
    keywords: [...META.keywords],
    // ohne hreflang: einsprachige Seite; scripts/auftrag116-einheit-test.mjs (P6) zählt die languages-Stellen fest
    alternates: { canonical: URL },
    openGraph: {
        type: 'website',
        locale: 'de_CH',
        url: URL,
        siteName: 'InfraOne IT Solutions',
        title: META.titel,
        description: META.beschreibung,
    },
    twitter: {
        card: 'summary_large_image',
        title: META.titel,
        description: META.beschreibung,
    },
    // solange ausgeblendet und nur lokal per CENTRAL_VORSCHAU=1 erreichbar: nicht indexieren
    ...(CENTRAL_SICHTBAR ? {} : { robots: { index: false, follow: false } }),
};

/** ausgeblendet: auch die Metadaten (Titel, OG-Bild) nicht ausliefern, sonst stünden sie im Quelltext der 404-Antwort */
export function generateMetadata(): Metadata {
    if (!CENTRAL_SEITE_ERREICHBAR) notFound();
    return METADATEN;
}

function JsonLd({ daten }: { daten: object[] }) {
    return (
        <>
            {daten.map((d, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, '\\u003c') }} />
            ))}
        </>
    );
}

export default function InfraOneCentralPage() {
    if (!CENTRAL_SEITE_ERREICHBAR) notFound();
    return (
        <>
            <JsonLd daten={[centralSoftwareSchema(), centralWebPageSchema(), centralBreadcrumbSchema(), centralFaqSchema()]} />
            <Hero />
            <Plattform />
            <Ablauf />
            <KiAssistent />
            <Funktionen />
            <Stand />
            <Fragen />
            <Demo />
            <Querverweise />
        </>
    );
}
