'use client';

/**
 * Abschluss nach Testanruf oder Browser-Gespräch: Zusammenfassung und drei Wege untereinander.
 *
 * 1. persönlich zeigen lassen (Kalender), 2. selbst einrichten (Registrierung mit der getesteten Website),
 * 3. später (Rückruf). Nur der zweite Weg trägt den gefüllten Knopf. Ohne den Schalter der Registrierung führt der erste
 * Weg auf das Kontaktformular und der zweite auf die Anfrage dieser Seite.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, CalendarDays, Clock, Globe, Loader2, Mail, RotateCcw } from 'lucide-react';
import { RueckrufFormular } from '@/components/ki-telefonassistent/RueckrufFormular';
import { ANFRAGE_ID } from '@/lib/ki-anfrage';
import { BERATUNG_FOTO, BERATUNG_HREF, BERATUNG_KNOPF, BERATUNG_PERSON } from '@/lib/ki-beratung';
import { registrierenHref } from '@/lib/onecall-adressen';
import { REGISTRIERUNG_AKTIV } from '@/lib/onecall-registrierung';
import { dauerAnzeige } from '@/lib/demo/zustand';
import { zusammenfassungText } from './Telefon';

const BLOCK = 'rounded-2xl border border-border bg-card p-4 sm:p-5';
const BLOCK_TITEL = 'text-lg font-bold leading-snug tracking-tight text-text-primary';
const KNOPF = 'mt-3.5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const GRUEN = 'bg-primary text-white hover:bg-primary-hover';
const UMRISS = 'border-2 border-border bg-card text-text-primary hover:border-primary';
const LINK = 'inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-text-primary underline underline-offset-4 hover:no-underline';

interface Props {
    name: string;
    website: string;
    telefon: string;
    dauerSek: number | null;
    zusammenfassung: string | null;
    zusammenfassungFolgt: boolean;
    onNochmals: () => void;
    onAndereWebsite: () => void;
    /** Firma für das Anfrageformular vormerken (nur ohne Registrierung) */
    onAnfrage: () => void;
}

