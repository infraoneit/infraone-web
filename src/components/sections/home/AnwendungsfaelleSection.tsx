/**
 * Startseite: konkrete Anwendungsfälle (claude.txt Abschnitt 6). Alltagsproblem, Lösung, passende Seite.
 * [11.12.2026] S2027 (Sitzung A). Daten: src/lib/startseite.ts. Keine Kundenbehauptungen.
 * [11.12.2026] S2027-D Handy-Ansicht: unter 768 px Aufklappzeilen (Symbol und Aufgabe als Zeile, Lösung und Link
 * zum Aufklappen, die erste offen). Ab 768 px dieselben Karten wie bisher (Aufklappzeile, bildpunktgleich).
 */
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { Aufklappzeile, Aufklappzeilen } from '@/components/mobil/Aufklappzeilen';
import { ANWENDUNGSFAELLE } from '@/lib/startseite';

export function AnwendungsfaelleSection() {
    return (
        <section aria-labelledby="anwendungen-titel" className="py-16 lg:py-24 bg-background max-md:py-12">
            <div className="container mx-auto px-4">
                <div className="max-w-3xl mb-10 lg:mb-12 max-md:mb-6">
                    <p className="text-sm font-semibold uppercase tracking-wider text-primary">Anwendungsfälle</p>
                    <h2 id="anwendungen-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                        Typische Aufgaben, konkrete Lösungen
                    </h2>
                </div>
                <Aufklappzeilen rasterKlasse="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {ANWENDUNGSFAELLE.map((fall, i) => (
                        <Aufklappzeile
                            als="article"
                            key={fall.link.href}
                            offen={i === 0}
                            karteKlasse="flex flex-col rounded-2xl border border-border bg-card p-6"
                            titelKlasse="text-lg font-bold text-text-primary leading-snug"
                            titelAbstand="mt-4"
                            symbol={<AngebotIcon name={fall.icon} className="h-6 w-6 text-primary" />}
                            titel={fall.situation}
                        >
                            <p className="mt-2 mb-4 text-sm text-text-secondary leading-relaxed max-md:mt-0 max-md:mb-2 max-md:text-[0.9375rem]">{fall.loesung}</p>
                            <Link
                                href={fall.link.href}
                                className="mt-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4 max-md:min-h-11"
                            >
                                {fall.link.label}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </Aufklappzeile>
                    ))}
                </Aufklappzeilen>
            </div>
        </section>
    );
}
