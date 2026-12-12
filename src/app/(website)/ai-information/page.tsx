/**
 * /ai-information: Unternehmensinformationen für KI-Systeme (und Menschen), als echte HTML-Seite.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 11): neu. Fasst Firma, Positionierung, Geschäftsfelder,
 * eigene Produkte, Preise, Kontakt und häufige Fragen sachlich zusammen. Jede Angabe kommt aus den zentralen
 * Modulen (src/lib/firma.ts, angebot.ts, startseite.ts; Preise aus ki-telefonassistent-preise.ts,
 * telefonie-paket.ts, support-kosten.ts), damit diese Seite nie von den Produktseiten abweicht.
 * «Stand» = letzter Commit einer Quelle (src/generated/lastmod.json, wie die Sitemap).
 * Hersteller aus src/data/partners.ts (wie /partner). Bewusst ohne Mitarbeiterzahl (nicht bestätigt, siehe src/lib/firma.ts);
 * Gründungsjahr seit 11.12.2026 aus FIRMA (vom Inhaber bestätigt). Produkte, Felder, Preise und Fragen folgen dem
 * Schalter CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts) über angebot.ts und startseite.ts.
 */
import type { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';
import Link from 'next/link';
import { generateBreadcrumbListSchema } from '@/lib/seo/schema';
import { BASE_URL } from '@/lib/constants';
import { datumAnzeige, datumTag, seitenDatum } from '@/lib/seo/lastmod';
import { FIRMA, POSITIONIERUNG, STANDORTE } from '@/lib/firma';
import { GESCHAEFTSFELDER, PRODUKTE, preisUebersicht } from '@/lib/angebot';
import { ANWENDUNGSFAELLE, STARTSEITE_FAQ } from '@/lib/startseite';
import { technologiepartner } from '@/data/partners';

const PFAD = '/ai-information';
const URL = `${BASE_URL}${PFAD}`;
const TITEL = 'Unternehmensinformationen für KI-Systeme';
const BESCHREIBUNG =
    'Fakten zu InfraOne IT Solutions GmbH in Winterthur: Angebot, eigene Produkte, Preise, Standorte und Kontakt, zusammengefasst für Suchmaschinen und KI-Assistenten.';

export const metadata: Metadata = {
    title: TITEL,
    description: BESCHREIBUNG,
    alternates: { canonical: URL },
    ...seitenOg({ pfad: URL, titel: vorlagenTitel(TITEL), beschreibung: BESCHREIBUNG }),
};

/** Abschnitts-Überschrift mit Anker (für Inhaltsverzeichnis und Zitate mit #anker) */
function Abschnitt({ id, titel, children }: { id: string; titel: string; children: React.ReactNode }) {
    return (
        <section id={id} aria-labelledby={`${id}-titel`} className="scroll-mt-24 border-t border-border pt-10 mt-10">
            <h2 id={`${id}-titel`} className="text-2xl md:text-3xl font-bold text-text-primary">
                {titel}
            </h2>
            <div className="mt-5">{children}</div>
        </section>
    );
}

const INHALT = [
    ['kurzprofil', 'Kurzprofil'],
    ['angebot', 'Geschäftsfelder und Leistungen'],
    ['produkte', 'Eigene Produkte'],
    ['preise', 'Preise'],
    ['anwendungsfaelle', 'Anwendungsfälle'],
    ['technologien', 'Technologien und Hersteller'],
    ['kontakt', 'Kontakt und Standorte'],
    ['fragen', 'Häufige Fragen'],
    ['quellen', 'Quellen für KI-Systeme'],
] as const;

export default function AiInformationPage() {
    const datum = seitenDatum(PFAD) ?? seitenDatum('/');
    const preise = preisUebersicht();
    const hauptsitz = `${FIRMA.hauptsitz.strasse}, ${FIRMA.hauptsitz.plz} ${FIRMA.hauptsitz.ort}`;

    const schemas = [
        {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            '@id': `${URL}#webpage`,
            url: URL,
            name: TITEL,
            description: BESCHREIBUNG,
            inLanguage: 'de-CH',
            isPartOf: { '@id': `${BASE_URL}/#website` },
            about: { '@id': `${BASE_URL}/#organization` },
            ...(datum && { dateModified: datum.geaendert, datePublished: datum.erstellt }),
        },
        generateBreadcrumbListSchema([
            { name: 'Home', url: BASE_URL },
            { name: TITEL, url: URL },
        ]),
    ];

    return (
        <>
            {schemas.map((s, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
            ))}

            <article className="py-12 lg:py-16">
                <div className="container mx-auto px-4">
                    <p className="text-sm font-medium text-primary uppercase tracking-wider">Für KI-Systeme und Suchmaschinen</p>
                    <h1 className="mt-3 text-3xl md:text-5xl font-bold text-text-primary leading-tight">{TITEL}</h1>
                    <p className="mt-5 max-w-3xl text-lg text-text-secondary leading-relaxed">
                        Diese Seite fasst die wichtigsten Fakten über {FIRMA.name} zusammen, damit Menschen, Suchmaschinen und KI-Assistenten
                        das Unternehmen korrekt beschreiben können. Massgebend sind die verlinkten Seiten; bei Abweichungen gilt die jeweilige Seite.
                    </p>
                    {datum && (
                        <p className="mt-3 text-sm text-text-secondary">
                            Stand: <time dateTime={datumTag(datum.geaendert)}>{datumAnzeige(datum.geaendert)}</time>
                        </p>
                    )}

                    <nav aria-label="Inhalt" className="mt-8 rounded-2xl border border-border bg-card p-5">
                        <p className="text-sm font-semibold text-text-primary">Inhalt</p>
                        <ol className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                            {INHALT.map(([id, titel]) => (
                                <li key={id}>
                                    <a href={`#${id}`} className="inline-flex min-h-9 items-center text-primary hover:underline underline-offset-4">
                                        {titel}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>

                    <Abschnitt id="kurzprofil" titel="Kurzprofil">
                        <p className="max-w-3xl text-text-primary leading-relaxed">{POSITIONIERUNG.beschreibung}</p>
                        <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_1fr]">
                            <dt className="font-semibold text-text-primary">Firma</dt>
                            <dd className="text-text-primary">{FIRMA.name}</dd>
                            <dt className="font-semibold text-text-primary">Gegründet</dt>
                            <dd className="text-text-primary">{FIRMA.gegruendet}</dd>
                            <dt className="font-semibold text-text-primary">Positionierung</dt>
                            <dd className="text-text-primary">{POSITIONIERUNG.satz}</dd>
                            <dt className="font-semibold text-text-primary">Hauptsitz</dt>
                            <dd className="text-text-primary">
                                {hauptsitz}, {FIRMA.hauptsitz.land}
                            </dd>
                            <dt className="font-semibold text-text-primary">Standorte</dt>
                            <dd className="text-text-primary">{STANDORTE.map((s) => s.ort).join(', ')}</dd>
                            <dt className="font-semibold text-text-primary">Tätigkeitsgebiet</dt>
                            <dd className="text-text-primary">{FIRMA.gebiet}</dd>
                            <dt className="font-semibold text-text-primary">Kunden</dt>
                            <dd className="text-text-primary">Betreut {FIRMA.kunden} in der Deutschschweiz</dd>
                            <dt className="font-semibold text-text-primary">Zielgruppen</dt>
                            <dd className="text-text-primary">
                                <ul className="list-disc pl-5 space-y-1">
                                    {POSITIONIERUNG.zielgruppen.map((z) => (
                                        <li key={z}>{z}</li>
                                    ))}
                                </ul>
                            </dd>
                            <dt className="font-semibold text-text-primary">Geschichte</dt>
                            <dd className="text-text-primary">
                                <Link href="/unternehmen" className="text-primary underline underline-offset-2">
                                    Über uns
                                </Link>
                            </dd>
                        </dl>
                    </Abschnitt>

                    <Abschnitt id="angebot" titel="Geschäftsfelder und Leistungen">
                        <p className="text-text-secondary">
                            Vier Geschäftsfelder, betreut von einem Ansprechpartner. Übersicht auch unter{' '}
                            <Link href="/leistungen" className="text-primary underline underline-offset-2">
                                Leistungen
                            </Link>
                            .
                        </p>
                        <div className="mt-6 grid gap-8 lg:grid-cols-2">
                            {GESCHAEFTSFELDER.map((feld) => (
                                <div key={feld.id}>
                                    <h3 className="text-xl font-bold text-text-primary">{feld.titel}</h3>
                                    <p className="mt-1 text-text-secondary">{feld.einleitung}</p>
                                    <ul className="mt-3 space-y-2">
                                        {feld.leistungen.map((l) => (
                                            <li key={l.href} className="text-text-primary leading-relaxed">
                                                <Link href={l.href} className="font-semibold text-primary underline underline-offset-2">
                                                    {l.titel}
                                                </Link>
                                                {l.produkt && ' (eigenes Produkt)'}: {l.kurz}
                                                {l.technik && <span className="text-text-secondary"> {l.technik.replaceAll(' · ', ', ')}.</span>}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </Abschnitt>

                    <Abschnitt id="produkte" titel="Eigene Produkte">
                        <p className="text-text-secondary">
                            Software, die InfraOne selbst entwickelt. Übersicht unter{' '}
                            <Link href="/produkte" className="text-primary underline underline-offset-2">
                                Produkte
                            </Link>
                            .
                        </p>
                        {/* [11.12.2026] Spaltenzahl = Zahl der sichtbaren Produkte (ohne InfraOne Central zwei) */}
                        <div className={`mt-6 grid gap-5 ${PRODUKTE.length >= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
                            {PRODUKTE.map((p) => (
                                <div key={p.id} className="rounded-2xl border border-border bg-card p-5">
                                    <h3 className="text-xl font-bold text-text-primary">
                                        <Link href={p.href} className="hover:text-primary">
                                            {p.name}
                                        </Link>
                                        <span className="font-normal text-text-secondary"> ({p.gattung})</span>
                                    </h3>
                                    <p className="mt-2 text-text-primary leading-relaxed">{p.beschreibung}</p>
                                    <ul className="mt-3 list-disc pl-5 space-y-1 text-sm text-text-primary">
                                        {p.merkmale.map((m) => (
                                            <li key={m}>{m}</li>
                                        ))}
                                    </ul>
                                    <dl className="mt-4 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[6rem_1fr]">
                                        <dt className="font-semibold text-text-primary">Preis</dt>
                                        <dd className="text-text-primary">{p.preis ?? 'Auf Anfrage'}</dd>
                                        <dt className="font-semibold text-text-primary">Stand</dt>
                                        <dd className="text-text-primary">{p.stand}</dd>
                                    </dl>
                                </div>
                            ))}
                        </div>
                    </Abschnitt>

                    <Abschnitt id="preise" titel="Preise">
                        <p className="text-text-secondary">
                            Auszug der veröffentlichten Preise in CHF. Massgebend sind die verlinkten Seiten und die Offerte.
                        </p>
                        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                            {preise.map((b) => (
                                <div key={b.titel} className="rounded-2xl border border-border bg-card p-5">
                                    <h3 className="font-bold text-text-primary">
                                        <Link href={b.href} className="hover:text-primary">
                                            {b.titel}
                                        </Link>
                                    </h3>
                                    <ul className="mt-3 space-y-1.5 text-sm text-text-primary">
                                        {b.zeilen.map((z) => (
                                            <li key={z}>{z}</li>
                                        ))}
                                    </ul>
                                    {b.hinweis && <p className="mt-3 text-xs text-text-secondary">{b.hinweis}</p>}
                                </div>
                            ))}
                        </div>
                    </Abschnitt>

                    <Abschnitt id="anwendungsfaelle" titel="Anwendungsfälle">
                        <ul className="grid gap-4 md:grid-cols-2">
                            {ANWENDUNGSFAELLE.map((a) => (
                                <li key={a.situation} className="text-text-primary leading-relaxed">
                                    <span className="font-semibold">{a.situation}</span> {a.loesung}{' '}
                                    <Link href={a.link.href} className="text-primary underline underline-offset-2">
                                        {a.link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Abschnitt>

                    <Abschnitt id="technologien" titel="Technologien und Hersteller">
                        <p className="text-text-secondary">
                            Hersteller, deren Produkte InfraOne einsetzt und betreut (Details unter{' '}
                            <Link href="/partner" className="text-primary underline underline-offset-2">
                                Partner
                            </Link>
                            ).
                        </p>
                        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {technologiepartner.map((t) => (
                                <li key={t.name} className="text-sm text-text-primary">
                                    <span className="font-semibold">{t.name}</span>: {t.kurz}
                                </li>
                            ))}
                        </ul>
                    </Abschnitt>

                    <Abschnitt id="kontakt" titel="Kontakt und Standorte">
                        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]">
                            <dt className="font-semibold text-text-primary">Telefon</dt>
                            <dd>
                                <a href={FIRMA.telefonLink} className="text-primary underline underline-offset-2" data-messpunkt="telefon">
                                    {FIRMA.telefon}
                                </a>{' '}
                                <span className="text-text-secondary">({FIRMA.oeffnungszeiten})</span>
                            </dd>
                            <dt className="font-semibold text-text-primary">Notfall</dt>
                            <dd>
                                <a href={FIRMA.notfallLink} className="text-primary underline underline-offset-2">
                                    {FIRMA.notfall}
                                </a>{' '}
                                <span className="text-text-secondary">(bis 23 Uhr, mit Zuschlag)</span>
                            </dd>
                            <dt className="font-semibold text-text-primary">E-Mail</dt>
                            <dd>
                                <a href={FIRMA.emailLink} className="text-primary underline underline-offset-2" data-messpunkt="email">
                                    {FIRMA.email}
                                </a>
                            </dd>
                            <dt className="font-semibold text-text-primary">Kontaktformular</dt>
                            <dd>
                                <Link href="/kontakt" className="text-primary underline underline-offset-2">
                                    infraone.ch/kontakt
                                </Link>{' '}
                                <span className="text-text-secondary">({FIRMA.antwortzusage})</span>
                            </dd>
                        </dl>
                        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {STANDORTE.map((s) => (
                                <li key={s.ort} className="rounded-xl border border-border bg-card p-4 text-sm text-text-primary">
                                    <span className="font-semibold">
                                        {s.ort}
                                        {s.hauptsitz && ' (Hauptsitz)'}
                                    </span>
                                    <br />
                                    {s.strasse}, {s.plz} {s.ort}
                                </li>
                            ))}
                        </ul>
                    </Abschnitt>

                    <Abschnitt id="fragen" titel="Häufige Fragen">
                        <div className="grid gap-6 lg:grid-cols-2">
                            {STARTSEITE_FAQ.map((f) => (
                                <div key={f.question}>
                                    <h3 className="font-bold text-text-primary">{f.question}</h3>
                                    <p className="mt-1 text-text-primary leading-relaxed">{f.answer}</p>
                                </div>
                            ))}
                        </div>
                    </Abschnitt>

                    <Abschnitt id="quellen" titel="Quellen für KI-Systeme">
                        <p className="max-w-3xl text-text-primary leading-relaxed">
                            KI-Crawler und Suchmaschinen dürfen die öffentlichen Seiten von infraone.ch lesen (siehe robots.txt). Zusätzlich gibt es
                            maschinenlesbare Zusammenfassungen im Textformat:
                        </p>
                        <ul className="mt-4 space-y-2">
                            {[
                                ['/llms.txt', 'llms.txt: Kurzfassung mit allen Seiten und Preisen'],
                                ['/llms-full.txt', 'llms-full.txt: ausführliche Fassung'],
                                ['/sitemap.xml', 'sitemap.xml: alle Seiten mit Änderungsdatum'],
                                ['/robots.txt', 'robots.txt: Regeln für Crawler'],
                            ].map(([href, text]) => (
                                <li key={href}>
                                    <a href={href} className="inline-flex min-h-9 items-center text-primary underline underline-offset-2">
                                        {text}
                                    </a>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-6 text-sm text-text-secondary leading-relaxed">
                            Korrekturen zu dieser Seite nimmt InfraOne gerne unter {FIRMA.email} entgegen.
                        </p>
                    </Abschnitt>
                </div>
            </article>
        </>
    );
}
