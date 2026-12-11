/**
 * /referenzen: Erfolgsgeschichten, Kundenstimmen und Website-Referenzen.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 14): neu. Nur Belegtes: die vier Google-Bewertungen,
 * die Website-Referenzen aus /webdesign (wortgleich) und Erfolgsgeschichten aus Keystatic, sobald ein Kunde
 * sie freigegeben hat (bis dahin entfällt der Abschnitt, keine leeren Platzhalter). Daten: src/lib/referenzen.ts,
 * src/lib/erfolgsgeschichten.ts.
 */
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Star } from 'lucide-react';
import { generateBreadcrumbListSchema, generateWebPageSchema } from '@/lib/seo/schema';
import { BASE_URL } from '@/lib/constants';
import { KUNDENSTIMMEN, WEB_REFERENZEN } from '@/lib/referenzen';
import { alleErfolgsgeschichten, leistungsName } from '@/lib/erfolgsgeschichten';

const URL = `${BASE_URL}/referenzen`;
const BESCHREIBUNG =
    'Was Kunden über InfraOne sagen: Google-Bewertungen zu IT-Support, Cloud-Umstellung und Webdesign sowie Websites, die InfraOne für Schweizer KMU umgesetzt hat.';

export const metadata: Metadata = {
    title: 'Referenzen und Kundenstimmen',
    description: BESCHREIBUNG,
    alternates: { canonical: URL },
    openGraph: { title: 'Referenzen und Kundenstimmen | InfraOne', description: BESCHREIBUNG, url: URL },
};

export default function ReferenzenPage() {
    const geschichten = alleErfolgsgeschichten();
    const schemas = [
        generateWebPageSchema(URL, 'Referenzen und Kundenstimmen', BESCHREIBUNG),
        generateBreadcrumbListSchema([
            { name: 'Home', url: BASE_URL },
            { name: 'Referenzen', url: URL },
        ]),
    ];

    return (
        <>
            {schemas.map((s, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
            ))}

            <section className="relative py-14 lg:py-20 bg-gradient-to-br from-background via-background to-surface">
                <div className="container mx-auto px-4">
                    <div className="max-w-3xl">
                        <p className="text-sm font-medium text-primary mb-4 uppercase tracking-wider">Referenzen</p>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-6 leading-tight">Referenzen und Kundenstimmen</h1>
                        <p className="text-lg md:text-xl text-text-secondary leading-relaxed">
                            Bewertungen, die Kunden auf Google hinterlassen haben, und Websites, die InfraOne umgesetzt hat.
                            {geschichten.length > 0 && ' Dazu Erfolgsgeschichten aus Projekten, die unsere Kunden zur Veröffentlichung freigegeben haben.'}
                        </p>
                    </div>
                </div>
            </section>

            {geschichten.length > 0 && (
                <section aria-labelledby="geschichten-titel" className="py-14 lg:py-20 bg-surface border-y border-border">
                    <div className="container mx-auto px-4">
                        <h2 id="geschichten-titel" className="text-3xl md:text-4xl font-bold text-text-primary mb-8">
                            Erfolgsgeschichten
                        </h2>
                        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {geschichten.map((g) => (
                                <Link
                                    key={g.slug}
                                    href={`/referenzen/${g.slug}`}
                                    className="group flex flex-col rounded-2xl border border-border bg-card p-6 hover:border-primary/50 transition-colors"
                                >
                                    <p className="text-sm text-text-secondary">
                                        {g.kunde ? `${g.kunde} · ` : ''}
                                        {g.branche}
                                    </p>
                                    <h3 className="mt-2 text-xl font-bold text-text-primary group-hover:text-primary">{g.titel}</h3>
                                    <p className="mt-3 mb-4 text-sm text-text-secondary leading-relaxed">{g.kurzfassung}</p>
                                    <p className="mt-auto text-xs text-text-secondary">{g.leistungen.map(leistungsName).join(' · ')}</p>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            <section aria-labelledby="stimmen-titel" className="py-14 lg:py-20 bg-background">
                <div className="container mx-auto px-4">
                    <h2 id="stimmen-titel" className="text-3xl md:text-4xl font-bold text-text-primary">
                        Kundenstimmen
                    </h2>
                    <p className="mt-3 mb-8 text-text-secondary">Bewertungen auf Google, wörtlich übernommen.</p>
                    <div className="grid gap-5 md:grid-cols-2">
                        {KUNDENSTIMMEN.map((t) => (
                            <figure key={t.googleReviewUrl} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                                <div className="flex gap-0.5" role="img" aria-label={`${t.rating} von 5 Sternen`}>
                                    {Array.from({ length: t.rating }, (_, i) => (
                                        <Star key={i} className="h-4 w-4 fill-primary text-primary" aria-hidden="true" />
                                    ))}
                                </div>
                                <blockquote className="mt-3 mb-4 text-text-primary leading-relaxed">&laquo;{t.quote}&raquo;</blockquote>
                                <figcaption className="mt-auto pt-4 border-t border-border text-sm">
                                    <span className="font-semibold text-text-primary">{t.name}</span>
                                    <span className="text-text-secondary"> · {t.service}</span>
                                    <a
                                        href={t.googleReviewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-1 flex min-h-8 items-center gap-1 text-xs text-text-secondary hover:text-primary"
                                    >
                                        Google-Bewertung ansehen
                                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    </a>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            <section aria-labelledby="websites-titel" className="py-14 lg:py-20 bg-surface border-t border-border">
                <div className="container mx-auto px-4">
                    <h2 id="websites-titel" className="text-3xl md:text-4xl font-bold text-text-primary">
                        Websites von InfraOne
                    </h2>
                    <p className="mt-3 mb-8 text-text-secondary">
                        Eine Auswahl umgesetzter Websites. Pakete und Preise stehen auf{' '}
                        <Link href="/webdesign" className="text-primary underline underline-offset-2">
                            Webdesign
                        </Link>
                        .
                    </p>
                    <div className="grid gap-8 md:grid-cols-2">
                        {WEB_REFERENZEN.map((r) => (
                            <article key={r.id} className="flex flex-col">
                                <div className="overflow-hidden rounded-xl border border-border bg-background">
                                    <Image src={r.bild} alt={r.bildAlt} width={800} height={557} sizes="(max-width: 768px) 100vw, 50vw" className="h-auto w-full" />
                                </div>
                                <h3 className="mt-4 text-xl font-bold text-text-primary">
                                    {r.url ? (
                                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">
                                            {r.name}
                                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                        </a>
                                    ) : (
                                        r.name
                                    )}
                                </h3>
                                <p className="text-sm text-text-secondary">{r.branche}</p>
                                {r.zitat && (
                                    <figure className="mt-4">
                                        <blockquote className="text-sm text-text-primary leading-relaxed">&laquo;{r.zitat}&raquo;</blockquote>
                                        <figcaption className="mt-2 text-sm text-text-secondary">
                                            {r.autor}, {r.rolle}
                                        </figcaption>
                                    </figure>
                                )}
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-16 lg:py-20 bg-primary">
                <div className="container mx-auto px-4 text-center text-white">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">Ihr Projekt besprechen</h2>
                    <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">Erzählen Sie uns, was Sie vorhaben. Das Erstgespräch ist kostenlos.</p>
                    <Link
                        href="/kontakt"
                        className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-lg font-medium hover:bg-white/90 transition-colors"
                        data-messpunkt="erstgespraech"
                        data-messpunkt-ziel="referenzen"
                    >
                        Kostenloses Erstgespräch
                        <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </Link>
                </div>
            </section>
        </>
    );
}
