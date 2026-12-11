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
 *
 * [11.12.2026] S2027-D Handy-Ansicht (unter 768 px, Ziel höchstens 1.3 Bildschirme statt 3.5). Von oben nach unten:
 * 1. Firma, ein Satz, Telefon, E-Mail, Öffnungszeiten, soziale Medien (sichtbar, kompakt)
 * 2. Fernwartung starten und die Notfall-Zeile (sichtbar, kompakt)
 * 3. Zeilen zum Aufklappen (FussGruppe, geschlossen): Leistungen, Produkte, OneCall AI, Unternehmen, Standorte, Portale
 * 4. Rechtliches als eine sichtbare Zeile, 5. «InfraOne mit KI entdecken», 6. Regionszeile und Copyright
 * Umsetzung ohne doppeltes Markup: dasselbe DOM wie auf dem Desktop; auf dem Handy lösen sich die Zwischenhüllen
 * auf (display: contents) und die Blöcke stehen per `order` in der Reihenfolge oben. Alle Klassen dafür sind
 * `max-md:`, die Hüllen der FussGruppe sind ab `md` display: contents: Ab 768 px ist die Fusszeile bildpunktgleich.
 * Jeder Link bleibt im HTML. Die Gruppentitel stehen auf dem Handy im Knopf der Zeile, im Inhalt sind sie dort
 * ausgeblendet (die Übersichtsseiten /leistungen und /produkte verlinkt auch das Menü).
 */
import Link from 'next/link';
import { Fragment } from 'react';
import { Phone, Mail, MapPin, Clock, ExternalLink, Facebook, Instagram, Linkedin } from 'lucide-react';
import { FernwartungDialog } from '@/components/support/FernwartungDialog';
import { MitKiEntdecken } from '@/components/layout/MitKiEntdecken';
import { FussGruppe } from '@/components/mobil/FussGruppe';
import mobil from '@/components/mobil/mobil.module.css';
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
/** S2027-D: Spaltentitel stehen auf dem Handy im Knopf der Zeile (FussGruppe), im Inhalt nicht noch einmal */
const nurDesktop = 'max-md:hidden';

