/**
 * Startseite: konkrete Anwendungsfälle (claude.txt Abschnitt 6). Alltagsproblem, Lösung, passende Seite.
 * [11.12.2026] S2027 (Sitzung A). Daten: src/lib/startseite.ts. Keine Kundenbehauptungen.
 */
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { ANWENDUNGSFAELLE } from '@/lib/startseite';

export function AnwendungsfaelleSection() {
    return (
        <section aria-labelledby="anwendungen-titel" className="py-16 lg:py-24 bg-background">
            <div className="container mx-auto px-4">
                <div className="max-w-3xl mb-10 lg:mb-12">
                    <p className="text-sm font-semibold uppercase tracking-wider text-primary">Anwendungsfälle</p>
                    <h2 id="anwendungen-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                        Typische Aufgaben, konkrete Lösungen
                    </h2>
                </div>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {ANWENDUNGSFAELLE.map((fall) => (
                        <article key={fall.link.href} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                            <AngebotIcon name={fall.icon} className="h-6 w-6 text-primary" />
                            <h3 className="mt-4 text-lg font-bold text-text-primary leading-snug">{fall.situation}</h3>
                            <p className="mt-2 mb-4 text-sm text-text-secondary leading-relaxed">{fall.loesung}</p>
                            <Link
                                href={fall.link.href}
                                className="mt-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4"
                            >
                                {fall.link.label}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
