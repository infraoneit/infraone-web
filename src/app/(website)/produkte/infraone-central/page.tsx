import type { Metadata } from 'next';
import { BASE_URL } from '@/lib/constants';
import { CENTRAL_PFAD, META } from '@/components/infraone-central/inhalte';
import { centralBreadcrumbSchema, centralFaqSchema, centralSoftwareSchema, centralWebPageSchema } from '@/components/infraone-central/schema';
import { Ablauf, Demo, Fragen, Funktionen, Hero, KiAssistent, Plattform, Querverweise, Stand } from '@/components/infraone-central/Abschnitte';

/**
 * Produktseite InfraOne Central (S2027-B, 10.12.2026).
 * Aufbau: Hero mit Drehscheibe, Plattform, Ablauf, KI-Assistent, Funktionen, Stand, FAQ, Demo-Anfrage.
 * Das OG-Bild entsteht aus opengraph-image.tsx im selben Ordner (Next setzt og:image selbst).
 */
const URL = `${BASE_URL}${CENTRAL_PFAD}`;

export const metadata: Metadata = {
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
};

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
