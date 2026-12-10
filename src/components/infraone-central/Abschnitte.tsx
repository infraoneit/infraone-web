/**
 * InfraOne Central: Abschnitte der Produktseite (S2027-B, 10.12.2026).
 * Serverkomponenten; einzig das Formular (DemoAnfrage.tsx) läuft im Browser.
 * Texte ausschliesslich aus inhalte.ts.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowDown,
    ArrowRight,
    Bot,
    Cable,
    Calculator,
    Check,
    ChevronDown,
    CircleCheck,
    Database,
    FileSignature,
    FileText,
    Mail,
    Package,
    Phone,
    Receipt,
    SlidersHorizontal,
    Users,
    Workflow,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import {
    ABLAUF_INTRO,
    ABLAUF_TITEL,
    ANKER,
    DEMO,
    EINFUEHRUNG,
    EINFUEHRUNG_TITEL,
    FAQ,
    FUNKTIONEN,
    FUNKTIONEN_INTRO,
    FUNKTIONEN_TITEL,
    HERO,
    KI_INTRO,
    KI_REGELN,
    KI_SCHRITTE,
    KI_TITEL,
    PLATTFORM_INTRO,
    PLATTFORM_PUNKTE,
    PLATTFORM_TITEL,
    QUERVERWEISE,
    STAND,
    STAND_TITEL,
    type FunktionIcon,
} from './inhalte';
import { ChatBeispiel, Drehscheibe, Vorgangskette } from './Grafiken';
import { Bildplatz } from './Bildplatz';
import { DemoFormular } from './DemoAnfrage';
import { CENTRAL_KRUMEN } from './schema';

/** Weiche Trennstelle für das lange Wort (sonst bricht es bei 375 px an beliebiger Stelle) */
function trennbar(text: string) {
    return text.replace('Geschäftsprozessautomatisierung', 'Geschäftsprozess\u00ADautomatisierung');
}

const LINK = 'font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2';

/* ------------------------------------------------------------------ */
/* Gemeinsame Bausteine                                                 */
/* ------------------------------------------------------------------ */

function Ueberzeile({ children }: { children: ReactNode }) {
    return (
        <p className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary">
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            {children}
        </p>
    );
}

