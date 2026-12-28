/**
 * Preisdarstellung KI-Telefonassistent (AUFTRAG-110) — alle Werte aus
 * src/lib/ki-telefonassistent-preise.ts. Solange PREISE_FREIGEGEBEN = false,
 * zeigt jede Preisdarstellung das Entwurfsband (seit AUFTRAG-113 freigegeben).
 * AUFTRAG-113: Merkmale mit Zusatz «(in Entwicklung, kommt bald)» erscheinen mit Badge.
 * [31.10.2026] AUFTRAG-114: Knopf der Paketkarten «Anfragen» → Formular auf derselben Seite
 * (#anfrage-<paketid>, das Formular wählt das Paket vor); natives <a> wegen des Hashs.
 */
import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, FilePenLine } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    ABO_TEXT,
    abPreis,
    chf,
    EINRICHTUNG_EINMALIG,
    ENTWURF_HINWEIS,
    IN_ALLEN_PAKETEN,
    JAHR_LAUFZEIT_HINWEIS,
    jahresPreis,
    LAUFZEIT_HINWEIS,
    MWST_HINWEIS,
    PAKETE,
    paketJahrText,
    paketPreisText,
    PREIS_ZUSATZMINUTE,
    PREISE_FREIGEGEBEN,
    WAEHRUNG,
    type KiPaket,
} from '@/lib/ki-telefonassistent-preise';
import { KI_PREISE_PFAD } from './seiten';
import { ANFRAGE_ID, ANFRAGE_TEXTE } from '@/lib/ki-anfrage';
import { MitHinweis } from './InEntwicklung';
import { MobilReiter } from '@/components/mobil/MobilReiter';
import { registrierenHref, type AboSchluessel } from '@/lib/onecall-adressen';
import { REGISTRIERUNG_AKTIV } from '@/lib/onecall-registrierung';
import styles from './preise.module.css';

/** Sichtbares Band «Entwurf, Preise noch nicht freigegeben» (nur solange nicht freigegeben) */
export function EntwurfsBand({ className = '', detail = true }: { className?: string; detail?: boolean }) {
    if (PREISE_FREIGEGEBEN) return null;
    return (
        <div
            role="note"
            data-entwurf="preise"
            className={cn(
                'flex items-start gap-3 rounded-xl border-2 border-dashed border-amber-500/70 bg-amber-400/10 px-4 py-3 text-amber-900 dark:text-amber-200',
                className,
            )}
        >
            <FilePenLine className="w-5 h-5 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
                <strong className="font-bold">{ENTWURF_HINWEIS}.</strong>
                {detail && ' Die Beträge sind ein Entwurf und können sich bis zur Freigabe ändern. Verbindlich ist erst Ihre Offerte.'}
            </p>
        </div>
    );
}

/** Monats- und Jahresfassung in derselben Rasterzelle, der Umschalter zeigt eine davon (preise.module.css) */
function JeAbo({ monat, jahr, className }: { monat: ReactNode; jahr: ReactNode; className?: string }) {
    return (
        <span className={cn(styles.variante, className)}>
            <span data-abo="monat">{monat}</span>
            <span data-abo="jahr">{jahr}</span>
        </span>
    );
}

/** «Monatlich | Jährlich, 15 % günstiger». Wirkt auf alles im umgebenden Element mit `styles.bereich`. */
function AboSchalter({ name, className }: { /** eindeutig je Seite */ name: string; className?: string }) {
    const segment =
        'flex min-h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-[0.9375rem] font-semibold text-text-secondary transition-colors hover:text-text-primary has-[:checked]:bg-card has-[:checked]:text-text-primary has-[:checked]:shadow-sm has-[:checked]:ring-1 has-[:checked]:ring-border has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary max-sm:px-2.5';
    return (
        <fieldset data-abo-schalter="" className={cn('min-w-0', className)}>
            <legend className="sr-only">Abo</legend>
            <div className="inline-grid grid-cols-[auto_auto] gap-1 rounded-xl bg-surface p-1 ring-1 ring-inset ring-border max-sm:grid max-sm:grid-cols-[2fr_3fr]">
                <label className={segment}>
                    <input type="radio" name={name} value="monat" defaultChecked className="sr-only" />
                    {ABO_TEXT.monat}
                </label>
                <label className={segment}>
                    <input type="radio" name={name} value="jahr" className="sr-only" />
                    {ABO_TEXT.jahr}
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-text-primary">{ABO_TEXT.vorteil}</span>
                </label>
            </div>
            <JeAbo className="mt-2 text-sm text-text-secondary" monat={`Monatsabo: ${LAUFZEIT_HINWEIS}.`} jahr={`Jahresabo: ${JAHR_LAUFZEIT_HINWEIS}.`} />
        </fieldset>
    );
}

const PAKET_KNOPF =
    'mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary max-md:mt-4';

