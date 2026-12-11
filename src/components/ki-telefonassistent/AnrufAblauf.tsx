/**
 * Prozessgrafik «So läuft ein Anruf mit OneCall AI» (S2027-C, 10.12.2026; claude.txt Abschnitt 5).
 *
 * Zeigt als echte HTML-Komponente (kein Bild), wie ein eingehender Anruf entgegengenommen, verarbeitet,
 * dokumentiert und bei Bedarf weitergeleitet wird. Jede Stufe beschreibt nur, was das Produkt heute tut;
 * die Belege stehen je Stufe im Feld `beleg` (Quelle im Repo) und im Bericht S2027-C.
 * Was nur in bestimmten Paketen enthalten ist, trägt den Paketnamen aus src/lib/ki-telefonassistent-preise.ts.
 *
 * Von 768 bis 1023 px senkrecht (Knoten links, Linie nach unten), ab 1024 px waagrecht mit Abzweig unter «Verarbeiten».
 * [11.12.2026] S2027-D2: unter 768 px eine Wischreihe (Baustein Wischreihe): die Stufen als Karten nebeneinander, Knoten
 * oben, Linie waagrecht zur nächsten Karte wie ab 1024 px (statt rund 2.5 Bildschirme untereinander). Ab 768 px unverändert.
 * Bewegung: ein Lichtpunkt läuft die Linie entlang (CSS, nur ohne «Bewegung reduzieren»). Server-Komponente.
 */
import type { CSSProperties, ReactNode } from 'react';
import { AudioLines, Check, ClipboardList, Mail, MessageSquareText, PhoneForwarded, PhoneIncoming, Siren, type LucideIcon } from 'lucide-react';
import { Wischreihe } from '@/components/mobil/Wischreihe';
import { cn } from '@/lib/utils';
import { PAKETE } from '@/lib/ki-telefonassistent-preise';
import { PRODUKT } from '@/lib/ki-produkt';
import styles from './AnrufAblauf.module.css';

/** Name des kleinsten Pakets, das ein Merkmal enthält (z. B. «Starter»); null, wenn keines */
export function abPaket(merkmal: string): string | null {
    return PAKETE.find((p) => p.merkmale.some((m) => m.startsWith(merkmal)))?.name ?? null;
}

export interface AnrufStufe {
    id: 'eingang' | 'entgegennehmen' | 'verarbeiten' | 'weiterleiten' | 'dokumentieren';
    /** Kennzeichnung über dem Titel */
    marke: string;
    titel: string;
    text: string;
    /** Quelle im Repo, die belegt, dass das Produkt das heute tut (für Bericht und Prüfskript) */
    beleg: string[];
}

export const ANRUF_STUFEN: AnrufStufe[] = [
    {
        id: 'eingang',
        marke: 'Eingang',
        titel: 'Ein Anruf kommt an',
        text: 'Auf Ihrer bisherigen Nummer, die Sie umleiten: immer, bei besetzt, nach einigen Klingeltönen oder ausserhalb der Öffnungszeiten. Oder auf einer neuen Nummer.',
        beleg: ['so-funktioniert-es/page.tsx: Schritt «Rufumleitung oder Nummer»', 'inhalte/faq.ts: «Kann ich meine Telefonnummer behalten?»'],
    },
    {
        id: 'entgegennehmen',
        marke: '1 · Entgegennehmen',
        titel: `${PRODUKT} nimmt ab`,
        text: 'Rund um die Uhr, mit Ihrer Begrüssung und Ihrem Firmennamen. Auf Schweizerdeutsch, Hochdeutsch oder Englisch, ohne Tastenmenü.',
        beleg: ['ki-telefonassistent-preise.ts: IN_ALLEN_PAKETEN («Antwortet rund um die Uhr», Sprachen)', 'inhalte/funktionen.ts: «Natürliche Gespräche statt Tastenmenü», Beispiel «Eigene Nummer behalten»'],
    },
    {
        id: 'verarbeiten',
        marke: '2 · Verarbeiten',
        titel: 'Versteht, antwortet, fragt nach',
        text: 'Beantwortet Fragen aus Ihrer Website und Ihren Angaben und fragt nach, bis Name, Firma, Anliegen und Rückrufnummer beisammen sind. Weiss er etwas nicht, nimmt er das Anliegen für einen Rückruf auf.',
        beleg: ['inhalte/funktionen.ts: «Name, Firma, Anliegen, Rückrufnummer», «Lernt aus Ihrer Website»', 'funktionen/page.tsx: «Keine Zusagen ausserhalb Ihres Wissens»'],
    },
    {
        id: 'weiterleiten',
        marke: 'Bei Bedarf · Weiterleiten',
        titel: 'Was nicht warten kann, geht weiter',
        text: 'An eine Person, deren Nummer Sie hinterlegen, oder als Notfallmeldung an Ihre Notfallnummer. Wann er weiterleitet und was als Notfall gilt, legen Sie fest.',
        beleg: ['inhalte/funktionen.ts: «Weiterleiten an eine Person», «Notfälle an die Notfallnummer melden»', 'ki-telefonassistent-preise.ts: Paket Business'],
    },
    {
        id: 'dokumentieren',
        marke: '3 · Dokumentieren',
        titel: 'Hält fest und meldet',
        text: 'Nach jedem Gespräch eine Notiz per E-Mail mit Zusammenfassung und Transkript. Das Gespräch wird nicht aufgezeichnet.',
        beleg: ['inhalte/funktionen.ts: «Gesprächsnotiz per E-Mail», «Transkript und Zusammenfassung statt Aufnahme», «SMS-Bestätigung an Anrufende»', 'ki-telefonassistent-preise.ts: Paket Starter'],
    },
];

