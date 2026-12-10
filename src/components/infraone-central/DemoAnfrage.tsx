'use client';

/**
 * InfraOne Central: Demo- und Beratungsanfrage (S2027-B, 10.12.2026).
 *
 * Gleiche Mechanik wie die Anfrage des KI-Telefonassistenten (AUFTRAG-114): POST auf /__forms.html,
 * bestehendes Netlify-Formular «contact» (Felder name, company, email, phone, subject, message wie in
 * public/__forms.html), KEIN neuer Formularname. Das klappt nur auf Netlify; lokal und bei Netzfehlern
 * greift der Rückfall: Hinweis, dann weiter auf das vorbefüllte /kontakt (Betreff aus VALID_SUBJECTS).
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle, Loader2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DEMO, DEMO_BETREFF, demoKontaktHref, demoNachricht } from './inhalte';

type Status = 'bereit' | 'sendet' | 'gesendet' | 'fehler';

const FELD =
    'w-full rounded-xl border border-border bg-background px-4 py-3 text-base text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/20';
const LABEL = 'mb-2 block text-sm font-medium text-text-primary';

function Pflicht() {
    return (
        <span className="text-text-secondary" aria-hidden="true">
            {' '}
            *
        </span>
    );
}

export function DemoFormular() {
    const router = useRouter();
    const [status, setStatus] = useState<Status>('bereit');
    const [name, setName] = useState('');
    const [firma, setFirma] = useState('');
    const [email, setEmail] = useState('');
    const [telefon, setTelefon] = useState('');
    const [anliegen, setAnliegen] = useState<string>(DEMO.anliegen[0]);
    const [nachricht, setNachricht] = useState('');
    const weiterTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => () => clearTimeout(weiterTimer.current), []);

    async function senden(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (status === 'sendet') return;
        setStatus('sendet');
        const honig = (e.currentTarget.elements.namedItem('bot-field') as HTMLInputElement | null)?.value ?? '';
        const body = new URLSearchParams();
        body.append('form-name', 'contact');
        body.append('bot-field', honig); // Honeypot bleibt bei Menschen leer
        body.append('name', name.trim());
        body.append('company', firma.trim());
        body.append('email', email.trim());
        body.append('phone', telefon.trim());
        body.append('subject', DEMO_BETREFF);
        body.append('message', demoNachricht(anliegen, '', nachricht));
        try {
            const res = await fetch('/__forms.html', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body.toString(),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setStatus('gesendet');
        } catch {
            setStatus('fehler');
            const ziel = demoKontaktHref(anliegen, firma, nachricht);
            weiterTimer.current = setTimeout(() => router.push(ziel), DEMO.weiterleitungMs);
        }
    }

    const einwilligungTeile = DEMO.einwilligung.split(DEMO.einwilligungLinkwort);

    if (status === 'gesendet') {
        return (
            <p role="status" data-demo-erfolg="" className="flex items-start gap-3 text-lg font-medium text-text-primary">
                <CheckCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-primary" aria-hidden="true" />
                {DEMO.erfolg}
            </p>
        );
    }

    return (
        <form onSubmit={senden} aria-labelledby="demo-titel" className="space-y-5" data-demo-formular="">
            {/* Honeypot (Netlify «bot-field»): für Menschen unsichtbar, nicht fokussierbar */}
            <input name="bot-field" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            <fieldset>
                <legend className={LABEL}>{DEMO.felder.anliegen}</legend>
                <div className="flex flex-wrap gap-2">
                    {DEMO.anliegen.map((a) => (
                        <label
                            key={a}
                            className={cn(
                                'inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40',
                                anliegen === a ? 'border-primary bg-primary/10 text-text-primary' : 'border-border bg-background text-text-secondary hover:border-primary/50',
                            )}
                        >
                            <input type="radio" name="anliegen" value={a} checked={anliegen === a} onChange={() => setAnliegen(a)} className="sr-only" />
                            {a}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
                <div>
                    <label htmlFor="demo-name" className={LABEL}>
                        {DEMO.felder.name}
                        <Pflicht />
                    </label>
                    <input id="demo-name" name="name" type="text" required autoComplete="name" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={FELD} />
                </div>
                <div>
                    <label htmlFor="demo-firma" className={LABEL}>
                        {DEMO.felder.firma}
                        <Pflicht />
                    </label>
                    <input id="demo-firma" name="company" type="text" required autoComplete="organization" maxLength={200} value={firma} onChange={(e) => setFirma(e.target.value)} className={FELD} />
                </div>
                <div>
                    <label htmlFor="demo-email" className={LABEL}>
                        {DEMO.felder.email}
                        <Pflicht />
                    </label>
                    <input id="demo-email" name="email" type="email" required autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className={FELD} />
                </div>
                <div>
                    <label htmlFor="demo-telefon" className={LABEL}>
                        {DEMO.felder.telefon} <span className="font-normal text-text-secondary">{DEMO.felder.optional}</span>
                    </label>
                    <input id="demo-telefon" name="phone" type="tel" autoComplete="tel" maxLength={40} value={telefon} onChange={(e) => setTelefon(e.target.value)} className={FELD} />
                </div>
            </div>

            <div>
                <label htmlFor="demo-nachricht" className={LABEL}>
                    {DEMO.felder.nachricht} <span className="font-normal text-text-secondary">{DEMO.felder.optional}</span>
                </label>
                <textarea
                    id="demo-nachricht"
                    name="nachricht"
                    rows={3}
                    maxLength={3000}
                    value={nachricht}
                    onChange={(e) => setNachricht(e.target.value)}
                    aria-describedby="demo-nachricht-hilfe"
                    className={cn(FELD, 'resize-y')}
                />
                <p id="demo-nachricht-hilfe" className="mt-2 text-sm text-text-secondary">
                    {DEMO.felder.nachrichtHilfe}
                </p>
            </div>

            {status === 'fehler' && (
                <p role="alert" data-demo-fehler="" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-text-primary">
                    <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-destructive" aria-hidden="true" />
                    {DEMO.fehler}
                </p>
            )}

            <div>
                <button
                    type="submit"
                    disabled={status === 'sendet' || status === 'fehler'}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 text-base font-semibold text-white shadow-lg shadow-primary/25 transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                >
                    {status === 'sendet' ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
                    {DEMO.knopf}
                </button>
                <p className="mt-3 text-sm text-text-secondary">
                    {einwilligungTeile[0]}
                    <Link href={DEMO.einwilligungLink} className="text-text-primary underline underline-offset-4 decoration-primary">
                        {DEMO.einwilligungLinkwort}
                    </Link>
                    {einwilligungTeile[1]}
                </p>
            </div>
        </form>
    );
}
