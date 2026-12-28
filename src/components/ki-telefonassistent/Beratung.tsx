'use client';

/**
 * Persönliche Beratung (28.12.2026): Foto, ein Satz, «Termin wählen» (ohne Konto «Beratung anfragen») und «Rückruf». Ein Baustein für alle Seiten des
 * Bereichs. Das Rückrufformular (Name, Telefon) klappt erst auf Wunsch auf.
 */
import { useId, useState } from 'react';
import Image from 'next/image';
import { CalendarDays, Mail, PhoneIncoming } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BERATUNG_FOTO, BERATUNG_HREF, BERATUNG_KNOPF, BERATUNG_PERSON, BUERO_MAIL } from '@/lib/ki-beratung';
import { REGISTRIERUNG_AKTIV } from '@/lib/onecall-registrierung';
import { BUERO_NUMMER } from '@/lib/rueckruf';
import { RueckrufFormular } from './RueckrufFormular';

const KNOPF =
    'inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function Beratung({ anlass, className }: { /** Seite, von der die Anfrage kommt (steht in der Nachricht an uns) */ anlass: string; className?: string }) {
    const id = useId();
    const [offen, setOffen] = useState(false);
    return (
        <section aria-labelledby={`${id}-titel`} data-beratung="" className={cn('rounded-3xl border border-border bg-card p-5 sm:p-6', className)}>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                <div className="flex items-center gap-4 sm:gap-5">
                    <Image src={BERATUNG_FOTO} alt={`${BERATUNG_PERSON}, InfraOne`} width={88} height={88} className="size-[72px] flex-shrink-0 rounded-full object-cover sm:size-[88px]" />
                    <div className="min-w-0">
                        <h3 id={`${id}-titel`} className="text-xl font-bold leading-snug tracking-tight text-text-primary">
                            Persönliche Beratung
                        </h3>
                        <p className="mt-1 leading-snug text-text-secondary">{BERATUNG_PERSON} zeigt Ihnen den Assistenten und beantwortet Ihre Fragen.</p>
                        {!REGISTRIERUNG_AKTIV && (
                            <p className="mt-1 flex flex-wrap gap-x-4 text-sm font-semibold text-text-primary" data-beratung-direkt="">
                                <a href={BUERO_NUMMER.href} className="inline-flex min-h-11 items-center whitespace-nowrap underline underline-offset-4 decoration-primary hover:decoration-2 lg:min-h-8">
                                    {BUERO_NUMMER.text}
                                </a>
                                <a href={`mailto:${BUERO_MAIL}`} className="inline-flex min-h-11 items-center whitespace-nowrap underline underline-offset-4 decoration-primary hover:decoration-2 lg:min-h-8">
                                    {BUERO_MAIL}
                                </a>
                            </p>
                        )}
                    </div>
                </div>
                <div className="grid gap-3 min-[400px]:grid-cols-2 lg:flex lg:flex-shrink-0">
                    <a href={BERATUNG_HREF} data-beratung-termin="" className={cn(KNOPF, 'bg-primary text-white hover:bg-primary-hover')}>
                        {REGISTRIERUNG_AKTIV ? <CalendarDays className="size-5" aria-hidden="true" /> : <Mail className="size-5" aria-hidden="true" />}
                        {BERATUNG_KNOPF}
                    </a>
                    <button
                        type="button"
                        aria-expanded={offen}
                        aria-controls={`${id}-rueckruf`}
                        onClick={() => setOffen((o) => !o)}
                        className={cn(KNOPF, 'border-2 border-border bg-card text-text-primary hover:border-primary')}
                    >
                        <PhoneIncoming className="size-5" aria-hidden="true" />
                        Rückruf
                    </button>
                </div>
            </div>
            <div id={`${id}-rueckruf`} hidden={!offen} className="mt-5 border-t border-border pt-5">
                {offen && <RueckrufFormular anlass={anlass} className="max-w-xl" />}
            </div>
        </section>
    );
}
