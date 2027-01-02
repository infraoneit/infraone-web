import type { Metadata } from 'next';
import { seitenOg } from '@/lib/seo/og';
import type { ReactNode } from 'react';
import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { generateBreadcrumbListSchema, generateWebPageSchema } from '@/lib/seo/schema';
import { BASE_URL } from '@/lib/constants';
import { DS_ABSCHNITTE, DS_EINLEITUNG, DS_META, DS_STAND, DS_TITEL, type DsBlock } from '@/lib/datenschutz';

/*
 * [31.10.2026] AUFTRAG-114: Datenschutzerklärung neu aufgebaut. Alle Texte stehen in src/lib/datenschutz.ts. Überschriften als h2 mit Ankern; #testanruf-ki-telefonassistent
 * verlinkt die Demo, #dienstleister der Satz «Welche das sind, steht in unserer Datenschutzerklärung»,
 * #formulare das Anfrageformular. Nur hier stehen die Namen der KI-Anbieter.
 */

export const metadata: Metadata = {
    // absolute: ohne die Vorlage «%s | InfraOne» aus dem Layout
    title: { absolute: DS_META.titel },
    description: DS_META.beschreibung,
    alternates: {
        canonical: 'https://infraone.ch/datenschutz',
    },
    ...seitenOg({ pfad: '/datenschutz', titel: DS_META.titel, beschreibung: DS_META.beschreibung }),
};

/** Verweise im Text: «Ziffer N» springt zum Abschnitt, info@infraone.ch öffnet das Mailprogramm */
const ZIFFER_ANKER: Record<string, string> = Object.fromEntries(DS_ABSCHNITTE.map((a) => [a.titel.split('.')[0], a.id]));
const VERWEIS_RE = /(info@infraone\.ch|Ziffer \d+)/g;

function mitVerweisen(text: string): ReactNode[] {
    return text.split(VERWEIS_RE).map((teil, i) => {
        if (teil === 'info@infraone.ch') {
            return (
                <a key={i} href="mailto:info@infraone.ch" className="text-text-primary underline underline-offset-4 decoration-primary">
                    {teil}
                </a>
            );
        }
        const ziffer = /^Ziffer (\d+)$/.exec(teil);
        if (ziffer && ZIFFER_ANKER[ziffer[1]]) {
            return (
                <a key={i} href={`#${ZIFFER_ANKER[ziffer[1]]}`} className="text-text-primary underline underline-offset-4 decoration-primary">
                    {teil}
                </a>
            );
        }
        return teil;
    });
}

function Tabelle({ titel, spalten, zeilen }: Extract<DsBlock, { art: 'tabelle' }>) {
    return (
        // mobil horizontal scrollbar; per Tastatur erreichbar (scrollbarer Bereich). Zwei Spalten passen auch aufs Handy.
        <div className="my-6 overflow-x-auto rounded-xl border border-border" role="region" aria-label={titel} tabIndex={0}>
            <table className={`w-full border-collapse text-left text-sm ${spalten.length > 2 ? 'min-w-[44rem]' : ''}`}>
                <caption className="sr-only">{titel}</caption>
                <thead className="bg-surface">
                    <tr>
                        {spalten.map((s) => (
                            <th key={s} scope="col" className="px-4 py-3 font-semibold text-text-primary">
                                {s}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {zeilen.map(([name, ...werte]) => (
                        <tr key={name} className="border-t border-border align-top">
                            <th scope="row" className="px-4 py-3 font-semibold text-text-primary">
                                {name}
                            </th>
                            {werte.map((wert, i) => (
                                <td key={i} className="px-4 py-3">
                                    {wert}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Block(b: DsBlock) {
    if (b.art === 'tabelle') return <Tabelle {...b} />;
    if (b.art === 'p') return <p>{mitVerweisen(b.text)}</p>;
    if (b.art === 'liste') {
        return (
            <ul className="mb-4 list-disc space-y-2 pl-6 marker:text-primary">
                {b.punkte.map((punkt) => (
                    <li key={punkt}>{mitVerweisen(punkt)}</li>
                ))}
            </ul>
        );
    }
    return (
        <h3 id={b.id} className="text-lg font-semibold text-text-primary mt-6 mb-2 scroll-mt-28">
            {b.text}
        </h3>
    );
}

export default function DatenschutzPage() {
    // Breadcrumb Schema
    const breadcrumbSchema = generateBreadcrumbListSchema([
        { name: 'Home', url: BASE_URL },
        { name: 'Datenschutz', url: `${BASE_URL}/datenschutz` },
    ]);

    // WebPage Schema
    const webPageSchema = generateWebPageSchema(`${BASE_URL}/datenschutz`, DS_META.titel, DS_META.beschreibung);

    return (
        <>
            {/* Breadcrumb Schema */}
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

            {/* WebPage Schema */}
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }} />

            <section className="py-16 lg:py-24 bg-background">
                <div className="container mx-auto px-4">
                    <div className="max-w-3xl mx-auto">
                        <AnimatedSection animation="slideUp">
                            <h1 className="text-3xl md:text-4xl font-bold text-text-primary mb-6">{DS_TITEL}</h1>
                        </AnimatedSection>

                        <div className="prose prose-lg text-text-secondary max-w-none leading-relaxed [&_p]:mb-4">
                            <p className="text-lg">{mitVerweisen(DS_EINLEITUNG)}</p>

                            {DS_ABSCHNITTE.map((a) => (
                                <div key={a.id} data-ds-abschnitt={a.id}>
                                    <h2 id={a.id} className="text-xl font-bold text-text-primary mt-10 mb-4 scroll-mt-28">
                                        {a.titel}
                                    </h2>
                                    {a.bloecke.map((b, i) => (
                                        <Block key={i} {...b} />
                                    ))}
                                </div>
                            ))}

                            <p className="mt-10 text-sm">{DS_STAND}</p>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
