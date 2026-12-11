/**
 * Startseite: Referenzen und Kundenstimmen (claude.txt Abschnitt 14).
 * [11.12.2026] S2027 (Sitzung A). Nur Belegtes: drei der vier Google-Bewertungen (mit Link auf die Bewertung)
 * und drei Websites aus dem Webdesign. Daten: src/lib/referenzen.ts. Erfolgsgeschichten erscheinen auf
 * /referenzen, sobald Kunden sie freigegeben haben.
 * [11.12.2026] S2027-D Handy-Ansicht: unter 768 px zwei Wischreihen (Kundenstimmen, Websites), Sprungziel
 * #referenzen für die Abschnittsleiste. Ab 768 px unverändert.
 */
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Star } from 'lucide-react';
import { Wischreihe } from '@/components/mobil/Wischreihe';
import mobil from '@/components/mobil/mobil.module.css';
import { KUNDENSTIMMEN, STARTSEITE_WEB_REFERENZEN } from '@/lib/referenzen';

export function ReferenzenTeaser() {
    const stimmen = KUNDENSTIMMEN.slice(0, 3);
    return (
        <section id="referenzen" aria-labelledby="referenzen-titel" className={`py-16 lg:py-24 bg-surface border-y border-border max-md:py-12 ${mobil.sprungziel}`}>
            <div className="container mx-auto px-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10 lg:mb-12 max-md:gap-2 max-md:mb-6">
                    <div className="max-w-3xl">
                        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Referenzen</p>
                        <h2 id="referenzen-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                            Was Kunden über uns sagen
                        </h2>
                    </div>
                    <Link href="/referenzen" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4 shrink-0 max-md:min-h-11 max-md:self-start">
                        Alle Referenzen
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>

                <Wischreihe label="Kundenstimmen" rasterKlasse="grid gap-5 md:grid-cols-3">
                    {stimmen.map((t) => (
                        <figure key={t.googleReviewUrl} className="flex flex-col rounded-2xl border border-border bg-card p-6 max-md:p-5">
                            <div className="flex gap-0.5" role="img" aria-label={`${t.rating} von 5 Sternen`}>
                                {Array.from({ length: t.rating }, (_, i) => (
                                    <Star key={i} className="h-4 w-4 fill-primary text-primary" aria-hidden="true" />
                                ))}
                            </div>
                            <blockquote className="mt-3 mb-4 text-sm text-text-primary leading-relaxed line-clamp-5">&laquo;{t.quote}&raquo;</blockquote>
                            <figcaption className="mt-auto pt-4 border-t border-border text-sm max-md:pt-3">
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
                </Wischreihe>

                <h3 className="mt-14 text-xl font-bold text-text-primary max-md:mt-8">Websites von InfraOne</h3>
                <Wischreihe label="Websites von InfraOne" rasterKlasse="mt-5 grid gap-5 sm:grid-cols-3 max-md:mt-4">
                    {STARTSEITE_WEB_REFERENZEN.map((r) => {
                        const inhalt = (
                            <>
                                <div className="overflow-hidden rounded-xl border border-border bg-background">
                                    <Image src={r.bild} alt={r.bildAlt} width={800} height={557} sizes="(max-width: 640px) 100vw, 33vw" className="h-auto w-full" />
                                </div>
                                <p className="mt-3 font-semibold text-text-primary">{r.name}</p>
                                <p className="text-sm text-text-secondary">{r.branche}</p>
                            </>
                        );
                        return r.url ? (
                            <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="group block hover:[&_p:first-of-type]:text-primary">
                                {inhalt}
                            </a>
                        ) : (
                            <div key={r.id}>{inhalt}</div>
                        );
                    })}
                </Wischreihe>
            </div>
        </section>
    );
}
