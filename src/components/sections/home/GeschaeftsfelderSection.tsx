/**
 * Startseite: die vier Geschäftsfelder (claude.txt Abschnitt 4).
 * [11.12.2026] S2027 (Sitzung A). Ersetzt die zehn gleichwertigen Leistungskarten (ServicesSection) durch vier
 * Felder mit ihren Leistungen. Daten: src/lib/angebot.ts (dieselben wie Navigation, Footer, /leistungen).
 */
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { GESCHAEFTSFELDER } from '@/lib/angebot';

export function GeschaeftsfelderSection() {
    return (
        <section id="geschaeftsfelder" aria-labelledby="geschaeftsfelder-titel" className="py-16 lg:py-24 bg-background scroll-mt-24">
            <div className="container mx-auto px-4">
                <div className="max-w-3xl mb-10 lg:mb-12">
                    <p className="text-sm font-semibold uppercase tracking-wider text-primary">Leistungen</p>
                    <h2 id="geschaeftsfelder-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                        Vier Geschäftsfelder, ein Ansprechpartner
                    </h2>
                    <p className="mt-4 text-lg text-text-secondary leading-relaxed">
                        Von der klassischen IT bis zur Automatisierung mit KI. Sie wählen, was Sie brauchen, und wir sorgen dafür, dass es zusammenpasst.
                    </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {GESCHAEFTSFELDER.map((feld) => (
                        <article key={feld.id} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <AngebotIcon name={feld.icon} className="h-6 w-6" />
                                </span>
                                <h3 className="text-xl font-bold text-text-primary">{feld.titel}</h3>
                            </div>
                            <p className="mt-4 text-sm text-text-secondary leading-relaxed">{feld.einleitung}</p>
                            <ul className="mt-4 mb-5 border-t border-border pt-3">
                                {feld.leistungen.map((l) => (
                                    <li key={l.href}>
                                        <Link href={l.href} className="group flex min-h-10 items-center gap-2.5 text-sm font-medium text-text-primary hover:text-primary transition-colors">
                                            <AngebotIcon name={l.icon} className="h-4 w-4 shrink-0 text-primary" />
                                            <span className="min-w-0">{l.titel}</span>
                                            {l.produkt && (
                                                <span className="ml-auto shrink-0 rounded-full border border-primary/40 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                                    Eigenes Produkt
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                            <Link
                                href={`/leistungen#${feld.id}`}
                                className="mt-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4"
                            >
                                Mehr zu {feld.titel}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