function Abschnitt({
    id,
    titel,
    intro,
    ueberzeile,
    hintergrund = 'background',
    children,
    className = '',
}: {
    id?: string;
    titel: string;
    intro?: ReactNode;
    ueberzeile?: string;
    hintergrund?: 'background' | 'surface';
    children: ReactNode;
    className?: string;
}) {
    const titelId = id ? `${id}-titel` : undefined;
    return (
        <section id={id} aria-labelledby={titelId} className={cn('scroll-mt-24 py-14 sm:py-16 lg:py-24', hintergrund === 'surface' ? 'bg-surface' : 'bg-background', className)}>
            <div className="container mx-auto px-4">
                <div className="mb-9 lg:mb-12">
                    {ueberzeile && <Ueberzeile>{ueberzeile}</Ueberzeile>}
                    <h2 id={titelId} className={cn('text-[1.9rem] leading-tight sm:text-4xl font-bold tracking-tight text-text-primary text-balance', ueberzeile && 'mt-3')}>
                        {titel}
                    </h2>
                    {intro && <div className="mt-4 max-w-3xl text-lg leading-relaxed text-text-secondary">{intro}</div>}
                </div>
                {children}
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                 */
/* ------------------------------------------------------------------ */

function Brotkrumen() {
    return (
        <nav aria-label="Brotkrumen" className="text-sm text-text-secondary">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 leading-6">
                {CENTRAL_KRUMEN.map((k, i) => {
                    const letzte = i === CENTRAL_KRUMEN.length - 1;
                    const pfad = k.url.replace('https://infraone.ch', '') || '/';
                    return (
                        <li key={k.url} className="inline-flex items-center gap-2">
                            {letzte ? (
                                <span aria-current="page" className="font-medium text-text-primary">
                                    {k.name}
                                </span>
                            ) : (
                                <>
                                    {/* prefetch aus: /produkte entsteht in Sitzung A; bis zur Zusammenführung kein 404 beim Vorladen */}
                                    <Link href={pfad} prefetch={false} className="hover:text-text-primary hover:underline underline-offset-4">
                                        {k.name}
                                    </Link>
                                    <span aria-hidden="true">/</span>
                                </>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

export function Hero() {
    return (
        <section className="relative overflow-clip pb-14 pt-6 sm:pt-8 lg:pb-20 lg:pt-10">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute inset-0 bg-gradient-to-b from-surface/70 via-background to-background" />
                <div className="absolute -top-56 right-[-15%] h-[52rem] w-[52rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_13%,transparent),transparent)]" />
            </div>
            <div className="container relative mx-auto px-4">
                <Brotkrumen />
                <div className="mt-8 grid gap-12 lg:mt-12 lg:grid-cols-12 lg:items-center lg:gap-14">
                    <div className="lg:col-span-7">
                        <Ueberzeile>{HERO.ueberzeile}</Ueberzeile>
                        <h1 className="mt-4 text-[2.15rem] font-bold leading-[1.06] tracking-[-0.03em] text-text-primary text-balance sm:text-5xl lg:text-[3.4rem]">
                            {HERO.h1}
                        </h1>
                        <p className="mt-5 max-w-[40rem] text-lg leading-relaxed text-text-secondary md:text-xl">{HERO.lead}</p>
                        <p className="mt-4 flex max-w-[40rem] items-start gap-2.5 text-base font-medium text-text-primary">
                            <Bot className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                            {HERO.kiZeile}
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
                            {/* Sprungziele auf derselben Seite als natives <a> (Skill-Regel: kein Next-Link für Hash-CTAs) */}
                            <Button variant="primary" size="lg" className="px-7" asChild>
                                <a href={`#${ANKER.demo}`} data-cta="central-demo-hero">
                                    {HERO.knopfDemo}
                                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                                </a>
                            </Button>
                            <Button variant="secondary" size="lg" className="px-7" asChild>
                                <a href={`#${ANKER.ablauf}`}>
                                    {HERO.knopfAblauf}
                                    <ArrowDown className="h-5 w-5" aria-hidden="true" />
                                </a>
                            </Button>
                        </div>
                        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm font-medium text-text-secondary">
                            {HERO.fakten.map((f) => (
                                <li key={f} className="inline-flex items-center gap-2">
                                    <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                                    {f}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="min-w-0 lg:col-span-5">
                        <Bildplatz platz="plattform" prioritaet>
                            <Drehscheibe />
                        </Bildplatz>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Plattform: drei Kernaussagen zur Drehscheibe                         */
/* ------------------------------------------------------------------ */

const PLATTFORM_ICONS: LucideIcon[] = [Database, Mail, Cable];

export function Plattform() {
    return (
        <Abschnitt id={ANKER.plattform} titel={PLATTFORM_TITEL} intro={<p>{PLATTFORM_INTRO}</p>} hintergrund="surface">
            <ul className="grid overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-3">
                {PLATTFORM_PUNKTE.map((p, i) => {
                    const Icon = PLATTFORM_ICONS[i];
                    return (
                        <li key={p.titel} className={cn('flex gap-4 p-5 sm:p-6 md:block lg:p-8', i > 0 && 'border-t border-border md:border-l md:border-t-0')}>
                            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary md:mb-4 md:h-11 md:w-11" aria-hidden="true">
                                <Icon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-text-primary">{p.titel}</h3>
                                <p className="mt-1.5 leading-relaxed text-text-secondary md:mt-2">{p.text}</p>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </Abschnitt>
    );
}

/* ------------------------------------------------------------------ */
/* Ablauf                                                               */
/* ------------------------------------------------------------------ */

export function Ablauf() {
    return (
        <Abschnitt id={ANKER.ablauf} ueberzeile="So funktioniert es" titel={ABLAUF_TITEL} intro={<p>{ABLAUF_INTRO}</p>}>
            <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 lg:px-8 lg:py-10">
                <Vorgangskette />
            </div>
            <p className="mt-4 text-xs font-medium tracking-wide text-text-secondary">Schematische Darstellung eines typischen Vorgangs</p>
        </Abschnitt>
    );
}

/* ------------------------------------------------------------------ */
/* KI-Assistent                                                         */
/* ------------------------------------------------------------------ */

export function KiAssistent() {
    return (
        <Abschnitt id={ANKER.ki} ueberzeile="Integrierter KI-Assistent" titel={KI_TITEL} intro={<p>{KI_INTRO}</p>} hintergrund="surface">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
                <div className="min-w-0 lg:col-span-6">
                    <Bildplatz platz="ki-chat">
                        <ChatBeispiel />
                    </Bildplatz>
                </div>
                <div className="min-w-0 lg:col-span-6">
                    <ol className="space-y-3">
                        {KI_SCHRITTE.map((s, i) => (
                            <li key={s.titel} className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
                                <span
                                    className={cn(
                                        'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold',
                                        s.wer === 'KI' ? 'bg-primary/12 text-primary' : 'bg-primary text-white',
                                    )}
                                    aria-hidden="true"
                                >
                                    {i + 1}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary-hover dark:text-primary">{s.wer === 'KI' ? 'KI-Assistent' : 'Sie'}</p>
                                    <h3 className="mt-0.5 font-bold text-text-primary">{s.titel}</h3>
                                    <p className="mt-1 leading-relaxed text-text-secondary">{s.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-8 grid gap-6 sm:grid-cols-2">
                        {KI_REGELN.map((r, i) => {
                            const Icon = i === 0 ? CircleCheck : SlidersHorizontal;
                            return (
                                <div key={r.titel}>
                                    <h3 className="flex items-center gap-2 font-bold text-text-primary">
                                        <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                                        {r.titel}
                                    </h3>
                                    <p className="mt-2 leading-relaxed text-text-secondary">{r.text}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </Abschnitt>
    );
}

/* ------------------------------------------------------------------ */
/* Funktionen: gruppierte Liste statt Kartenwand                        */
/* ------------------------------------------------------------------ */

const FUNKTION_ICONS: Record<FunktionIcon, LucideIcon> = {
    kunden: Users,
    offerten: FileText,
    produkte: Package,
    vertraege: FileSignature,
    automatisierung: Workflow,
    rechnungen: Receipt,
    buchhaltung: Calculator,
    microsoft: Mail,
    schnittstellen: Cable,
    ki: Bot,
};

export function Funktionen() {
    return (
        <Abschnitt id={ANKER.funktionen} titel={FUNKTIONEN_TITEL} intro={<p>{FUNKTIONEN_INTRO}</p>}>
            <div className="grid gap-5 md:grid-cols-2">
                {FUNKTIONEN.map((g) => (
                    <section key={g.titel} aria-labelledby={`fg-${g.titel}`} className="overflow-hidden rounded-3xl border border-border bg-card">
                        <h3 id={`fg-${g.titel}`} className="border-b border-border bg-surface/60 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-text-secondary">
                            {g.titel}
                        </h3>
                        <ul className="divide-y divide-border">
                            {g.funktionen.map((f) => {
                                const Icon = FUNKTION_ICONS[f.icon];
                                return (
                                    <li key={f.titel} className="flex items-start gap-4 px-5 py-4">
                                        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
                                            <Icon className="h-5 w-5" />
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block font-semibold text-text-primary">{trennbar(f.titel)}</span>
                                            <span className="mt-0.5 block text-[0.95rem] leading-relaxed text-text-secondary">{f.text}</span>
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
            </div>
        </Abschnitt>
    );
}

/* ------------------------------------------------------------------ */
/* Stand und Einführung                                                 */
/* ------------------------------------------------------------------ */

export function Stand() {
    return (
        <Abschnitt id={ANKER.stand} titel={STAND_TITEL} hintergrund="surface">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
                <div className="space-y-6 lg:col-span-6">
                    {STAND.map((s) => (
                        <div key={s.titel} className="flex gap-4">
                            <CircleCheck className="mt-0.5 h-6 w-6 flex-shrink-0 text-primary" aria-hidden="true" />
                            <div>
                                <h3 className="text-lg font-bold text-text-primary">{s.titel}</h3>
                                <p className="mt-1.5 text-lg leading-relaxed text-text-secondary">{s.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="lg:col-span-6">
                    <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
                        <h3 className="text-xl font-bold text-text-primary">{EINFUEHRUNG_TITEL}</h3>
                        <ol className="mt-6 space-y-5">
                            {EINFUEHRUNG.map((e, i) => (
                                <li key={e.titel} className="flex gap-4">
                                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white" aria-hidden="true">
                                        {i + 1}
                                    </span>
                                    <div>
                                        <p className="font-semibold text-text-primary">
                                            <span className="sr-only">Schritt {i + 1}: </span>
                                            {e.titel}
                                        </p>
                                        <p className="mt-1 leading-relaxed text-text-secondary">{e.text}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <Button variant="primary" size="lg" className="mt-8 w-full px-7 sm:w-auto" asChild>
                            <a href={`#${ANKER.demo}`} data-cta="central-demo-stand">
                                {HERO.knopfDemo}
                                <ArrowRight className="h-5 w-5" aria-hidden="true" />
                            </a>
                        </Button>
                    </div>
                </div>
            </div>
        </Abschnitt>
    );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                  */
/* ------------------------------------------------------------------ */

export function Fragen() {
    return (
        <Abschnitt id={ANKER.faq} titel="Häufige Fragen zu InfraOne Central">
            <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
                {FAQ.map((f) => (
                    <details key={f.frage} className="group">
                        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-text-primary hover:bg-surface/50 sm:px-6 [&::-webkit-details-marker]:hidden">
                            <h3 className="text-base sm:text-lg">{f.frage}</h3>
                            <ChevronDown className="h-5 w-5 flex-shrink-0 text-text-secondary transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                        </summary>
                        <p className="max-w-4xl px-5 pb-5 leading-relaxed text-text-secondary sm:px-6">{f.antwort}</p>
                    </details>
                ))}
            </div>
        </Abschnitt>
    );
}

/* ------------------------------------------------------------------ */
/* Demo-Anfrage                                                         */
/* ------------------------------------------------------------------ */

export function Demo() {
    return (
        <section id={ANKER.demo} aria-labelledby="demo-titel" className="scroll-mt-24 bg-surface py-14 sm:py-16 lg:py-24">
            <div className="container mx-auto px-4">
                <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
                    <div className="lg:col-span-5">
                        <Ueberzeile>{DEMO.ueberzeile}</Ueberzeile>
                        <h2 id="demo-titel" className="mt-3 text-[1.9rem] font-bold leading-tight tracking-tight text-text-primary text-balance sm:text-4xl">
                            {DEMO.titel}
                        </h2>
                        <p className="mt-4 text-lg leading-relaxed text-text-secondary">{DEMO.lead}</p>
                        <ul className="mt-6 space-y-2.5">
                            {DEMO.punkte.map((p) => (
                                <li key={p} className="flex items-center gap-2.5 font-medium text-text-primary">
                                    <Check className="h-5 w-5 text-primary" aria-hidden="true" />
                                    {p}
                                </li>
                            ))}
                        </ul>
                        <p className="mt-8 text-text-secondary">
                            {DEMO.telefonText}{' '}
                            <a href={DEMO.telefonHref} className={cn(LINK, 'inline-flex items-center gap-1.5 whitespace-nowrap')}>
                                <Phone className="h-4 w-4" aria-hidden="true" />
                                {DEMO.telefon}
                            </a>
                        </p>
                    </div>
                    <div className="min-w-0 lg:col-span-7">
                        <div className="rounded-3xl border border-border bg-card p-6 md:p-8" aria-live="polite">
                            <DemoFormular />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Querverweise                                                         */
/* ------------------------------------------------------------------ */

export function Querverweise() {
    return (
        <section aria-labelledby="passt-dazu" className="bg-background py-14 lg:py-20">
            <div className="container mx-auto px-4">
                <h2 id="passt-dazu" className="text-2xl font-bold tracking-tight text-text-primary">
                    Passt dazu
                </h2>
                <ul className="mt-6 grid gap-4 md:grid-cols-3">
                    {QUERVERWEISE.map((q) => (
                        <li key={q.href}>
                            <Link href={q.href} className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/50">
                                <span className="min-w-0">
                                    <span className="block font-semibold text-text-primary group-hover:text-primary">{q.titel}</span>
                                    <span className="mt-1 block text-sm leading-relaxed text-text-secondary">{q.text}</span>
                                </span>
                                <ArrowRight className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
