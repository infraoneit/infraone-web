/**
 * Footer jeder Seite.
 *
 * [11.12.2026] S2027 (Sitzung A): nach Geschäftsfeldern und eigenen Produkten gegliedert (Daten aus
 * src/lib/angebot.ts und src/lib/firma.ts, dieselben wie Navigation, Startseite und /ai-information).
 * Neu: «Referenzen», «Unternehmensinformationen für KI-Systeme» (/ai-information, claude.txt Abschnitt 11) und
 * der Bereich «InfraOne mit KI entdecken» (claude.txt Abschnitt 12). Unverändert: Standorte, Kontakt,
 * Fernwartung, Portale, alle Links auf die Seiten des KI-Telefonassistenten (AUFTRAG-110) und die
 * Regionszeile (AUFTRAG-116).
 * Mobil: Linkspalten zweispaltig, Links mit mindestens 32 px Höhe.
 */
import Link from 'next/link';
import { Fragment } from 'react';
import { Phone, Mail, MapPin, Clock, ExternalLink, Facebook, Instagram, Linkedin } from 'lucide-react';
import { FernwartungDialog } from '@/components/support/FernwartungDialog';
import { MitKiEntdecken } from '@/components/layout/MitKiEntdecken';
import { GESCHAEFTSFELDER, PRODUKTE, PRODUKTE_PFAD } from '@/lib/angebot';
import { FIRMA, POSITIONIERUNG, STANDORTE } from '@/lib/firma';
// [01.11.2026] AUFTRAG-116: sitewide Regionszeile (IT-Support nach Region)
import { IT_SUPPORT_REGIONEN } from '@/lib/regionen';

const regionen = IT_SUPPORT_REGIONEN;

/** Geschäftsfelder ohne die eigenen Produkte (die stehen in der Spalte «Produkte») */
const felder = GESCHAEFTSFELDER.map((f) => ({ ...f, leistungen: f.leistungen.filter((l) => !l.produkt) }));
/** links IT & Infrastruktur (sechs Einträge), rechts die drei übrigen Felder (zusammen fünf) */
const LEISTUNGS_SPALTEN = [felder.slice(0, 1), felder.slice(1)];
/**
 * [11.12.2026] S2027: Unterseiten, die bisher im Header auf jeder Seite verlinkt waren (Menü «Cloud-Telefonie»).
 * Ohne diese Zeilen fielen /cloud-telefonie/3cx und /yeastar von 77 auf 3 bzw. 4 verlinkende Seiten
 * (Vorher/Nachher-Vergleich). Microsoft Teams steht bereits als eigene Leistung im Feld.
 */
const FOOTER_UNTERSEITEN: Record<string, { label: string; href: string }[]> = {
    '/cloud-telefonie': [
        { label: '3CX Telefonanlage', href: '/cloud-telefonie/3cx' },
        { label: 'Yeastar Telefonanlage', href: '/cloud-telefonie/yeastar' },
    ],
};

const footerLinks = {
    // AUFTRAG-110: alle Seiten des KI-Telefonassistenten bleiben im Footer verlinkt (jetzt unter «OneCall AI»)
    ki: [
        { label: 'Übersicht und Live-Test', href: '/ki-telefonassistent' },
        { label: 'Funktionen', href: '/ki-telefonassistent/funktionen' },
        { label: 'Anwendungen', href: '/ki-telefonassistent/anwendungen' },
        { label: 'Branchen', href: '/ki-telefonassistent/branchen' },
        { label: 'Schweizerdeutsch', href: '/ki-telefonassistent/schweizerdeutsch' },
        { label: 'So funktioniert es', href: '/ki-telefonassistent/so-funktioniert-es' },
        { label: 'Preise', href: '/ki-telefonassistent/preise' },
        { label: 'Sicherheit und Datenschutz', href: '/ki-telefonassistent/sicherheit-datenschutz' },
        { label: 'Häufige Fragen', href: '/ki-telefonassistent/faq' },
    ],
    company: [
        { label: 'Über uns', href: '/unternehmen' },
        { label: 'Referenzen', href: '/referenzen' },
        { label: 'Partner', href: '/partner' },
        { label: 'Blog', href: '/blog' },
        { label: 'Kontakt', href: '/kontakt' },
    ],
    legal: [
        { label: 'AGB', href: '/agb' },
        { label: 'Datenschutz', href: '/datenschutz' },
        { label: 'Impressum', href: '/impressum' },
    ],
    // claude.txt Abschnitt 11: nicht in der Hauptnavigation, aber im Footer mit verständlicher Bezeichnung
    kiInfo: { label: 'Unternehmensinformationen für KI-Systeme', href: '/ai-information' },
    partnerSites: [
        { label: 'cloud-telefonanlagen.ch', href: 'https://cloud-telefonanlagen.ch' },
        { label: 'informatik-schweiz.ch', href: 'https://informatik-schweiz.ch' },
        { label: 'informatik-support.ch', href: 'https://informatik-support.ch' },
        { label: 'werbebildschirme.ch', href: 'https://werbebildschirme.ch' },
    ],
};

