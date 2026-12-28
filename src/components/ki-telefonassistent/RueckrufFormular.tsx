'use client';

/**
 * Rückruf anfordern: Name, Telefon, ein Knopf. Eingebunden im Abschluss der Demo («Lieber später?») und im Baustein
 * «Persönliche Beratung». Versand über das bestehende Netlify-Formular (src/lib/rueckruf.ts). Lokal gibt es keine
 * Netlify-Formulare, dort greift der Fehlerfall mit der Büronummer; die Eingaben bleiben stehen.
 */
import { useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Check, Loader2, PhoneIncoming } from 'lucide-react';
import { cn } from '@/lib/utils';
import { KONTO_RUECKRUF_HREF } from '@/lib/onecall-adressen';
import { REGISTRIERUNG_AKTIV } from '@/lib/onecall-registrierung';
import { BUERO_NUMMER, RUECKRUF_ENDPUNKT, RUECKRUF_TEXT as T, rueckrufFelder, telefonBrauchbar } from '@/lib/rueckruf';

const FELD =
    'h-12 w-full min-w-0 rounded-xl border border-border bg-background px-3.5 text-base text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 aria-[invalid=true]:border-red-600';

export function RueckrufFormular({ anlass, website, telefonVorgabe = '', className }: { anlass: string; website?: string; telefonVorgabe?: string; className?: string }) {
    const id = useId();
    const [stand, setStand] = useState<'bereit' | 'sendet' | 'gesendet' | 'fehler'>('bereit');
    const [name, setName] = useState('');
    const [telefon, setTelefon] = useState(telefonVorgabe);
    const [falsch, setFalsch] = useState<'name' | 'telefon' | null>(null);
    const nameRef = useRef<HTMLInputElement>(null);
    const telefonRef = useRef<HTMLInputElement>(null);

    async function senden(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (stand === 'sendet') return;
        if (!name.trim()) {
            setFalsch('name');
            nameRef.current?.focus();
            return;
        }
        if (!telefonBrauchbar(telefon)) {
            setFalsch('telefon');
            telefonRef.current?.focus();
            return;
        }
        setFalsch(null);
        setStand('sendet');
        const honigtopf = (e.currentTarget.elements.namedItem('bot-field') as HTMLInputElement | null)?.value ?? '';
        try {
            const res = await fetch(RUECKRUF_ENDPUNKT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: rueckrufFelder({ name, telefon, honigtopf, anlass, website }).toString(),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setStand('gesendet');
        } catch {
            setStand('fehler');
        }
    }

    if (stand === 'gesendet') {
        return (
            <p role="status" data-rueckruf-erfolg="" className={cn('flex min-h-12 items-center gap-2.5 font-semibold text-text-primary', className)}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-white" aria-hidden="true">
                    <Check className="size-4" strokeWidth={3} />
                </span>
                {T.erfolg}
            </p>
        );
    }
    return (
        <form onSubmit={senden} noValidate aria-label={T.knopf} data-rueckruf="" className={cn('@container relative', className)}>
            {/* Honigtopf (Netlify «bot-field»): für Menschen unsichtbar, nicht fokussierbar */}
            <input name="bot-field" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <div className="grid gap-3 @md:grid-cols-2">
                <div>
                    <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium text-text-primary">
                        {T.name}
                    </label>
                    <input
                        ref={nameRef}
                        id={`${id}-name`}
                        name="name"
                        type="text"
                        autoComplete="name"
                        maxLength={200}
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        aria-invalid={falsch === 'name' || undefined}
                        aria-describedby={falsch === 'name' ? `${id}-hinweis` : undefined}
                        className={FELD}
                    />
                </div>
                <div>
                    <label htmlFor={`${id}-telefon`} className="mb-1.5 block text-sm font-medium text-text-primary">
                        {T.telefon}
                    </label>
                    <input
                        ref={telefonRef}
                        id={`${id}-telefon`}
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={40}
                        required
                        value={telefon}
                        onChange={(e) => setTelefon(e.target.value)}
                        aria-invalid={falsch === 'telefon' || undefined}
                        aria-describedby={falsch === 'telefon' ? `${id}-hinweis` : undefined}
                        className={FELD}
                    />
                </div>
            </div>
            {falsch && (
                <p id={`${id}-hinweis`} role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
                    {falsch === 'name' ? T.nameFehlt : T.telefonFehlt}
                </p>
            )}
            {stand === 'fehler' && (
                <p role="alert" data-rueckruf-fehler="" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
                    {T.fehler}{' '}
                    <a href={BUERO_NUMMER.href} className="whitespace-nowrap font-semibold underline underline-offset-2">
                        {BUERO_NUMMER.text}
                    </a>
                    {REGISTRIERUNG_AKTIV && (
                        <>
                            {' oder '}
                            <a href={KONTO_RUECKRUF_HREF} className="font-semibold underline underline-offset-2">
                                hier nochmals anfordern
                            </a>
                        </>
                    )}
                    .
                </p>
            )}
            <button
                type="submit"
                disabled={stand === 'sendet'}
                className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-border bg-card px-5 text-base font-semibold text-text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70"
            >
                {stand === 'sendet' ? <Loader2 className="size-5 motion-safe:animate-spin" aria-hidden="true" /> : <PhoneIncoming className="size-5" aria-hidden="true" />}
                {stand === 'sendet' ? T.sendet : T.knopf}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                Wir verwenden die Angaben nur für den Rückruf.{' '}
                <Link href="/datenschutz#formulare" className="text-text-primary underline underline-offset-2 hover:no-underline">
                    Datenschutz
                </Link>
            </p>
        </form>
    );
}
