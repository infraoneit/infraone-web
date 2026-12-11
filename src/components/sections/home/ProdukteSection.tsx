/**
 * Startseite: eigene Produkte (claude.txt Abschnitt 5), deutlich getrennt von den Dienstleistungen.
 * [11.12.2026] S2027 (Sitzung A). OneCall AI und InfraOne Central als grosse Karten mit Ablaufgrafik,
 * Digital Signage als schmale Karte. Daten: src/lib/angebot.ts (Preise aus den Preis-Modulen).
 * Wird auch auf /produkte verwendet (mitUeberschrift=false).
 * [11.12.2026] Inhaberentscheid: Solange InfraOne Central ausgeblendet ist (src/lib/central-sichtbarkeit.ts), zeigt der
 * Abschnitt OneCall AI und Digital Signage als zwei gleich grosse Karten mit Ablaufgrafik (Begründung und verworfene
 * Varianten: S2027-A-strategie-bericht.md, Abschnitt 12). Regel: die ersten zwei sichtbaren Produkte gross, der Rest schmal.
 */
import Link from 'next/link';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AngebotIcon } from '@/components/layout/nav-icons';
import { PRODUKTE, PRODUKTE_PFAD, type Produkt } from '@/lib/angebot';
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';

/** Ablauf als kleine Prozessgrafik: Schritte mit Pfeilen, auf dem Handy umbrechend */
export function Ablauf({ schritte, label }: { schritte: string[]; label: string }) {
    return (
        <ol aria-label={label} className="flex flex-wrap items-center gap-y-2 text-xs font-medium">
            {schritte.map((s, i) => (
                <li key={s} className="flex items-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-text-primary">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">{i + 1}</span>
                        {s}
                    </span>
                    {i < schritte.length - 1 && <ChevronRight className="mx-0.5 h-4 w-4 text-text-secondary" aria-hidden="true" />}
                </li>
            ))}
        </ol>
    );
}

export function ProduktKarte({ produkt, gross }: { produkt: Produkt; gross: boolean }) {
    return (
        <article
            id={produkt.id}
            className={`flex flex-col rounded-2xl border bg-card p-6 lg:p-8 scroll-mt-28 ${gross ? 'border-primary/30 shadow-lg shadow-primary/5' : 'border-border'}`}
        >
            <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <AngebotIcon name={produkt.icon} className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                    <p className="text-sm font-medium text-text-secondary">{produkt.gattung}</p>
                    <h3 className="text-2xl font-bold text-text-primary">
                        {produkt.name}
                        {produkt.badge && (
                            <span className="ml-2 align-middle rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">{produkt.badge}</span>
                        )}
                    </h3>
                </div>
            </div>
            <p className="mt-4 text-base text-text-primary leading-relaxed">{produkt.kurz}</p>
            {gross && (
                <div className="mt-5">
                    <Ablauf schritte={produkt.ablauf} label={`Ablauf ${produkt.name}`} />
                </div>
            )}
            <ul className={`mt-5 grid gap-2 ${gross ? 'sm:grid-cols-2' : ''}`}>
                {produkt.merkmale.slice(0, gross ? 4 : 3).map((m) => (
                    <li key={m} className="flex items-start gap-2 text-sm text-text-secondary">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{m}</span>
                    </li>
                ))}
            </ul>
            <div className="mt-auto pt-6">
            <div className="pt-5 border-t border-border flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-text-secondary">
                    {produkt.preis ? <span className="font-semibold text-text-primary">{produkt.preis}</span> : produkt.stand}
                </p>
                <div className="flex flex-wrap gap-3">
                    <Button variant={gross ? 'primary' : 'outline'} size="sm" asChild>
                        <Link href={produkt.cta.href} data-messpunkt="produkt_cta" data-messpunkt-ziel={produkt.id}>
                            {produkt.cta.label}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </Button>
                    {produkt.nebenCta && gross && (
                        <Link href={produkt.nebenCta.href} className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline underline-offset-4">
                            {produkt.nebenCta.label}
                        </Link>
                    )}
                </div>
            </div>
            </div>
        </article>
    );
}

export function ProdukteSection() {
    const grosse = PRODUKTE.slice(0, 2);
    const schmale = PRODUKTE.slice(2);
    return (
        <section id="produkte" aria-labelledby="produkte-titel" className="py-16 lg:py-24 bg-surface border-y border-border scroll-mt-24">
            <div className="container mx-auto px-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10 lg:mb-12">
                    <div className="max-w-3xl">
                        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Eigene Produkte</p>
                        <h2 id="produkte-titel" className="mt-2 text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary">
                            Software, die wir selbst entwickeln
                        </h2>
                        <p className="mt-4 text-lg text-text-secondary leading-relaxed">
                            {CENTRAL_SICHTBAR
                                ? 'Neben den Dienstleistungen entwickelt InfraOne eigene Produkte für KMU: für Anrufe, für Geschäftsprozesse und für Bildschirme.'
                                : 'Neben den Dienstleistungen entwickelt InfraOne eigene Produkte für KMU: für Anrufe und für Bildschirme.'}
                        </p>
                    </div>
                    <Link href={PRODUKTE_PFAD} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4 shrink-0">
                        Alle Produkte im Überblick
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    {grosse.map((p) => (
                        <ProduktKarte key={p.id} produkt={p} gross />
                    ))}
                </div>
                {schmale.map((p) => (
                    <div key={p.id} className="mt-6">
                        <ProduktKarte produkt={p} gross={false} />
                    </div>
                ))}
            </div>
        </section>
    );
}