function LinkListe({ links, className }: { links: { label: string; href: string }[]; className?: string }) {
    return (
        <ul className={className}>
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
            {/* Main Footer (Handy: eine Spalte, Blöcke per order sortiert, siehe Kopfkommentar) */}
            <div className="container mx-auto px-4 py-12 lg:py-16 max-md:flex max-md:flex-col max-md:pt-6 max-md:pb-3">
                {/* Firma, Kontakt und Standorte */}
                <div className="grid gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-12 pb-10 mb-10 border-b border-border max-md:contents">
                    {/* 1. Firma: Name und soziale Medien in einer Zeile, darunter Satz, Telefon und E-Mail, Öffnungszeiten */}
                    <div className="max-md:order-1 max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-3">
                        <p className="text-lg font-bold text-text-primary max-md:col-start-1 max-md:row-start-1">{FIRMA.kurzname}</p>
                        <p className="mt-2 text-sm text-text-secondary leading-relaxed max-md:col-span-2 max-md:mt-1.5 max-md:leading-snug">
                            {POSITIONIERUNG.satz} IT-Support, Telefonie, Websites, Software und KI für KMU in der Deutschschweiz.
                        </p>
                        <div className="mt-5 space-y-1 text-sm max-md:col-span-2 max-md:mt-1.5 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-6 max-md:space-y-0">
                            <a href={FIRMA.telefonLink} className="flex min-h-8 items-center gap-3 text-text-secondary hover:text-primary transition-colors max-md:gap-2 max-md:text-text-primary">
                                <Phone className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <span>{FIRMA.telefon}</span>
                            </a>
                            <a href={FIRMA.emailLink} className="flex min-h-8 items-center gap-3 text-text-secondary hover:text-primary transition-colors max-md:gap-2 max-md:text-text-primary">
                                <Mail className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <span>{FIRMA.email}</span>
                            </a>
                            <div className="flex min-h-8 items-center gap-3 text-text-secondary max-md:basis-full max-md:min-h-0 max-md:gap-2">
                                <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <span>{FIRMA.oeffnungszeiten}</span>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-5 max-md:col-start-2 max-md:row-start-1 max-md:mt-0 max-md:gap-1.5">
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

                    {/* Standorte (Handy: Zeile «Standorte» zum Aufklappen) */}
                    <FussGruppe titel="Standorte" className="max-md:order-7">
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
                    </FussGruppe>
                </div>

                {/* Linkspalten: Leistungen (zwei Spalten), Produkte, Unternehmen, Support */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10 lg:gap-x-8 max-md:contents">
                    <FussGruppe titel="Leistungen" className="max-md:order-3 max-md:mt-3 max-md:border-t">
                        <nav aria-label="Leistungen" className="col-span-2">
                            <p className={`${spaltenTitel} ${nurDesktop}`}>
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
                    </FussGruppe>

                    <nav aria-label="Produkte" className="max-md:contents">
                        <FussGruppe titel="Produkte" className="max-md:order-4">
                            <p className={`${spaltenTitel} ${nurDesktop}`}>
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
                        </FussGruppe>
                        <FussGruppe titel="OneCall AI" className="max-md:order-5">
                            <p className={`mt-5 ${nurDesktop}`}>
                                <Link href="/ki-telefonassistent" className={gruppenTitel}>
                                    OneCall AI
                                </Link>
                            </p>
                            <LinkListe links={footerLinks.ki} className="max-md:grid max-md:grid-cols-2 max-md:gap-x-6" />
                        </FussGruppe>
                    </nav>

                    <nav aria-label="Unternehmen" className="max-md:contents">
                        <FussGruppe titel="Unternehmen" className="max-md:order-6">
                            <p className={`${spaltenTitel} ${nurDesktop}`}>Unternehmen</p>
                            <LinkListe links={footerLinks.company} className="max-md:grid max-md:grid-cols-2 max-md:gap-x-6" />
                        </FussGruppe>
                        {/* 4. Rechtliches: auf dem Handy eine sichtbare Zeile (Titel nur für Hilfstechnik) */}
                        <div className={`md:contents max-md:order-9 max-md:mt-2 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-5 ${mobil.rechtsZeile}`}>
                            <p className={`${spaltenTitel} mt-6 max-md:sr-only`}>Rechtliches</p>
                            <LinkListe links={footerLinks.legal} className="max-md:contents" />
                            <p className="mt-6 max-md:mt-0">
                                {/* Weiches Trennzeichen: «Unternehmensinformationen» ist auf 375 px breiter als die Spalte (sonst 6 px abgeschnitten) */}
                                <Link href={footerLinks.kiInfo.href} className={linkKlasse}>
                                    {footerLinks.kiInfo.label.replace('Unternehmensinformationen', 'Unternehmens\u00ADinformationen')}
                                </Link>
                            </p>
                        </div>
                    </nav>

                    {/* Support, Portale */}
                    <div className="col-span-2 md:col-span-4 lg:col-span-1 max-md:contents">
                        {/* 2. Fernwartung und Notfall-Zeile: auf dem Handy direkt unter der Firma */}
                        <div className="md:contents max-md:order-2 max-md:mt-3 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:gap-y-2">
                            <p className={`${spaltenTitel} max-md:sr-only`}>Support</p>
                            <FernwartungDialog label="Fernwartung starten" variant="primary" size="sm" className="mb-5 max-md:mb-0" />

                            <div className="bg-card p-4 rounded-xl border border-border mb-6 max-md:m-0 max-md:basis-full max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 max-md:text-sm">
                                <p className="text-sm font-semibold text-primary mb-2 max-md:mb-0 max-md:inline">{FIRMA.antwortzusage}</p>
                                <p className="text-xs text-text-secondary max-md:inline max-md:text-sm">
                                    <span className="md:hidden">. </span>
                                    Bei Notfällen erreichen Sie uns direkt:{' '}
                                    {/* Handy: Tippfläche 40 px hoch (Innenabstand eines Inline-Links verschiebt keine Zeile) */}
                                    <a href={FIRMA.telefonLink} className="text-primary underline underline-offset-2 max-md:py-[0.6875rem]">
                                        {FIRMA.telefon}
                                    </a>
                                    .
                                </p>
                            </div>
                        </div>

                        {/* Partner Sites */}
                        <FussGruppe titel="Unsere Portale" className="max-md:order-8">
                            <p className={`text-sm font-bold text-text-primary mb-2 ${nurDesktop}`}>Unsere Portale</p>
                            <ul className="max-md:grid max-md:grid-cols-2 max-md:gap-x-4">
                                {footerLinks.partnerSites.map((site) => (
                                    <li key={site.href}>
                                        <a
                                            href={site.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 py-1 lg:py-0.5 text-xs text-text-secondary hover:text-primary transition-colors max-md:text-sm"
                                        >
                                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                            {site.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </FussGruppe>
                    </div>
                </div>

                {/* S2027: «InfraOne mit KI entdecken» (claude.txt Abschnitt 12); Hülle nur für die Reihenfolge auf dem Handy */}
                <div className="md:contents max-md:order-10">
                    <MitKiEntdecken />
                </div>

                {/* [01.11.2026] AUFTRAG-116: sitewide Links auf die sechs IT-Support-Regionen (zwischen Linkspalten und unterer Leiste).
                    S2027-D: Regionszeile wortgleich wie im Auftrag; Reihenfolge und Abstand auf dem Handy über die Hülle */}
                <div className={`md:contents max-md:order-11 ${mobil.regionHuelle}`}>
                <nav aria-label="IT-Support nach Region" className="mt-10 pt-8 border-t border-border text-sm text-text-secondary">
                    <span className="font-semibold text-text-primary">IT-Support in Ihrer Region:</span>{' '}
                    {regionen.map((r, i) => (<Fragment key={r.slug}>{i > 0 && <span aria-hidden="true"> · </span>}<Link href={`/it-support/${r.slug}`} className="hover:text-primary underline-offset-4 hover:underline">{r.name}</Link></Fragment>))}
                </nav>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-border">
                <div className="container mx-auto px-4 py-4 max-md:py-3">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-text-secondary max-md:gap-1">
                        <p className="max-md:text-center max-md:text-xs">© {currentYear} {FIRMA.name}. Alle Rechte vorbehalten.</p>
                        <p className="text-center md:text-right">
                            <span className="gradient-text font-semibold">Digitale Lösungen. Echt. Einfach.</span>
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
}
