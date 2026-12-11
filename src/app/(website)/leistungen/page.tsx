/**
 * /leistungen: Übersicht aller Leistungen.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitte 4 und 7): nach den vier Geschäftsfeldern gegliedert, je
 * Feld ein Abschnitt mit Anker (#it-infrastruktur, #telefonie-kommunikation, #web-software, #ki-automatisierung),
 * auf die Navigation, Startseite und Footer zeigen. Keine neuen Feldseiten (kein doppelter Inhalt zu /it-support
 * usw.); jede Karte führt auf die bestehende Fachseite. Titel, Beschreibung und Canonical stehen unverändert in
 * layout.tsx. Daten: src/lib/angebot.ts.
 */
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { generateServiceSchema } from '@/lib/seo/schema';
import { angebotsKatalogSchema } from '@/lib/seo/angebot-schema';
import { GESCHAEFTSFELDER, PRODUKTE_PFAD, produktNamenText } from '@/lib/angebot';

export default function LeistungenPage() {
    const serviceSchema = generateServiceSchema(
        'IT-Dienstleistungen',
        'ProfessionalService',
        'Alle IT-Dienstleistungen von InfraOne aus einer Hand: Netzwerke, Telefonie, Sicherheit, Webdesign und Software.',
        'https://infraone.ch/leistungen'
    );

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(angebotsKatalogSchema()) }} />

            {/* Hero */}
            <section className="relative py-14 lg:py-20 bg-gradient-to-br from-background via-background to-surface overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <Image src="/images/hero_homepage_1768423161913.webp" alt="" fill className="object-cover" priority aria-hidden="true" sizes="100vw" />
                </div>
                <div className="container mx-auto px-4 text-center relative z-10">
                    <AnimatedSection animation="slideUp">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-4">
                            <span className="gradient-text">Unsere Leistungen</span>
                        </h1>
                        <p className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto">
                            Vier Geschäftsfelder aus einer Hand: von IT-Support und Infrastruktur über Telefonie und Websites bis zu KI und Automatisierung.
                        </p>
                    </AnimatedSection>
                    <nav aria-label="Geschäftsfelder" className="mt-8">
                        <ul className="flex flex-wrap justify-center gap-2">
                            {GESCHAEFTSFELDER.map((f) => (
                                <li key={f.id}>
                                    <a
                                        href={`#${f.id}`}
                                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-text-primary hover:border-primary/60 hover:text-primary transition-colors"
                                    >
                                        <AngebotIcon name={f.icon} className="h-4 w-4 text-primary" />
                                        {f.titel}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            </section>

            {/* Vier Geschäftsfelder */}
            {GESCHAEFTSFELDER.map((feld, i) => (
                <section key={feld.id} id={feld.id} aria-labelledby={`${feld.id}-titel`} className={`py-14 lg:py-20 scroll-mt-24 ${i % 2 === 0 ? 'bg-surface' : 'bg-background'}`}>
                    <div className="container mx-auto px-4">
                        <div className="max-w-3xl mb-8">
                            <div className="flex items-center gap-3">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <AngebotIcon name={feld.icon} className="h-6 w-6" />
                                </span>
                                <h2 id={`${feld.id}-titel`} className="text-3xl md:text-4xl font-bold text-text-primary">
                                    {feld.titel}
                                </h2>
                            </div>
                            <p className="mt-4 text-lg text-text-secondary leading-relaxed">{feld.einleitung}</p>
                        </div>
                        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {feld.leistungen.map((l) => (
                                <Link
                                    key={l.href}
                                    href={l.href}
                                    className="group flex flex-col rounded-2xl border border-border bg-card p-6 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-150"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                                            <AngebotIcon name={l.icon} className="h-6 w-6" />
                                        </span>
                                        {l.produkt && (
                                            <span className="rounded-full border border-primary/40 px-2.5 py-0.5 text-xs font-semibold text-primary">Eigenes Produkt</span>
                                        )}
                                    </div>
                                    <h3 className="mt-4 text-lg font-bold text-text-primary group-hover:text-primary transition-colors">{l.titel}</h3>
                                    {l.technik && <p className="mt-1 text-xs font-medium text-primary">{l.technik}</p>}
                                    <p className="mt-3 mb-4 text-sm text-text-secondary leading-relaxed">{l.kurz}</p>
                                    <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                                        Mehr erfahren
                                        <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            ))}

            {/* Hinweis auf die eigenen Produkte */}
            <section className="py-12 bg-surface border-t border-border">
                <div className="container mx-auto px-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-text-primary">Eigene Produkte</h2>
                        {/* [11.12.2026] Produktnamen aus angebot.ts: ohne InfraOne Central, solange es ausgeblendet ist */}
                        <p className="mt-1 text-text-secondary">{produktNamenText()}: Software, die InfraOne selbst entwickelt.</p>
                    </div>
                    <Link href={PRODUKTE_PFAD} className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline underline-offset-4">
                        Alle Produkte im Überblick
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
            </section>

            {/* CTA */}
            <section className="py-16 lg:py-20 bg-primary">
                <div className="container mx-auto px-4 text-center text-white">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">Nicht sicher, welche Lösung passt?</h2>
                    <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">Wir beraten Sie gerne und finden gemeinsam die passende Lösung für Ihr Unternehmen.</p>
                    <Link
                        href="/kontakt"
                        className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-lg font-medium hover:bg-white/90 transition-colors"
                    >
                        Kostenloses Erstgespräch
                        <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </Link>
                </div>
            </section>
        </>
    );
}
