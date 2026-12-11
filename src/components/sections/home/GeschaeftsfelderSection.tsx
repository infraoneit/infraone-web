/**
 * Startseite: die vier Geschäftsfelder (claude.txt Abschnitt 4).
 * [11.12.2026] S2027 (Sitzung A). Ersetzt die zehn gleichwertigen Leistungskarten (ServicesSection) durch vier
 * Felder mit ihren Leistungen. Daten: src/lib/angebot.ts (dieselben wie Navigation, Footer, /leistungen).
 * [11.12.2026] S2027-D Handy-Ansicht: unter 768 px Reiter 2 x 2 (MobilReiter), nur ein Feld offen; der Reiter
 * trägt Symbol und Titel, darum ist die Kopfzeile der Karte dort nur für Hilfstechnik da (Überschrift bleibt h3).
 * Leistungen als Zeilen mit Trennlinie statt Karte mit Rahmen. Ab 768 px unverändert (alle Klassen dafür max-md:).
 */
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { MobilReiter } from '@/components/mobil/MobilReiter';
import mobil from '@/components/mobil/mobil.module.css';
import { GESCHAEFTSFELDER } from '@/lib/angebot';

export function GeschaeftsfelderSection() {
    return (
        <section id="geschaeftsfelder" aria-labelledby="geschaeftsfelder-titel" className={`py-16 lg:py-24 bg-background scroll-mt-24 max-md:py-12 ${mobil.sprungziel}`}>
            <div className="container mx-auto px-4">
                <div className="max-w-3xl mb-10 lg:mb-12 max-md:mb-6">
                    <p className="text-sm font-semibold uppercase tracking-wider text-primary">Leistungen</p>
                    <h2 id="geschaeftsfelder-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                        Vier Geschäftsfelder, ein Ansprechpartner
                    </h2>
                    <p className="mt-4 text-lg text-text-secondary leading-relaxed max-md:mt-3 max-md:text-base">
                        Von der klassischen IT bis zur Automatisierung mit KI. Sie wählen, was Sie brauchen, und wir sorgen dafür, dass es zusammenpasst.
                    </p>
                </div>

                <MobilReiter
                    name="felder"
                    label="Geschäftsfelder"
                    rasterKlasse="grid gap-5 md:grid-cols-2 xl:grid-cols-4"
                    eintraege={GESCHAEFTSFELDER.map((feld) => ({
                        id: feld.id,
                        label: feld.titel,
                        symbol: <AngebotIcon name={feld.icon} className="h-5 w-5" />,
                    }))}
                >
                    {GESCHAEFTSFELDER.map((feld) => (
                        <article
                            key={feld.id}
                            className="flex flex-col rounded-2xl border border-border bg-card p-6 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0"
                        >
                            <div className="flex items-center gap-3 max-md:sr-only">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <AngebotIcon name={feld.icon} className="h-6 w-6" />
                                </span>
                                <h3 className="text-xl font-bold text-text-primary">{feld.titel}</h3>
                            </div>
                            <p className="mt-4 text-sm text-text-secondary leading-relaxed max-md:mt-0 max-md:text-[0.9375rem]">{feld.einleitung}</p>
                            <ul className="mt-4 mb-5 border-t border-border pt-3 max-md:mb-1 max-md:pt-0 max-md:border-b max-md:divide-y max-md:divide-border">
                                {feld.leistungen.map((l) => (
                                    <li key={l.href}>
                                        <Link href={l.href} className="group flex min-h-10 items-center gap-2.5 text-sm font-medium text-text-primary hover:text-primary transition-colors max-md:min-h-11 max-md:gap-3 max-md:text-[0.9375rem]">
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
                                className="mt-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4 max-md:min-h-11"
                            >
                                Mehr zu {feld.titel}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </article>
                    ))}
                </MobilReiter>
            </div>
        </section>
    );
}