const ICON: Record<AnrufStufe['id'], LucideIcon> = {
    eingang: PhoneIncoming,
    entgegennehmen: AudioLines,
    verarbeiten: MessageSquareText,
    weiterleiten: PhoneForwarded,
    dokumentieren: ClipboardList,
};

/** Verzögerung des Lichtpunkts je Stufe (Takt 6 s, Laufzeit einer Strecke rund 1.3 s) */
const VERZUG: Record<AnrufStufe['id'], string> = { eingang: '0s', entgegennehmen: '1.3s', verarbeiten: '2.6s', weiterleiten: '3.9s', dokumentieren: '3.9s' };

function PaketMarke({ name }: { name: string | null }) {
    if (!name) return null;
    return <span className="inline-flex items-center rounded-full border border-border bg-surface px-2 py-0.5 text-xs font-semibold normal-case tracking-normal text-text-secondary whitespace-nowrap">ab Paket {name}</span>;
}

/** Kleine Belegstücke unter dem Text: zeigen, was in der Stufe entsteht (Schema, erfundene Beispielfirma) */
function Stueck({ id }: { id: AnrufStufe['id'] }): ReactNode {
    switch (id) {
        case 'eingang':
            return (
                <p className="flex flex-wrap gap-1.5" aria-hidden="true">
                    {['Umleitung', 'Neue Nummer'].map((t) => (
                        <span key={t} className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary">
                            {t}
                        </span>
                    ))}
                </p>
            );
        case 'entgegennehmen':
            return (
                <p lang="gsw" className="rounded-2xl rounded-tl-md border border-primary/25 bg-primary/10 px-3.5 py-2.5 text-sm leading-relaxed text-text-primary">
                    <span className="sr-only" lang="de-CH">
                        Beispiel:{' '}
                    </span>
                    Grüezi, Sie sind bi de Muster AG. Ich hilf Ihne gern wiiter.
                </p>
            );
        case 'verarbeiten':
            return (
                <ul className="grid grid-cols-2 gap-1.5" aria-label="Erfasste Angaben">
                    {['Name', 'Firma', 'Anliegen', 'Rückrufnummer'].map((t) => (
                        <li key={t} className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs font-medium text-text-primary">
                            <Check className="w-3.5 h-3.5 flex-shrink-0 text-primary" aria-hidden="true" />
                            {t}
                        </li>
                    ))}
                </ul>
            );
        case 'weiterleiten':
            return (
                <ul className="grid gap-1.5 sm:grid-cols-2">
                    <li className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-text-primary">
                        <PhoneForwarded className="w-4 h-4 flex-shrink-0 text-primary" aria-hidden="true" />
                        Weiterleiten an eine Person
                    </li>
                    <li className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-text-primary">
                        <Siren className="w-4 h-4 flex-shrink-0 text-primary" aria-hidden="true" />
                        Notfallmeldung an Ihre Notfallnummer
                    </li>
                </ul>
            );
        case 'dokumentieren':
            return (
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-text-primary">
                        <Mail className="w-4 h-4 flex-shrink-0 text-primary" aria-hidden="true" />
                        Notiz per E-Mail an Sie
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-text-primary">
                        <MessageSquareText className="w-4 h-4 flex-shrink-0 text-primary" aria-hidden="true" />
                        <span>SMS-Bestätigung an Anrufende, auf Wunsch</span>
                    </div>
                </div>
            );
    }
}

/**
 * Raster ab lg: Spalten Eingang | Entgegennehmen | Verarbeiten | Dokumentieren; in Zeile 2 unter «Verarbeiten»
 * (über zwei Spalten) die Weiterleitung bei Bedarf. Mobil in DOM-Reihenfolge untereinander.
 */
