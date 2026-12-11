/**
 * InfraOne Central: schematische Grafiken (S2027-B, 10.12.2026).
 *
 * Bewusst KEINE nachgebauten Bildschirmansichten: Die Grafiken sind im Designsystem der Website
 * gezeichnet (Tokens, hell und dunkel) und tragen sichtbar «Schematische Darstellung». Sobald echte
 * Bilder aus einem Demo-Mandanten vorliegen, ersetzt sie <Bildplatz> (siehe bilder.ts).
 */
import type { LucideIcon } from 'lucide-react';
import {
    Bot,
    Boxes,
    Cable,
    Calculator,
    Check,
    FileSignature,
    FileText,
    Mail,
    Package,
    Receipt,
    Users,
    Workflow,
    Briefcase,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ABLAUF, KI_CHAT, PLATTFORM, type SchrittId } from './inhalte';
import css from './central.module.css';

const MODUL_ICONS: Record<string, LucideIcon> = {
    Kunden: Users,
    Produkte: Package,
    Offerten: FileText,
    Aufträge: Briefcase,
    Verträge: FileSignature,
    Rechnungen: Receipt,
    Buchhaltung: Calculator,
    Automatisierung: Workflow,
};

const SCHRITT_ICONS: Record<SchrittId, LucideIcon> = {
    kunde: Users,
    offerte: FileText,
    auftrag: Briefcase,
    vertrag: FileSignature,
    rechnung: Receipt,
    buchhaltung: Calculator,
};

export function SchemaHinweis({ className = '', children = 'Schematische Darstellung' }: { className?: string; children?: string }) {
    return <p className={cn('text-xs font-medium tracking-wide text-text-secondary', className)}>{children}</p>;
}

/** Senkrechte Verbindung mit wanderndem Datenpunkt */
function Verbindung({ rueck = false }: { rueck?: boolean }) {
    // Weg in px (translateY in % bezöge sich auf den 6-px-Punkt selbst): 32 px Linie minus Punkt
    return (
        <span className="relative block h-8 w-px bg-border" aria-hidden="true" style={{ ['--weg' as string]: '26px' }}>
            <span className={cn(css.fluss, rueck && css.flussRueck)} />
        </span>
    );
}

function Knoten({ icon: Icon, titel, text }: { icon: LucideIcon; titel: string; text: string }) {
    return (
        <div className="min-w-0 rounded-2xl border border-border bg-card px-3 py-3 shadow-sm shadow-black/[0.03] sm:flex sm:items-center sm:gap-3 sm:px-3.5">
            <span className="mb-2 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:mb-0 sm:h-9 sm:w-9 sm:rounded-xl" aria-hidden="true">
                <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </span>
            <span className="block min-w-0">
                <span className="block text-sm font-semibold leading-tight text-text-primary">{titel}</span>
                <span className="mt-0.5 block text-xs leading-snug text-text-secondary">{text}</span>
            </span>
        </div>
    );
}

/**
 * Die Drehscheibe: oben wer damit arbeitet, in der Mitte Central mit seinen Modulen,
 * unten womit es verbunden ist. Senkrecht aufgebaut, damit sie in der schmalen
 * Hero-Spalte und bei 375 px gleich lesbar bleibt.
 */