const SOZIAL_ICONS = { LinkedIn: Linkedin, Instagram, Facebook } as const;

/** Link in einer Footer-Spalte: auf dem Handy mindestens 32 px hoch, ab lg kompakt */
const linkKlasse = 'inline-block py-1.5 lg:py-0.5 text-sm text-text-secondary hover:text-primary transition-colors';
const spaltenTitel = 'text-base font-bold text-text-primary mb-3';
const gruppenTitel = 'inline-block py-1 lg:py-0 text-sm font-semibold text-text-primary hover:text-primary transition-colors';

function LinkListe({ links }: { links: { label: string; href: string }[] }) {
    return (
        <ul>
            {links.map((link) => (
                <li key={link.href}>
                    <Link href={link.href} className={linkKlasse}>
                        {link.label}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

export function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-surface border-t border-border">
            {/* Main Footer */}
            <div className="container mx-auto px-4 py-12 lg:py-16">
                {/* Firma, Kontakt und Standorte */}
                <div className="grid gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-12 pb-10 mb-10 border-b border-border">
                    <div>
                        <p className="text-lg font-bold text-text-primary">{FIRMA.kurzname}</p>
                        <p className="mt-2 text-sm text-text-secondary leading-relaxed">
                            {POSITIONIERUNG.satz} IT-Support, Telefonie, Websites, Software und KI für KMU in der Deutschschweiz.
                        </p>
                        <div className="mt-5 space-y-1 text-sm">
                            <a href={FIRMA.telefonLink} className="flex min-h-8 items-center gap-3 text-text-secondary hover:text-primary transition-colors">
                                <Phone className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <span>{FIRMA.telefon}</span>
                            </a>
                            <a href={FIRMA.emailLink} className="flex min-h-8 items-center gap-3 text-text-secondary hover:text-primary transition-colors">
                                <Mail className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <span>{FIRMA.email}</span>
                            </a>
                            <div className="flex min-h-8 items-center gap-3 text-text-secondary">
                                <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <span>{FIRMA.oeffnungszeiten}</span>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-5">
                            {FIRMA.sozial.map((s) => {
                                const Icon = SOZIAL_ICONS[s.name];
                                return (
                                    <a
                                        key={s.name}
                                        href={s.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-11 h-11 rounded-lg bg-card border border-border hover:border-primary hover:bg-primary hover:text-white text-text-secondary transition-all duration-150 flex items-center justify-center"
                                        aria-label={s.name}
                                    >
                                        <Icon className="w-5 h-5" aria-hidden="true" />
                                    </a>
                                );
                            })}
                        </div>
                    </div>

                    {/* Standorte */}
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 content-start">
                        {STANDORTE.map((s) => (
                            <a
                                key={s.ort}
                                href={s.karte}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group p-3 rounded-lg bg-card border border-border hover:border-primary/50 transition-colors"
                            >
                                <div className="flex items-start gap-2">
                                    <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" aria-hidden="true" />
                                    <div className="min-w-0">
                                        <p className="font-semibold text-text-primary text-sm">
                                            {s.ort}
                                            {s.hauptsitz && <span className="block text-xs font-normal text-primary">Hauptsitz</span>}
                                        </p>
                                        <p className="text-xs text-text-secondary">
                                            {s.strasse}
                                            <br />
                                            {s.plz} {s.ort}
                                        </p>
                                    </div>
                                </div>
                            </a>
                        ))}
                    </div>
                </div>

                {/* Linkspalten: Leistungen (zwei Spalten), Produkte, Unternehmen, Support */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10 lg:gap-x-8">
                    <nav aria-label="Leistungen" className="col-span-2">
                        <p className={spaltenTitel}>
                            <Link href="/leistungen" className="hover:text-primary transition-colors">
                                Leistungen
                            </Link>
                        </p>
                        <div className="grid grid-cols-2 gap-x-6">
                            {LEISTUNGS_SPALTEN.map((spalte, i) => (
                                <div key={i} className="space-y-5">
                                    {spalte.map((feld) => (
                                        <div key={feld.id}>
                                            <Link href={`/leistungen#${feld.id}`} className={gruppenTitel}>
                                                {feld.titel}
                                            </Link>
                                            <LinkListe links={feld.leistungen.flatMap((l) => [{ label: l.titel, href: l.href }, ...(FOOTER_UNTERSEITEN[l.href] ?? [])])} />
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </nav>

                    <nav aria-label="Produkte">
                        <p className={spaltenTitel}>
                            <Link href={PRODUKTE_PFAD} className="hover:text-primary transition-colors">
                                Produkte
                            </Link>
                        </p>
                        <ul>
                            {PRODUKTE.map((p) => (
                                <li key={p.id}>
                                    <Link href={p.href} className={linkKlasse}>
                                        {p.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-5">
                            <Link href="/ki-telefonassistent" className={gruppenTitel}>
                                OneCall AI
                            </Link>
                        </p>
                        <LinkListe links={footerLinks.ki} />
                    </nav>

                    <nav aria-label="Unternehmen">
                        <p className={spaltenTitel}>Unternehmen</p>
                        <LinkListe links={footerLinks.company} />
                        <p className={`${spaltenTitel} mt-6`}>Rechtliches</p>
                        <LinkListe links={footerLinks.legal} />
                        <p className="mt-6">
                            {/* Weiches Trennzeichen: «Unternehmensinformationen» ist auf 375 px breiter als die Spalte (sonst 6 px abgeschnitten) */}
                            <Link href={footerLinks.kiInfo.href} className={linkKlasse}>
                                {footerLinks.kiInfo.label.replace('Unternehmensinformationen', 'Unternehmens\u00ADinformationen')}
                            </Link>
                        </p>
                    </nav>

                    {/* Support, Portale */}
                    <div className="col-span-2 md:col-span-4 lg:col-span-1">
                        <p className={spaltenTitel}>Support</p>
                        <FernwartungDialog label="Fernwartung starten" variant="primary" size="sm" className="mb-5" />

                        <div className="bg-card p-4 rounded-xl border border-border mb-6">
                            <p className="text-sm font-semibold text-primary mb-2">{FIRMA.antwortzusage}</p>
                            <p className="text-xs text-text-secondary">
                                Bei Notfällen erreichen Sie uns direkt:{' '}
                                <a href={FIRMA.telefonLink} className="text-primary underline underline-offset-2">
                                    {FIRMA.telefon}
                                </a>
                                .
                            </p>
                        </div>

                        {/* Partner Sites */}
                        <p className="text-sm font-bold text-text-primary mb-2">Unsere Portale</p>
                        <ul>
                            {footerLinks.partnerSites.map((site) => (
                                <li key={site.href}>
                                    <a
                                        href={site.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 py-1 lg:py-0.5 text-xs text-text-secondary hover:text-primary transition-colors"
                                    >
                                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                        {site.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* S2027: «InfraOne mit KI entdecken» (claude.txt Abschnitt 12) */}
                <MitKiEntdecken />

                {/* [01.11.2026] AUFTRAG-116: sitewide Links auf die sechs IT-Support-Regionen (zwischen Linkspalten und unterer Leiste) */}
                <nav aria-label="IT-Support nach Region" className="mt-10 pt-8 border-t border-border text-sm text-text-secondary">
                    <span className="font-semibold text-text-primary">IT-Support in Ihrer Region:</span>{' '}
                    {regionen.map((r, i) => (<Fragment key={r.slug}>{i > 0 && <span aria-hidden="true"> · </span>}<Link href={`/it-support/${r.slug}`} className="hover:text-primary underline-offset-4 hover:underline">{r.name}</Link></Fragment>))}
                </nav>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-border">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-text-secondary">
                        <p>© {currentYear} {FIRMA.name}. Alle Rechte vorbehalten.</p>
                        <p className="text-center md:text-right">
                            <span className="gradient-text font-semibold">Digitale Lösungen. Echt. Einfach.</span>
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
}