/** Ein Knopf je Karte: ins Konto (Paket und Abo sind dort vorgewählt), ohne Registrierung und für Enterprise zur Anfrage */
function PaketKnopf({ paket }: { paket: KiPaket }) {
    const klasse = cn(PAKET_KNOPF, paket.empfohlen ? 'bg-primary text-white hover:bg-primary-hover' : 'border-2 border-border bg-card text-text-primary hover:border-primary');
    if (REGISTRIERUNG_AKTIV && paket.preisMonat !== null) {
        const link = (abo: AboSchluessel) => (
            <a href={registrierenHref({ paket: paket.id, abo })} data-paket-start={`${paket.id}-${abo}`} aria-label={`Jetzt starten: ${paket.name}, ${abo === 'jahr' ? 'Jahresabo' : 'Monatsabo'}`} className={klasse}>
                Jetzt starten
                <ArrowRight className="size-5" aria-hidden="true" />
            </a>
        );
        return <JeAbo monat={link('monat')} jahr={link('jahr')} />;
    }
    // natives <a> wegen des Hashs; das Formular wählt Paket und Abo vor
    const anfrage = (jahr: boolean) => (
        <a
            href={`#${ANFRAGE_ID}-${paket.id}${jahr ? '-jahr' : ''}`}
            data-paket-anfrage={paket.id}
            aria-label={`${ANFRAGE_TEXTE.paketKnopf}: Paket ${paket.name}${jahr ? ', Jahresabo' : ''}`}
            className={klasse}
        >
            {ANFRAGE_TEXTE.paketKnopf}
            <ArrowRight className="size-5" aria-hidden="true" />
        </a>
    );
    return paket.preisMonat === null ? anfrage(false) : <JeAbo monat={anfrage(false)} jahr={anfrage(true)} />;
}

/**
 * Paketkarten (vier Pakete) mit Umschalter für Monats- und Jahresabo.
 * Auf dem Handy Reiter (ein Paket je Reiter); der Preis steht im Reiter selbst (`zusatz`), so sind alle Preise ohne
 * Antippen sichtbar. Name und Badge «Empfehlung» stehen dort im Reiter, in der Karte nur für Hilfstechnik bzw. ausgeblendet.
 * [28.12.2026] Aufgeräumt: ein Satz, grosser Preis, ein Knopf, darunter die Leistungen.
 */
