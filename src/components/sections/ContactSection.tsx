'use client';

import { useEffect, useState } from 'react';
import { Send, Phone, Mail, MapPin, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { herkunftLesen, herkunftText, messen } from '@/lib/messung';
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';
import mobil from '@/components/mobil/mobil.module.css';

interface ContactSectionProps {
    headline?: string;
    subheadline?: string;
    /** [11.12.2026] S2027-D: Sprungziel für die Abschnittsleiste der Startseite (#kontakt); ohne Angabe keine id */
    id?: string;
}

type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

// Gueltige Werte des Betreff-Dropdowns (fuer Query-Param-Vorbefuellung, z. B. von
// cloud-telefonanlagen.ch: /kontakt?subject=Telefonie%20und%20Kommunikation&message=...)
const VALID_SUBJECTS = [
    'IT-Support und Netzwerke',
    'Telefonie und Kommunikation',
    'Videoüberwachung',
    'Webdesign',
    'KI & Software-Entwicklung',
    // [11.12.2026] S2027: Demo-Anfrage InfraOne Central (/produkte, /produkte/infraone-central: ?subject=InfraOne%20Central),
    // nur bei CENTRAL_SICHTBAR (Inhaberentscheid 11.12.2026, src/lib/central-sichtbarkeit.ts)
    ...(CENTRAL_SICHTBAR ? ['InfraOne Central'] : []),
    'Andere Anfrage',
];

export function ContactSection({
    headline = 'Hinterlassen Sie uns eine Nachricht',
    subheadline = 'Wir melden uns innert einem Arbeitstag – bei Notfällen: 052 222 18 18.',
    id,
}: ContactSectionProps) {
    const [status, setStatus] = useState<FormStatus>('idle');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    // Dynamischer Betreff aus der KI-Demo (AUFTRAG-092): «KI-Telefonassistent für FIRMA»
    const [zusatzBetreff, setZusatzBetreff] = useState<string | null>(null);

    // Vorbefuellung per Query-Parameter (z. B. Uebergabe einer Rechner-Konfiguration):
    // /kontakt?subject=Telefonie%20und%20Kommunikation&message=Konfiguration%20...
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const paramSubject = params.get('subject');
        const paramMessage = params.get('message');
        if (paramSubject && VALID_SUBJECTS.includes(paramSubject)) {
            setSubject(paramSubject);
        } else if (paramSubject && /^KI-Telefonassistent(?: für [^<>\r\n]{1,100})?$/.test(paramSubject)) {
            // AUFTRAG-095: Betreff «KI-Telefonassistent» (A-092: «KI-Telefonassistent für FIRMA»)
            setZusatzBetreff(paramSubject);
            setSubject(paramSubject);
        }
        if (paramMessage) {
            setMessage(paramMessage);
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setStatus('submitting');

        const form = e.currentTarget;
        const formData = new FormData(form);

        // Convert FormData to URLSearchParams for Netlify
        const body = new URLSearchParams();
        for (const [key, value] of formData.entries()) {
            body.append(key, String(value));
        }
        // [11.12.2026] S2027: Herkunft des Besuchs (utm, Verweis-Domain, Einstiegsseite; src/lib/messung.ts)
        body.set('herkunft', herkunftText(herkunftLesen()));

        try {
            const res = await fetch('/__forms.html', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body.toString(),
            });

            if (!res.ok) {
                throw new Error('Form submission failed');
            }

            setStatus('success');
            messen('formular_gesendet', { formular: 'kontakt', betreff: String(formData.get('subject') ?? '') });
            form.reset();
            setSubject('');
            setMessage('');
        } catch (error) {
            // Error handling: set error status
            setStatus('error');
        }
    };

    const resetForm = () => {
        setStatus('idle');
    };

    return (
        <section id={id} className={`py-16 lg:py-24 bg-surface max-md:py-12${id ? ` ${mobil.sprungziel}` : ''}`}>
            <div className="container mx-auto px-4">
                <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 max-md:gap-4">
                    {/* Contact Info */}
                    <AnimatedSection animation="slideRight">
                        <div>
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4 max-md:mb-2">
                                {headline}
                            </h2>
                            <p className="text-lg text-text-secondary mb-8 max-md:mb-4 max-md:text-base">
                                {subheadline}
                            </p>

                            {/* [11.12.2026] S2027-D Handy-Ansicht (Los 5): unter 768 px vier schlichte Zeilen mit Trennlinie
                                (Symbol, Beschriftung links, Wert rechts) statt vier Karten. Ab 768 px unverändert. */}
                            <div className="space-y-6 max-md:space-y-0 max-md:border-t max-md:border-border">
                                <a
                                    href="https://maps.app.goo.gl/KZcGeudRfoJSirLA9"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-colors group max-md:min-h-11 max-md:items-center max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-1 max-md:hover:border-border"
                                >
                                    <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors max-md:h-8 max-md:w-8">
                                        <MapPin className="w-5 h-5" />
                                    </div>
                                    <div className="max-md:flex max-md:min-w-0 max-md:flex-1 max-md:items-baseline max-md:justify-between max-md:gap-3">
                                        <p className="font-semibold text-text-primary">Adresse</p>
                                        <p className="text-text-secondary text-sm max-md:text-right">
                                            Rudolf-Diesel-Strasse 25<br />
                                            8404 Winterthur
                                        </p>
                                    </div>
                                </a>

                                <a
                                    href="tel:+41522221818"
                                    className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-colors group max-md:min-h-11 max-md:items-center max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-1 max-md:hover:border-border"
                                >
                                    <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors max-md:h-8 max-md:w-8">
                                        <Phone className="w-5 h-5" />
                                    </div>
                                    <div className="max-md:flex max-md:min-w-0 max-md:flex-1 max-md:items-baseline max-md:justify-between max-md:gap-3">
                                        <p className="font-semibold text-text-primary">Telefon</p>
                                        <p className="text-text-secondary text-sm max-md:text-right">052 222 18 18</p>
                                    </div>
                                </a>

                                <a
                                    href="mailto:info@infraone.ch"
                                    className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-colors group max-md:min-h-11 max-md:items-center max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-1 max-md:hover:border-border"
                                >
                                    <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors max-md:h-8 max-md:w-8">
                                        <Mail className="w-5 h-5" />
                                    </div>
                                    <div className="max-md:flex max-md:min-w-0 max-md:flex-1 max-md:items-baseline max-md:justify-between max-md:gap-3">
                                        <p className="font-semibold text-text-primary">E-Mail</p>
                                        <p className="text-text-secondary text-sm max-md:text-right">info@infraone.ch</p>
                                    </div>
                                </a>

                                <div className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border max-md:min-h-11 max-md:items-center max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-1">
                                    <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 max-md:h-8 max-md:w-8">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div className="max-md:flex max-md:min-w-0 max-md:flex-1 max-md:items-baseline max-md:justify-between max-md:gap-3">
                                        <p className="font-semibold text-text-primary">Öffnungszeiten</p>
                                        <p className="text-text-secondary text-sm max-md:text-right">Mo-Fr 8:00-17:00</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </AnimatedSection>

                    {/* Contact Form */}
                    <AnimatedSection animation="slideLeft">
                        <div className="bg-card rounded-2xl border border-border p-6 md:p-8">
                            {status === 'success' ? (
                                <div
                                    className="text-center py-12 animate-scale-in"
                                >
                                    <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                                        <CheckCircle className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-xl font-bold text-text-primary mb-2">
                                        Nachricht gesendet!
                                    </h3>
                                    <p className="text-text-secondary mb-6">
                                        Wir melden uns innert einem Arbeitstag bei Ihnen.
                                    </p>
                                    <Button type="button" variant="outline" onClick={resetForm}>
                                        Neue Nachricht senden
                                    </Button>
                                </div>
                            ) : status === 'error' ? (
                                <div
                                    className="text-center py-12 animate-scale-in"
                                >
                                    <div className="w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
                                        <AlertCircle className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-xl font-bold text-text-primary mb-2">
                                        Fehler beim Senden
                                    </h3>
                                    <p className="text-text-secondary mb-6">
                                        Bitte versuchen Sie es erneut oder kontaktieren Sie uns telefonisch.
                                    </p>
                                    <Button type="button" variant="outline" onClick={resetForm}>
                                        Erneut versuchen
                                    </Button>
                                </div>
                            ) : (
                                <form
                                    name="contact"
                                    method="POST"
                                    onSubmit={handleSubmit}
                                    className="space-y-6"
                                >
                                    {/* Hidden fields for Netlify */}
                                    <input type="hidden" name="form-name" value="contact" />
                                    <input name="bot-field" className="hidden" />

                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="name" className="block text-sm font-medium text-text-primary mb-2">
                                                Name *
                                            </label>
                                            <input
                                                type="text"
                                                id="name"
                                                name="name"
                                                required
                                                className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-text-primary"
                                                placeholder="Ihr Name"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="company" className="block text-sm font-medium text-text-primary mb-2">
                                                Firma
                                            </label>
                                            <input
                                                type="text"
                                                id="company"
                                                name="company"
                                                className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-text-primary"
                                                placeholder="Ihre Firma"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="email" className="block text-sm font-medium text-text-primary mb-2">
                                                E-Mail *
                                            </label>
                                            <input
                                                type="email"
                                                id="email"
                                                name="email"
                                                required
                                                className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-text-primary"
                                                placeholder="ihre@email.ch"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="phone" className="block text-sm font-medium text-text-primary mb-2">
                                                Telefon
                                            </label>
                                            <input
                                                type="tel"
                                                id="phone"
                                                name="phone"
                                                className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-text-primary"
                                                placeholder="+41 XX XXX XX XX"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="subject" className="block text-sm font-medium text-text-primary mb-2">
                                            Betreff *
                                        </label>
                                        <select
                                            id="subject"
                                            name="subject"
                                            required
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-text-primary"
                                        >
                                            <option value="">Bitte wählen ...</option>
                                            <option value="IT-Support und Netzwerke">IT-Support und Netzwerke</option>
                                            <option value="Telefonie und Kommunikation">Telefonie und Kommunikation</option>
                                            <option value="Videoüberwachung">Videoüberwachung</option>
                                            <option value="Webdesign">Webdesign</option>
                                            <option value="KI & Software-Entwicklung">KI &amp; Software-Entwicklung</option>
                                            {CENTRAL_SICHTBAR && <option value="InfraOne Central">InfraOne Central</option>}
                                            <option value="Andere Anfrage">Andere Anfrage</option>
                                            {zusatzBetreff && <option value={zusatzBetreff}>{zusatzBetreff}</option>}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="message" className="block text-sm font-medium text-text-primary mb-2">
                                            Nachricht *
                                        </label>
                                        <textarea
                                            id="message"
                                            name="message"
                                            required
                                            rows={4}
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-text-primary resize-none"
                                            placeholder="Wie können wir Ihnen helfen?"
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="lg"
                                        className="w-full"
                                        isLoading={status === 'submitting'}
                                    >
                                        <Send className="w-5 h-5" />
                                        Nachricht senden
                                    </Button>
                                    {/* [11.12.2026] S2027: Hinweis zum Feld «herkunft» (Transparenz) */}
                                    <p className="text-xs text-text-secondary">
                                        Mit Ihrer Nachricht übermitteln wir, über welche Seite oder Kampagne Sie zu uns gefunden haben.
                                    </p>
                                </form>
                            )}
                        </div>
                    </AnimatedSection>
                </div>
            </div>
        </section>
    );
}