const PLATZ: Record<AnrufStufe['id'], string> = {
    eingang: 'lg:col-start-1 lg:row-start-1',
    entgegennehmen: 'lg:col-start-2 lg:row-start-1',
    verarbeiten: 'lg:col-start-3 lg:row-start-1',
    weiterleiten: 'lg:col-start-3 lg:col-span-2 lg:row-start-2',
    dokumentieren: 'lg:col-start-4 lg:row-start-1',
};

export function AnrufAblauf({ className = '', unterschrift = true }: { className?: string; unterschrift?: boolean }) {
    const paketWeiterleitung = abPaket('Weiterleitung an eine Person');
    const paketSms = abPaket('SMS-Bestätigung an Anrufende');
    return (
        <figure className={cn(styles.ablauf, className)} data-anruf-ablauf="">
            <Wischreihe als="ol" label={`Ablauf eines Anrufs mit ${PRODUKT}`} rasterKlasse="grid gap-[var(--abstand)] lg:grid-cols-[minmax(0,0.85fr)_repeat(3,minmax(0,1fr))]">
                {ANRUF_STUFEN.map((s, i) => {
                    const Icon = ICON[s.id];
                    const letzte = i === ANRUF_STUFEN.length - 1;
                    const optional = s.id === 'weiterleiten';
                    const verzug = { '--verzug': VERZUG[s.id] } as CSSProperties;
                    return (
                        <li
                            key={s.id}
                            id={`anruf-${s.id}`}
                            data-stufe={s.id}
                            className={cn(
                                'relative flex gap-3.5 rounded-2xl p-[var(--pad)] lg:flex-col lg:gap-0 max-md:flex-col max-md:gap-0',
                                optional ? 'border-2 border-dashed border-primary/45 bg-card/60' : 'border border-border bg-card',
                                PLATZ[s.id],
                            )}
                        >
                            {/* Linie zur nächsten Stufe (mobil nach unten; ab lg nach rechts, nicht ab Dokumentieren/Weiterleiten) */}
                            {!letzte && (
                                <span
                                    aria-hidden="true"
                                    style={verzug}
                                    className={cn(
                                        styles.linie,
                                        s.id === 'verarbeiten' && styles.linieMobilGestrichelt,
                                        optional && cn(styles.linieGestrichelt, 'lg:hidden'),
                                    )}
                                />
                            )}
                            {/* Abzweig ab lg: von «Verarbeiten» senkrecht hinunter in die Weiterleitung */}
                            {optional && <span aria-hidden="true" style={{ '--verzug': VERZUG.verarbeiten } as CSSProperties} className={cn(styles.linie, styles.linieAbzweig, 'hidden lg:block')} />}

                            <span
                                aria-hidden="true"
                                style={verzug}
                                className={cn(
                                    'relative z-[1] flex-shrink-0 w-[var(--knoten)] h-[var(--knoten)] rounded-full flex items-center justify-center',
                                    s.id === 'eingang' && 'bg-surface border border-border text-text-primary',
                                    !optional && s.id !== 'eingang' && cn('bg-primary text-white', styles.knotenPuls),
                                    optional && cn('bg-card border-2 border-dashed border-primary text-primary', styles.knotenPuls),
                                )}
                            >
                                <Icon className="w-[1.125rem] h-[1.125rem] lg:w-5 lg:h-5" />
                            </span>
                            <div className="min-w-0 flex-1 lg:mt-4 flex flex-col max-md:mt-3.5">
                                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-[0.08em] text-primary-hover dark:text-primary">
                                    {s.marke}
                                    {optional && <PaketMarke name={paketWeiterleitung} />}
                                </p>
                                <h3 className="mt-1.5 text-lg font-bold leading-snug text-text-primary">{s.titel}</h3>
                                <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-text-secondary">{s.text}</p>
                                <div className="mt-4 lg:mt-auto lg:pt-4 max-md:mt-auto max-md:pt-4">
                                    <Stueck id={s.id} />
                                    {s.id === 'dokumentieren' && paketSms && (
                                        <p className="mt-2">
                                            <span className="sr-only">SMS-Bestätigung: </span>
                                            <PaketMarke name={paketSms} />
                                        </p>
                                    )}
                                </div>
                            </div>
                        </li>
                    );
                })}
            </Wischreihe>
            {unterschrift && (
                <figcaption className="mt-5 text-sm text-text-secondary leading-relaxed max-w-3xl">
                    Schema eines Anrufs mit {PRODUKT}. Welche Schritte im Einzelfall vorkommen, legen Sie bei der Einrichtung fest. «Muster AG» ist eine erfundene Beispielfirma.
                </figcaption>
            )}
        </figure>
    );
}
