/**
 * /produkte: Übersicht der eigenen Produkte von InfraOne.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 5): neu. Führt auf die bestehenden Produktseiten
 * /ki-telefonassistent (OneCall AI) und /digital-signage sowie auf /produkte/infraone-central (Produktseite
 * entsteht in Sitzung B). Kein doppelter Inhalt: je Produkt Problem, Ablauf, Merkmale, Preis und Stand, die
 * Details stehen auf der Produktseite. Daten und Preise: src/lib/angebot.ts (Preise aus den Preis-Modulen).
 * [11.12.2026] Inhaberentscheid: InfraOne Central nur bei CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts); sonst
 * eigenständige Texte für OneCall AI und Digital Signage, Kopfnavigation zweispaltig.
 */
import type { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { Ablauf } from '@/components/sections/home/ProdukteSection';
import { generateBreadcrumbListSchema, generateWebPageSchema } from '@/lib/seo/schema';
import { angebotsKatalogSchema } from '@/lib/seo/angebot-schema';
import { BASE_URL } from '@/lib/constants';
import { oneCallAbPreisText, PRODUKTE, PRODUKTE_PFAD, SIGNAGE_AB_EINMALIG } from '@/lib/angebot';
import { chf } from '@/lib/ki-telefonassistent-preise';
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';

const URL = `${BASE_URL}${PRODUKTE_PFAD}`;
const BESCHREIBUNG = CENTRAL_SICHTBAR
    ? `Eigene Software von InfraOne für KMU: der KI-Telefonassistent OneCall AI ${oneCallAbPreisText()}, das Business OS InfraOne Central und Digital Signage ab CHF ${chf(SIGNAGE_AB_EINMALIG)} ohne Abo.`
    : `Eigene Software von InfraOne für KMU: der KI-Telefonassistent OneCall AI ${oneCallAbPreisText()} und Digital Signage ab CHF ${chf(SIGNAGE_AB_EINMALIG)} ohne Abo.`;

export const metadata: Metadata = {
    // Das Layout hängt «| InfraOne» an
    title: CENTRAL_SICHTBAR ? 'Eigene Produkte: OneCall AI, InfraOne Central' : 'Eigene Produkte: OneCall AI, Digital Signage',
    description: BESCHREIBUNG,
    alternates: { canonical: URL },
    ...seitenOg({ pfad: URL, titel: vorlagenTitel(CENTRAL_SICHTBAR ? 'Eigene Produkte: OneCall AI, InfraOne Central' : 'Eigene Produkte: OneCall AI, Digital Signage'), beschreibung: BESCHREIBUNG }),
};

export default function ProduktePage() {
    const schemas = [
        generateWebPageSchema(URL, 'Eigene Produkte von InfraOne', BESCHREIBUNG),
        generateBreadcrumbListSchema([
            { name: 'Home', url: BASE_URL },
            { name: 'Produkte', url: URL },
        ]),
        angebotsKatalogSchema(),
    ];

    return (
        <>
            {schemas.map((s, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
            ))}

            {/* Hero */}
            <section className="relative py-14 lg:py-20 bg-gradient-to-br from-background via-background to-surface overflow-hidden">
                <div className="absolute inset-0 opacity-30 pointer-events-none">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(61,150,70,0.15)_0%,transparent_50%)]" />
                </div>
                <div className="container mx-auto px-4 relative z-10">
                    <div className="max-w-3xl">
                        <p className="text-sm font-medium text-primary mb-4 uppercase tracking-wider">Eigene Produkte</p>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-6 leading-tight">
                            Software, die InfraOne <span className="gradient-text">selbst entwickelt</span>
                        </h1>
                        <p className="text-lg md:text-xl text-text-secondary leading-relaxed">
                            {CENTRAL_SICHTBAR
                                ? 'Neben IT-Support, Telefonie und Webdesign entwickelt InfraOne eigene Produkte für KMU: einen KI-Telefonassistenten, ein Business OS für Geschäftsprozesse und eine Digital-Signage-Software.'
                                : 'Neben IT-Support, Telefonie und Webdesign entwickelt InfraOne eigene Produkte für KMU: einen KI-Telefonassistenten und eine Digital-Signage-Software.'}
                        </p>
                    </div>
                    <nav aria-label="Produkte" className="mt-8">
                        <ul className={`grid gap-3 ${PRODUKTE.length >= 3 ? 'sm:grid-cols-3 max-w-4xl' : 'sm:grid-cols-2 max-w-2xl'}`}>
                            {PRODUKTE.map((p) => (
                                <li key={p.id}>
                                    <a
                                        href={`#${p.id}`}
                                        className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary/60 transition-colors"
                                    >
                                        <AngebotIcon name={p.icon} className="h-5 w-5 shrink-0 text-primary" />
                                        <span className="min-w-0">
                                            <span className="block font-semibold text-text-primary">{p.name}</span>
                                            <span className="block text-xs text-text-secondary">{p.gattung}</span>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            </section>

            {/* Je Produkt ein Abschnitt */}
            {PRODUKTE.map((p, i) => (
                <section key={p.id} id={p.id} aria-labelledby={`${p.id}-titel`} className={`py-14 lg:py-20 scroll-mt-24 ${i % 2 === 0 ? 'bg-surface' : 'bg-background'}`}>
                    <div className="container mx-auto px-4 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
                        <div>
                            <p className="text-sm font-semibold uppercase tracking-wider text-primary">{p.gattung}</p>
                            <h2 id={`${p.id}-titel`} className="mt-2 text-3xl md:text-4xl font-bold text-text-primary">
                                {p.name}
                                {p.badge && <span className="ml-3 align-middle rounded-full bg-primary px-2.5 py-0.5 text-sm font-semibold text-white">{p.badge}</span>}
                            </h2>
                            <p className="mt-4 text-lg font-medium text-text-primary leading-relaxed">{p.kurz}</p>
                            <p className="mt-3 text-text-secondary leading-relaxed">{p.beschreibung}</p>
                            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                                {p.merkmale.map((m) => (
                                    <li key={m} className="flex items-start gap-2 text-sm text-text-primary">
                                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                        <span>{m}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <Button variant="primary" size="lg" asChild>
                                    <Link href={p.cta.href} data-messpunkt="produkt_cta" data-messpunkt-ziel={p.id}>
                                        {p.cta.label}
                                        <ArrowRight className="h-5 w-5" aria-hidden="true" />
                                    </Link>
                                </Button>
                                {p.nebenCta && (
                                    <Link href={p.nebenCta.href} className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline underline-offset-4">
                                        {p.nebenCta.label}
                                    </Link>
                                )}
                            </div>
                        </div>

                        <aside className="space-y-5" aria-label={`${p.name} auf einen Blick`}>
                            <div className="rounded-2xl border border-border bg-card p-6">
                                <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">So funktioniert es</h3>
                                <div className="mt-4">
                                    <Ablauf schritte={p.ablauf} label={`Ablauf ${p.name}`} />
                                </div>
                            </div>
                            <dl className="rounded-2xl border border-border bg-card p-6 grid gap-4">
                                <div>
                                    <dt className="text-sm font-semibold uppercase tracking-wider text-text-secondary">Preis</dt>
                                    <dd className="mt-1 font-semibold text-text-primary">{p.preis ?? 'Auf Anfrage'}</dd>
                                </div>
                                <div>
                                    <dt className="text-sm font-semibold uppercase tracking-wider text-text-secondary">Stand</dt>
                                    <dd className="mt-1 text-text-primary">{p.stand}</dd>
                                </div>
                            </dl>
                        </aside>
                    </div>
                </section>
            ))}

            {/* CTA */}
            <section className="py-16 lg:py-20 bg-primary">
                <div className="container mx-auto px-4 text-center text-white">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">Welches Produkt passt zu Ihrem Betrieb?</h2>
                    <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">Im kostenlosen Erstgespräch klären wir, welches Produkt zu Ihren Abläufen passt.</p>
                    <Link
                        href="/kontakt"
                        className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-lg font-medium hover:bg-white/90 transition-colors"
                        data-messpunkt="erstgespraech"
                        data-messpunkt-ziel="produkte"
                    >
                        Kostenloses Erstgespräch
                        <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </Link>
                </div>
            </section>
        </>
    );
}