export function PaketKarten() {
    return (
        <div className={styles.bereich}>
            <AboSchalter name="abo-pakete" className="mb-8 max-md:mb-5" />
            <MobilReiter
                name="pakete"
                label="Pakete"
                rasterKlasse="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch max-md:grid-cols-1!"
                eintraege={PAKETE.map((p) => ({
                    id: p.id,
                    label: p.name,
                    zusatz: p.preisMonat !== null ? <JeAbo monat={`${paketPreisText(p)} / Mt.`} jahr={`${paketJahrText(p)} / Mt.`} /> : paketPreisText(p),
                    badge: p.empfohlen ? 'Empfehlung' : undefined,
                }))}
            >
                {PAKETE.map((p) => (
                    <article
                        key={p.id}
                        id={`paket-${p.id}`}
                        className={cn('relative h-full flex flex-col rounded-2xl border bg-card p-6 scroll-mt-24 max-md:p-5', p.empfohlen ? 'border-primary shadow-[0_18px_40px_-28px_rgba(61,150,70,0.8)]' : 'border-border')}
                    >
                        {p.empfohlen && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white max-md:hidden">Empfehlung</span>}
                        <h3 className="text-xl font-bold text-text-primary max-md:sr-only">{p.name}</h3>
                        <p className="mt-2 text-sm text-text-secondary leading-relaxed min-h-[4.25rem] max-md:mt-0 max-md:min-h-0">{p.fuerWen}</p>
                        <p className="mt-4 max-md:mt-3">
                            {p.preisMonat === null ? (
                                <span className="text-[2rem] font-bold leading-tight tracking-tight text-text-primary">Auf Anfrage</span>
                            ) : (
                                <JeAbo className="text-4xl font-bold leading-tight tracking-tight text-text-primary tabular-nums xl:text-[2rem] 2xl:text-4xl" monat={paketPreisText(p)} jahr={paketJahrText(p)} />
                            )}
                        </p>
                        <p className="mt-1 text-sm leading-snug text-text-secondary">
                            {p.preisMonat === null ? (
                                <>
                                    Offerte nach Ihren
                                    <br className="max-md:hidden" /> Anforderungen
                                </>
                            ) : (
                                <>
                                    <span className="block">pro Monat, {MWST_HINWEIS}</span>
                                    <JeAbo monat={LAUFZEIT_HINWEIS} jahr={`${WAEHRUNG} ${chf(jahresPreis(p.preisMonat).jahr)} im Jahr`} />
                                </>
                            )}
                        </p>
                        <PaketKnopf paket={p} />
                        <ul className="mt-6 space-y-2.5 border-t border-border pt-5 max-md:mt-5 max-md:pt-4">
                            {p.merkmale.map((m) => (
                                <li key={m} className="flex gap-2.5 text-sm text-text-primary leading-snug">
                                    <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" aria-hidden="true" />
                                    <span>
                                        <MitHinweis text={m} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </article>
                ))}
            </MobilReiter>
        </div>
    );
}

/** Enthalten in allen Paketen + Einrichtung + Zusatzminuten */
export function PreisDetails() {
    return (
        <div className="grid lg:grid-cols-3 gap-5 max-md:gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6 lg:p-8 max-md:p-5">
                <h3 className="text-xl font-bold text-text-primary mb-5 max-md:mb-3 max-md:text-lg">In jedem Paket enthalten</h3>
                <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3 max-md:gap-y-2">
                    {IN_ALLEN_PAKETEN.map((m) => (
                        <li key={m} className="flex gap-2.5 text-text-secondary leading-relaxed max-md:text-[0.9375rem]">
                            <Check className="w-5 h-5 mt-0.5 flex-shrink-0 text-primary" aria-hidden="true" />
                            {m}
                        </li>
                    ))}
                </ul>
            </div>
            <dl className="rounded-2xl border border-border bg-card divide-y divide-border">
                <div className="p-6 max-md:p-5">
                    <dt className="text-sm font-semibold text-text-secondary">Einrichtung, einmalig</dt>
                    <dd className="mt-1 text-2xl font-bold text-text-primary">
                        {WAEHRUNG} {chf(EINRICHTUNG_EINMALIG)}
                        <span className="ml-2 text-sm font-medium text-text-secondary">{MWST_HINWEIS}</span>
                    </dd>
                    <dd className="mt-1 text-sm text-text-secondary">Website-Scan, Wissen prüfen, Begrüssung, Rufumleitung oder Nummer.</dd>
                </div>
                <div className="p-6 max-md:p-5">
                    <dt className="text-sm font-semibold text-text-secondary">Zusätzliche Gesprächsminute</dt>
                    <dd className="mt-1 text-2xl font-bold text-text-primary">
                        {WAEHRUNG} {chf(PREIS_ZUSATZMINUTE)}
                        <span className="ml-2 text-sm font-medium text-text-secondary">{MWST_HINWEIS}</span>
                    </dd>
                    <dd className="mt-1 text-sm text-text-secondary">Nur, wenn die Minuten Ihres Pakets aufgebraucht sind.</dd>
                </div>
            </dl>
        </div>
    );
}

/** Preis-Teaser für die Hub-Seite (mit Entwurfsband), Umschalter wie auf der Preisseite */
export function PreisTeaser() {
    return (
        <div className={cn(styles.bereich, 'rounded-3xl border border-border bg-card p-6 md:p-10 max-md:p-5')}>
            <EntwurfsBand className="mb-8" />
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center max-md:gap-6">
                <div className="lg:col-span-5">
                    <AboSchalter name="abo-teaser" />
                    <p className="mt-5 text-4xl md:text-5xl font-bold tracking-tight text-text-primary tabular-nums max-md:mt-4">
                        <JeAbo monat={`ab ${WAEHRUNG} ${chf(abPreis())}`} jahr={`ab ${WAEHRUNG} ${chf(jahresPreis(abPreis()).proMonat)}`} />
                    </p>
                    <p className="mt-1 text-text-secondary">pro Monat, {MWST_HINWEIS}</p>
                    <p className="mt-3 text-text-secondary leading-relaxed">
                        Einrichtung einmalig {WAEHRUNG} {chf(EINRICHTUNG_EINMALIG)}.
                    </p>
                    <Link
                        href={KI_PREISE_PFAD}
                        className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 max-md:mt-2"
                    >
                        Alle Pakete und Rechner
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                </div>
                <ul className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
                    {PAKETE.map((p) => (
                        <li key={p.id} className={cn('rounded-2xl border p-4', p.empfohlen ? 'border-primary bg-primary/[0.05]' : 'border-border bg-surface/40')}>
                            <p className="flex items-baseline justify-between gap-3">
                                <span className="font-bold text-text-primary">{p.name}</span>
                                <span className="text-right font-semibold text-text-primary tabular-nums">
                                    {p.preisMonat === null ? (
                                        paketPreisText(p)
                                    ) : (
                                        <JeAbo
                                            monat={
                                                <>
                                                    {paketPreisText(p)}
                                                    <span className="text-xs font-medium text-text-secondary"> / Mt.</span>
                                                </>
                                            }
                                            jahr={
                                                <>
                                                    {paketJahrText(p)}
                                                    <span className="text-xs font-medium text-text-secondary"> / Mt.</span>
                                                </>
                                            }
                                        />
                                    )}
                                </span>
                            </p>
                            <p className="mt-1 text-sm text-text-secondary leading-snug">
                                {p.merkmale.slice(0, 2).map((m, i) => (
                                    <Fragment key={m}>
                                        {i > 0 && ' · '}
                                        <MitHinweis text={m} />
                                    </Fragment>
                                ))}
                            </p>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
