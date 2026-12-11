/**
 * Startseite: Gründe für eine Zusammenarbeit (claude.txt Abschnitt 6). Nur Überprüfbares.
 * [11.12.2026] S2027 (Sitzung A). Ersetzt «Warum InfraOne IT Solutions» (AdvantagesSection) mit drei allgemeinen
 * Aussagen durch sechs belegbare Gründe. Daten: src/lib/startseite.ts.
 * [11.12.2026] S2027-D Handy-Ansicht: unter 768 px ruhiger und enger gesetzt (Abstände, Einleitung in Grundgrösse).
 * Ab 768 px unverändert.
 */
import { AngebotIcon } from '@/components/layout/nav-icons';
import { FIRMA } from '@/lib/firma';
import { GRUENDE } from '@/lib/startseite';

export function GruendeSection() {
    return (
        <section aria-labelledby="gruende-titel" className="py-16 lg:py-24 bg-background max-md:py-12">
            <div className="container mx-auto px-4">
                <div className="max-w-3xl mb-10 lg:mb-12 max-md:mb-7">
                    <p className="text-sm font-semibold uppercase tracking-wider text-primary">Warum InfraOne</p>
                    <h2 id="gruende-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                        Gründe für eine Zusammenarbeit
                    </h2>
                    <p className="mt-4 text-lg text-text-secondary leading-relaxed max-md:mt-3 max-md:text-base">
                        {FIRMA.name} betreut {FIRMA.kunden} in der Deutschschweiz, vom Einzelunternehmen bis zum mittelgrossen Betrieb.
                    </p>
                </div>
                <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 max-md:gap-y-6">
                    {GRUENDE.map((g) => (
                        <li key={g.titel} className="flex gap-4">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <AngebotIcon name={g.icon} className="h-5 w-5" />
                            </span>
                            <div>
                                <h3 className="text-lg font-bold text-text-primary">{g.titel}</h3>
                                <p className="mt-1 text-sm text-text-secondary leading-relaxed">{g.text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