export function Drehscheibe({ className = '' }: { className?: string }) {
    const [team, ki] = PLATTFORM.zugaenge.eintraege;
    const [m365, extern] = PLATTFORM.verbindungen.eintraege;
    return (
        <figure className={cn('relative', className)} aria-labelledby="drehscheibe-text">
            {/* Text für Screenreader und Suchmaschinen: was die Grafik zeigt */}
            <figcaption id="drehscheibe-text" className="sr-only">
                Schema: Ihr Team und der KI-Assistent arbeiten in InfraOne Central. Central vereint {PLATTFORM.kern.module.join(', ')} und ist mit Microsoft 365 sowie über Schnittstellen mit externen Systemen verbunden.
            </figcaption>
            <div aria-hidden="true">
                <p className="mb-2 text-center text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-text-secondary">{PLATTFORM.zugaenge.titel}</p>
                <div className="grid grid-cols-2 gap-3">
                    <Knoten icon={Users} titel={team.titel} text={team.text} />
                    <Knoten icon={Bot} titel={ki.titel} text={ki.text} />
                </div>
                <div className="grid grid-cols-2">
                    <span className="flex justify-center">
                        <Verbindung />
                    </span>
                    <span className="flex justify-center">
                        <Verbindung />
                    </span>
                </div>

                {/* Kern */}
                <div className="relative rounded-3xl border border-primary/40 bg-card p-4 sm:p-5 shadow-[0_18px_50px_-20px_color-mix(in_oklab,var(--primary)_45%,transparent)]">
                    <div className="absolute inset-0 rounded-3xl bg-[radial-gradient(120%_80%_at_50%_0%,color-mix(in_oklab,var(--primary)_9%,transparent),transparent_70%)]" />
                    <div className="relative flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                            <Boxes className="h-5 w-5" />
                        </span>
                        <span>
                            <span className="block text-base font-bold leading-tight tracking-tight text-text-primary">{PLATTFORM.kern.titel}</span>
                            <span className="block text-xs text-text-secondary">{PLATTFORM.kern.untertitel}</span>
                        </span>
                    </div>
                    <ul className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                        {PLATTFORM.kern.module.map((m) => {
                            const Icon = MODUL_ICONS[m] ?? Boxes;
                            return (
                                <li key={m} className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background/70 px-2.5 py-2 text-[0.8rem] font-medium text-text-primary">
                                    <Icon className="h-4 w-4 flex-shrink-0 text-primary" />
                                    <span className="truncate">{m}</span>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                <div className="grid grid-cols-2">
                    <span className="flex justify-center">
                        <Verbindung rueck />
                    </span>
                    <span className="flex justify-center">
                        <Verbindung rueck />
                    </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <Knoten icon={Mail} titel={m365.titel} text={m365.text} />
                    <Knoten icon={Cable} titel={extern.titel} text={extern.text} />
                </div>
                <p className="mt-2 text-center text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-text-secondary">{PLATTFORM.verbindungen.titel}</p>
            </div>
            <SchemaHinweis className="mt-4 text-center" />
        </figure>
    );
}

/**
 * Vorgangskette: sechs Schritte. Handy: senkrechte Zeitleiste (wie eine App-Liste),
 * ab lg: waagrecht mit durchgehender Linie.
 */
export function Vorgangskette() {
    return (
        <ol className="relative grid gap-0 lg:grid-cols-6 lg:gap-6">
            {/* durchgehende Linie: Handy senkrecht links, Desktop waagrecht durch die Knoten */}
            <span className="absolute left-[1.375rem] top-3 bottom-3 w-px bg-border lg:hidden" aria-hidden="true" />
            {ABLAUF.map((s, i) => {
                const Icon = SCHRITT_ICONS[s.id];
                return (
                    <li key={s.id} className="relative flex gap-4 pb-7 last:pb-0 lg:flex-col lg:gap-0 lg:pb-0">
                        {/* Desktop: Linie vom Knoten bis zum nächsten Schritt (über den Spaltenabstand hinweg) */}
                        {i < ABLAUF.length - 1 && <span className="absolute hidden lg:block left-[3.25rem] -right-4 top-[1.375rem] h-px bg-border" aria-hidden="true" />}
                        <span
                            className={cn(
                                'relative z-10 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-primary/40 bg-card text-primary',
                                css.schrittPuls,
                            )}
                            style={{ animationDelay: `${i * 1.5}s` }}
                            aria-hidden="true"
                        >
                            <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 pt-1.5 lg:mt-5 lg:pt-0">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary-hover dark:text-primary">Schritt {i + 1}</p>
                            <h3 className="mt-1 text-lg font-bold leading-snug text-text-primary">{s.titel}</h3>
                            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-text-secondary">{s.text}</p>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

/** Chatfenster als Beispiel: klar als Schema gestaltet (Website-Stil, Hinweis darunter) */
export function ChatBeispiel() {
    return (
        <figure className="min-w-0">
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_60px_-28px_rgba(0,0,0,0.35)]">
                <div className="flex items-center gap-3 border-b border-border bg-surface/70 px-5 py-3.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/12 text-primary" aria-hidden="true">
                        <Bot className="h-[18px] w-[18px]" />
                    </span>
                    <p className="text-sm font-semibold text-text-primary">{KI_CHAT.kopf}</p>
                    <span className="ml-auto text-xs text-text-secondary">Beispiel</span>
                </div>
                <div className="space-y-4 p-5 sm:p-6">
                    <div className="flex justify-end">
                        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-[0.95rem] leading-relaxed text-white">
                            <span className="sr-only">Sie: </span>
                            {KI_CHAT.frage}
                        </p>
                    </div>
                    <div className={cn('flex gap-3', css.einblenden)} style={{ animationDelay: '0.4s' }}>
                        <span className="mt-1 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary" aria-hidden="true">
                            <Bot className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 max-w-[88%] space-y-3">
                            <p className="rounded-2xl rounded-tl-md bg-surface px-4 py-3 text-[0.95rem] leading-relaxed text-text-primary">
                                <span className="sr-only">KI-Assistent: </span>
                                {KI_CHAT.antwort}
                            </p>
                            {/* Ergebnis als schematischer Beleg */}
                            <div role="group" className="rounded-2xl border border-border bg-background p-4" aria-label="Ergebnis: Offerte als Entwurf">
                                <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                                    <p className="text-sm font-semibold text-text-primary">{KI_CHAT.beleg.titel}</p>
                                </div>
                                <ul className="mt-3 space-y-1.5">
                                    {KI_CHAT.beleg.zeilen.map((z) => (
                                        <li key={z} className="flex items-center gap-2 text-sm text-text-secondary">
                                            <Check className="h-3.5 w-3.5 flex-shrink-0 text-primary" aria-hidden="true" />
                                            {z}
                                        </li>
                                    ))}
                                </ul>
                                <p className="mt-4 inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">{KI_CHAT.status}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <figcaption>
                <SchemaHinweis className="mt-3">{KI_CHAT.hinweis}</SchemaHinweis>
            </figcaption>
        </figure>
    );
}
