/**
 * /referenzen/<slug>: eine freigegebene Erfolgsgeschichte (Ausgangslage, Problem, Umsetzung, Technologien, Ergebnis).
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 14): neu. Statisch erzeugt aus content/erfolgsgeschichten;
 * nur Einträge mit Freigabe. Unbekannte Adressen ergeben 404 (dynamicParams = false). Stand 11.12.2026: keine
 * Einträge, also keine Seiten.
 */
import type { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { generateBreadcrumbListSchema, generateWebPageSchema } from '@/lib/seo/schema';
import { BASE_URL } from '@/lib/constants';
import { alleErfolgsgeschichten, erfolgsgeschichte, leistungsName } from '@/lib/erfolgsgeschichten';

export const dynamicParams = false;

export function generateStaticParams() {
    return alleErfolgsgeschichten().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const g = erfolgsgeschichte(slug);
    if (!g) return {};
    return {
        title: `${g.titel}: Referenz`,
        description: g.kurzfassung,
        alternates: { canonical: `${BASE_URL}/referenzen/${g.slug}` },
        ...seitenOg({ pfad: `/referenzen/${g.slug}`, titel: vorlagenTitel(`${g.titel}: Referenz`), beschreibung: g.kurzfassung }),
    };
}

const ABSCHNITTE = [
    ['ausgangslage', 'Ausgangslage'],
    ['problem', 'Herausforderung'],
    ['umsetzung', 'Umsetzung'],
    ['ergebnis', 'Ergebnis'],
] as const;

export default async function ErfolgsgeschichtePage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const g = erfolgsgeschichte(slug);
    if (!g) notFound();
    const url = `${BASE_URL}/referenzen/${g.slug}`;
    const schemas = [
        generateWebPageSchema(url, g.titel, g.kurzfassung),
        generateBreadcrumbListSchema([
            { name: 'Home', url: BASE_URL },
            { name: 'Referenzen', url: `${BASE_URL}/referenzen` },
            { name: g.titel, url },
        ]),
    ];

    return (
        <>
            {schemas.map((s, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
            ))}
            <article className="py-14 lg:py-20">
                <div className="container mx-auto px-4 max-w-3xl">
                    <Link href="/referenzen" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-primary">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Alle Referenzen
                    </Link>
                    <p className="mt-6 text-sm text-text-secondary">
                        {[g.kunde, g.branche, g.region].filter(Boolean).join(' · ')}
                    </p>
                    <h1 className="mt-2 text-3xl md:text-5xl font-bold text-text-primary leading-tight">{g.titel}</h1>
                    <p className="mt-4 text-lg text-text-secondary leading-relaxed">{g.kurzfassung}</p>
                    {g.bild && (
                        <div className="mt-8 overflow-hidden rounded-2xl border border-border">
                            <Image src={g.bild} alt={g.bildAlt ?? ''} width={1200} height={800} className="h-auto w-full" sizes="(max-width: 768px) 100vw, 768px" />
                        </div>
                    )}
                    {ABSCHNITTE.map(([feld, titel]) =>
                        g[feld] ? (
                            <section key={feld} className="mt-10">
                                <h2 className="text-2xl font-bold text-text-primary">{titel}</h2>
                                <p className="mt-3 text-text-primary leading-relaxed whitespace-pre-line">{g[feld]}</p>
                            </section>
                        ) : null,
                    )}
                    {g.technologien.length > 0 && (
                        <section className="mt-10">
                            <h2 className="text-2xl font-bold text-text-primary">Eingesetzte Technologien</h2>
                            <ul className="mt-3 flex flex-wrap gap-2">
                                {g.technologien.map((t) => (
                                    <li key={t} className="rounded-full border border-border bg-card px-3 py-1 text-sm text-text-primary">
                                        {t}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                    {g.zitat && (
                        <figure className="mt-10 rounded-2xl border border-border bg-card p-6">
                            <blockquote className="text-lg text-text-primary leading-relaxed">&laquo;{g.zitat}&raquo;</blockquote>
                            {g.zitatVon && <figcaption className="mt-3 text-sm text-text-secondary">{g.zitatVon}</figcaption>}
                        </figure>
                    )}
                    {g.leistungen.length > 0 && (
                        <section className="mt-10">
                            <h2 className="text-2xl font-bold text-text-primary">Leistungen in diesem Projekt</h2>
                            <ul className="mt-3 space-y-1">
                                {g.leistungen.map((href) => (
                                    <li key={href}>
                                        <Link href={href} className="inline-flex min-h-10 items-center gap-1.5 font-medium text-primary hover:underline underline-offset-4">
                                            {leistungsName(href)}
                                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </article>
        </>
    );
}