export function Abschluss({ name, website, telefon, dauerSek, zusammenfassung, zusammenfassungFolgt, onNochmals, onAndereWebsite, onAnfrage }: Props) {
    const [offen, setOffen] = useState(false);
    const [lang, setLang] = useState(false);
    const textRef = useRef<HTMLParagraphElement>(null);
    const text = zusammenfassungText(zusammenfassung, zusammenfassungFolgt);
    const schreibt = zusammenfassungFolgt && !zusammenfassung;
    useLayoutEffect(() => {
        const el = textRef.current;
        if (el && !offen) setLang(el.scrollHeight > el.clientHeight + 1);
    }, [text, offen]);

    return (
        <div data-ki-demo-abschluss="">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="ki-demo-anruf-titel" className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
                    Zusammenfassung
                </h2>
                {dauerSek !== null && (
                    <span className="inline-flex flex-shrink-0 items-center gap-1.5 text-sm text-text-secondary tabular-nums" data-ki-demo-dauer="">
                        <Clock className="size-4" aria-hidden="true" />
                        {dauerAnzeige(dauerSek)} Min.
                    </span>
                )}
            </div>
            {/* Höhe für drei Zeilen und «Mehr anzeigen»: Trifft die Notiz ein, bleiben die drei Wege darunter stehen */}
            <div className="mt-3 min-h-[9.35rem] rounded-2xl border border-border bg-surface p-4" aria-live="polite" aria-busy={schreibt}>
                {schreibt ? (
                    <p data-ki-demo-notiz-folgt="" className="flex min-h-[6.75rem] items-center justify-center gap-2.5 text-[0.9375rem] font-semibold text-text-primary">
                        <Loader2 className="size-5 shrink-0 text-primary motion-safe:animate-spin" aria-hidden="true" />
                        {text}
                    </p>
                ) : (
                    <p ref={textRef} data-ki-demo-zusammenfassung="" className={`whitespace-pre-line text-[0.9375rem] leading-relaxed text-text-primary ${offen ? '' : 'line-clamp-3'}`}>
                        {/* gekürzt ohne Absätze, sonst endet die Vorschau mitten im Leerraum */}
                        {offen ? text : text.replace(/\s*\n\s*/g, ' ')}
                    </p>
                )}
                {lang && !offen && (
                    <button type="button" id="ki-demo-mehr" onClick={() => setOffen(true)} className="-mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-text-primary underline underline-offset-4 hover:no-underline">
                        Mehr anzeigen
                    </button>
                )}
            </div>

            <div className="mt-4 space-y-3">
                <section className={BLOCK} aria-labelledby="ki-demo-weg-beratung" data-abschluss-block="beratung">
                    <div className="flex items-center gap-4">
                        <Image src={BERATUNG_FOTO} alt={`${BERATUNG_PERSON}, InfraOne`} width={72} height={72} className="size-[72px] flex-shrink-0 rounded-full object-cover" />
                        <div className="min-w-0">
                            <h3 id="ki-demo-weg-beratung" className={BLOCK_TITEL}>
                                Lassen Sie es sich persönlich zeigen
                            </h3>
                            <p className="mt-0.5 text-sm leading-snug text-text-secondary">{BERATUNG_PERSON} beantwortet Ihre Fragen.</p>
                        </div>
                    </div>
                    <a href={BERATUNG_HREF} data-ki-demo-termin="" className={`${KNOPF} ${UMRISS}`}>
                        {REGISTRIERUNG_AKTIV ? <CalendarDays className="size-5" aria-hidden="true" /> : <Mail className="size-5" aria-hidden="true" />}
                        {BERATUNG_KNOPF}
                    </a>
                </section>

                <section className={BLOCK} aria-labelledby="ki-demo-weg-selbst" data-abschluss-block="selbst">
                    <h3 id="ki-demo-weg-selbst" className={BLOCK_TITEL}>
                        {REGISTRIERUNG_AKTIV ? 'Gleich selbst einrichten' : 'Assistent für Ihre Firma'}
                    </h3>
                    <p className="mt-0.5 text-sm leading-snug text-text-secondary">
                        {REGISTRIERUNG_AKTIV ? `Konto eröffnen und ${name} anpassen. Ihre Website ist schon eingetragen.` : 'Wir richten den Assistenten mit Ihnen ein.'}
                    </p>
                    {REGISTRIERUNG_AKTIV ? (
                        <a href={registrierenHref({ website })} data-ki-demo-registrieren="" className={`${KNOPF} ${GRUEN}`}>
                            Jetzt einrichten
                            <ArrowRight className="size-5" aria-hidden="true" />
                        </a>
                    ) : (
                        /* natives <a> wegen des Hashs */
                        <a href={`#${ANFRAGE_ID}`} onClick={onAnfrage} data-ki-demo-anfrage="" className={`${KNOPF} ${GRUEN}`}>
                            Angebot anfragen
                            <ArrowRight className="size-5" aria-hidden="true" />
                        </a>
                    )}
                </section>

                <section className={BLOCK} aria-labelledby="ki-demo-weg-spaeter" data-abschluss-block="spaeter">
                    <h3 id="ki-demo-weg-spaeter" className={BLOCK_TITEL}>
                        Lieber später?
                    </h3>
                    <p className="mt-0.5 text-sm leading-snug text-text-secondary">Wir rufen Sie persönlich zurück.</p>
                    <RueckrufFormular anlass="nach dem Test auf der Website" website={website} telefonVorgabe={telefon} className="mt-3" />
                </section>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4">
                <button type="button" id="ki-demo-nochmals-testen" onClick={onNochmals} className={LINK}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Nochmals testen
                </button>
                <button type="button" id="ki-demo-andere-website" onClick={onAndereWebsite} className={LINK}>
                    <Globe className="size-4" aria-hidden="true" />
                    Andere Website
                </button>
            </div>
        </div>
    );
}
