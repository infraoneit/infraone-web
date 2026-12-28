import Link from 'next/link';
import {
    ArrowRight,
    Briefcase,
    Building2,
    CalendarCheck,
    Car,
    BookOpen,
    ClipboardList,
    Globe,
    Mail,
    Headset,
    Scale,
    Languages,
    MapPin,
    MessageSquareText,
    PhoneCall,
    PhoneIncoming,
    Receipt,
    Server,
    ShieldCheck,
    Siren,
    Stethoscope,
    UserPlus,
    Wrench,
    Zap,
} from 'lucide-react';
import { KiDemo } from '@/components/tools/KiDemo';
import { Button } from '@/components/ui/Button';
import { abPreis, chf, EINRICHTUNG_EINMALIG, LAUFZEIT_HINWEIS, MWST_HINWEIS, WAEHRUNG } from '@/lib/ki-telefonassistent-preise';
import { GATTUNG, PRODUKT } from '@/lib/ki-produkt';
import { ANFRAGE_TEXTE } from '@/lib/ki-anfrage';
import { AnrufAblauf } from '@/components/ki-telefonassistent/AnrufAblauf';
import { generateFAQSchema, generateKiTelefonassistentServiceSchema } from '@/lib/seo/schema';
import { kiMetadata } from '@/components/ki-telefonassistent/meta';
import { JsonLd } from '@/components/ki-telefonassistent/JsonLd';
import { kiKrumen, kiSeitenSchemas } from '@/components/ki-telefonassistent/Brotkrumen';
import { Abschnitt, AbschlussCta, FaqListe, IconKachel, IconZeilen, OhneMit, Prosa, Querverweise, Schrittfolge } from '@/components/ki-telefonassistent/Bausteine';
import { KALENDER_SATZ } from '@/lib/in-entwicklung';
import { REGISTRIERUNG_AKTIV, wennRegistrierung } from '@/lib/onecall-registrierung';
import { BROWSER_STIMME_AKTIV } from '@/lib/onecall-stimme';
import { KiAnbieterSatz } from '@/components/ki-telefonassistent/KiAnbieter';
import { PreisTeaser } from '@/components/ki-telefonassistent/Preise';
import { Beratung } from '@/components/ki-telefonassistent/Beratung';
import { AnfrageFormular } from '@/components/ki-telefonassistent/AnfrageFormular';
import { Gespraech } from '@/components/ki-telefonassistent/Gespraech';
import { faqFuerSchema, faqNachIds, HUB_FAQ_IDS } from '@/components/ki-telefonassistent/inhalte/faq';
import { ANWENDUNGEN } from '@/components/ki-telefonassistent/inhalte/anwendungen';
import { BRANCHEN } from '@/components/ki-telefonassistent/inhalte/branchen';
import { KI_BASIS } from '@/components/ki-telefonassistent/seiten';
// [01.11.2026] AUFTRAG-116: Antwort-Kapsel und «Aktualisiert am …»
import { HUB_H1, HUB_TESTEN, HUB_UEBERZEILE, hubAntwort } from '@/components/ki-telefonassistent/hub-texte';
import { Aktualisiert } from '@/components/ki-telefonassistent/Aktualisiert';
// [11.12.2026] S2027-D2 Los 1: Handy-Ansicht verdichten (Abschnittsleiste, Wischreihen, Aufklappzeilen; ab 768 px unverändert)
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import { Wischreihe } from '@/components/mobil/Wischreihe';

/**
 * S2027-D2: Untermenü der Seite auf dem Handy, direkt nach dem Hero. Einzige klebende Leiste unter der Kopfzeile:
 * Die Statuszeile der Demo (fest, gleiche Lage) zeigt sich nur, solange die Bühne der Demo im Bild ist; die Leiste
 * dockt erst an, wenn der ganze Hero samt Bühne oben hinausgerollt ist. Abschnitte ohne Eintrag gehören zum Eintrag davor
 * (Nutzen zu «Ablauf», Anfrage zu «Preise», Mundart und Anwendungen zu «Alltag», Warum und Datenschutz zu «Einstieg»).
 */
const ABSCHNITTE: AbschnittsEintrag[] = [
    { id: 'ablauf', label: 'Ablauf' },
    { id: 'betriebe', label: 'Branchen' },
    { id: 'preise', label: 'Preise' },
    { id: 'alltag', label: 'Alltag' },
    { id: 'so-funktioniert-es', label: 'Einstieg' },
    { id: 'fragen', label: 'Fragen' },
];

// Hero und Widget: unverändert aus AUFTRAG-092/095/098 (Widget gehört AUFTRAG-109, nur eingebettet).
// AUFTRAG-110: Seite wird Hub des Bereichs mit Unterseiten; Texte unterhalb des Heros neu.
// [10.12.2026] S2027-C: Produktauftritt «OneCall AI»; Reihenfolge für Anzeigen-Besucher: Demo, auf einen Blick,
// Prozessgrafik, Nutzen, Branchen, Preise, Anfrage; danach die Vertiefung (alle bisherigen Inhalte bleiben).
// [10.12.2026] S2027-C: Produktname «OneCall AI» nach dem Suchbegriff (Titel ≤ 60 Zeichen), Beschreibung mit Preis aus
// der Preis-Konstante. auftrag116-einheit-test.mjs (P4) ist bewusst nachgeführt.
const TITEL = `${GATTUNG} ${PRODUKT} für Schweizer KMU | InfraOne`;
const BESCHREIBUNG = `${PRODUKT}, der ${GATTUNG} für KMU, nimmt rund um die Uhr ab, versteht Mundart und schickt nach jedem Anruf eine Notiz. Ab ${WAEHRUNG} ${chf(abPreis())}/Mt. ${MWST_HINWEIS}`;

export const metadata = kiMetadata({
    pfad: KI_BASIS,
    titel: TITEL,
    beschreibung: BESCHREIBUNG,
    keywords: ['KI-Telefonassistent', 'OneCall AI', 'KI-Telefonassistent Schweiz', 'KI Telefonassistent Schweizerdeutsch', 'Voicebot Schweiz', 'Telefonassistent KMU', 'KI Anrufbeantworter'],
});

const nutzen = [
    {
        icon: PhoneIncoming,
        titel: 'Kein Anruf läuft ins Leere',
        text: 'Der Assistent nimmt ab, wenn Ihr Team im Kundengespräch, auf der Baustelle oder im Feierabend ist. Rund um die Uhr, auch am Wochenende.',
    },
    {
        icon: ClipboardList,
        titel: 'Sie wissen, wer was wollte',
        text: 'Nach jedem Gespräch erhalten Sie eine Notiz per E-Mail: Name, Firma, Anliegen, Rückrufnummer, Zusammenfassung und Transkript.',
    },
    {
        icon: Languages,
        titel: 'Anrufende reden, wie sie reden',
        text: 'Er versteht und spricht Schweizerdeutsch, Hochdeutsch und Englisch und antwortet aus Ihrem Wissen, nicht aus Textbausteinen.',
    },
];

const schritte = [
    {
        icon: Globe,
        titel: 'Website scannen',
        text: 'Sie geben Ihre Website ein, der Testassistent entsteht aus Ihren Inhalten. Ohne Anmeldung.',
    },
    {
        icon: PhoneIncoming,
        titel: 'Testanruf',
        text: BROWSER_STIMME_AKTIV
            ? 'Sie wählen, was er tun soll, und sprechen mit ihm: am Telefon oder direkt im Browser.'
            : 'Sie wählen, was er tun soll, und er ruft Sie an. Sie hören, wie er Ihre Firma vorstellt und ein Anliegen aufnimmt.',
    },
    // Registrierung nur mit Build-Schalter; sonst bleibt der Weg über «Angebot anfragen» (sechs Schritte für das Raster bleiben)
    REGISTRIERUNG_AKTIV
        ? {
              icon: UserPlus,
              titel: 'Konto eröffnen',
              text: 'Das Konto ist kostenlos. Wissen, Aufgaben und Begrüssung passen Sie dort selbst an.',
          }
        : {
              icon: Mail,
              titel: 'Angebot anfragen',
              text: 'Wenn Sie weitermachen möchten, fragen Sie über das Formular auf dieser Seite ein Angebot an. Wir melden uns bei Ihnen.',
          },
    {
        icon: ClipboardList,
        titel: 'Einrichten',
        text: wennRegistrierung(
            'Sie prüfen, was der Assistent weiss, und testen ihn, bis alles stimmt. Auf Wunsch helfen wir persönlich.',
            'Wir übernehmen das Wissen aus Ihrer Website, prüfen es mit Ihnen und legen Begrüssung, Öffnungszeiten und Regeln fest.',
        ),
    },
    {
        icon: PhoneCall,
        titel: 'Aufschalten',
        text: wennRegistrierung(
            'Sie bestellen ein Paket auf Rechnung, InfraOne schaltet die Rufnummer frei. Ihre bestehende Nummer leiten Sie einfach um.',
            'Sie leiten Ihre bestehende Nummer um, immer oder nur in bestimmten Fällen. Oder Sie erhalten eine neue Nummer.',
        ),
    },
    {
        icon: MessageSquareText,
        titel: 'Im Alltag nutzen',
        text: 'Nach jedem Anruf eine Notiz per E-Mail. Wissen und Regeln passen wir an, wenn sich bei Ihnen etwas ändert.',
    },
];

const ohneMit = [
    {
        thema: 'Anruf während eines Kundentermins',
        ohne: 'Es klingelt ins Leere oder auf den Anrufbeantworter. Wer etwas Dringendes hat, ruft beim nächsten Betrieb an.',
        mit: 'Der Assistent nimmt ab, klärt das Anliegen und schickt Ihnen eine Notiz für den Rückruf.',
    },
    {
        thema: 'Anruf nach Feierabend',
        ohne: 'Eine Ansage nennt die Öffnungszeiten. Ob es ein Notfall war, wissen Sie erst am nächsten Morgen.',
        mit: 'Er beantwortet Fragen, nimmt Anliegen auf und meldet echte Notfälle sofort an Ihre Notfallnummer.',
    },
    {
        thema: 'Rückruf',
        ohne: 'Eine unbekannte Nummer in der Anrufliste, ohne Hinweis, worum es ging.',
        mit: 'Sie rufen zurück und kennen Name, Firma und Anliegen schon.',
    },
    {
        thema: 'Immer dieselben Fragen',
        ohne: 'Öffnungszeiten, Anfahrt, Leistungen: Jede Frage unterbricht die Arbeit.',
        mit: 'Er beantwortet wiederkehrende Fragen aus Ihrer Website und Ihren Angaben.',
    },
    {
        thema: 'Terminwunsch',
        ohne: 'Notiz auf einem Zettel, Rückruf, nochmals Rückruf.',
        // AUFTRAG-113/114: Satz wortgleich aus lib/in-entwicklung.ts, Badge für den Kalendereintrag
        mit: KALENDER_SATZ,
        inEntwicklung: true,
    },
];

const anwendungIcons = { erreichbarkeit: PhoneIncoming, auskunft: MessageSquareText, 'anliegen-erfassen': ClipboardList, terminbuchung: CalendarCheck, notfall: Siren } as const;
const branchenIcons = { elektriker: Zap, 'sanitaer-heizung': Wrench, arztpraxis: Stethoscope, treuhand: Briefcase, immobilien: Building2, garage: Car } as const;

const warumInfraOne = [
    { icon: Headset, titel: 'IT-Partner, nicht nur Software', text: 'InfraOne betreut rund 100 KMU in der IT. Den Assistenten richten wir mit Ihnen ein und bleiben Ansprechpartner im Betrieb.' },
    { icon: PhoneCall, titel: 'Eigene Telefonie', text: 'Cloud-Telefonie und Telefonanlage kommen ebenfalls von uns. Der Assistent wird bei Bedarf Teil Ihrer Anlage.' },
    { icon: MapPin, titel: 'Vor Ort in der Region', text: 'Standorte in Winterthur, Schaffhausen, Tägerwilen und Kleinandelfingen. Wenn es vor Ort etwas braucht, kommen wir vorbei.' },
    { icon: Server, titel: 'Betrieb in der Schweiz', text: 'Der Assistent läuft bei Infomaniak in Satigny, die Telefonie über Schweizer Provider.' },
];

/**
 * [10.12.2026] S2027-C: «Auf einen Blick» direkt nach dem Hero (Zielseite für Anzeigen): Problem, Lösung, für wen,
 * Kosten. Preise nur aus src/lib/ki-telefonassistent-preise.ts.
 */
const eckdaten = [
    {
        icon: PhoneIncoming,
        frage: 'Das Problem',
        titel: 'Anrufe, die niemand annimmt',
        text: 'Im Kundentermin, auf der Baustelle, in der Sprechstunde oder nach Feierabend klingelt es ins Leere, und wer etwas will, ruft beim Nächsten an.',
    },
    {
        icon: MessageSquareText,
        frage: 'Die Lösung',
        titel: `${PRODUKT} nimmt ab`,
        text: 'Beantwortet Fragen aus Ihrem Wissen, nimmt Anliegen auf und schickt Ihnen nach jedem Gespräch eine Notiz per E-Mail.',
    },
    {
        icon: Building2,
        frage: 'Für wen',
        titel: 'KMU in der Schweiz',
        text: 'Handwerk, Arztpraxen, Treuhand, Immobilien, Garagen: überall, wo das Team arbeitet, statt am Telefon zu sitzen.',
    },
    {
        icon: Receipt,
        frage: 'Kosten',
        titel: `ab ${WAEHRUNG} ${chf(abPreis())} pro Monat`,
        text: `${MWST_HINWEIS}, ${LAUFZEIT_HINWEIS}. Einrichtung einmalig ${WAEHRUNG} ${chf(EINRICHTUNG_EINMALIG)}. Der Testanruf ist kostenlos.`,
    },
];

export default function KiTelefonassistentPage() {
    const serviceSchema = generateKiTelefonassistentServiceSchema(BESCHREIBUNG);
    const hubFaq = faqNachIds(HUB_FAQ_IDS);
    // Turnstile nur, wenn Site-Key UND Secret gesetzt sind (sonst aus)
    const turnstileSiteKey =
        process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET ? process.env.TURNSTILE_SITE_KEY : undefined;
    // Begrüssungsvorschau: kurze Fassung wie beim Rückruf, passend zur gewählten Stimme.
    const begruessungNachStimme = (process.env.DEMO_BEGRUESSUNG_NACH_STIMME ?? '1').trim() === '1';

    return (
        <>
            <JsonLd daten={[serviceSchema, ...kiSeitenSchemas(KI_BASIS, `${PRODUKT}, ${GATTUNG} für Schweizer KMU`, BESCHREIBUNG, kiKrumen()), generateFAQSchema(faqFuerSchema(hubFaq))]} />

            <section id="live-test" data-telefon-demo="direkt" className="relative overflow-clip pt-6 pb-12 sm:pt-10 lg:pt-12 lg:pb-24 lg:min-h-[min(calc(100svh-5rem),62rem)] scroll-mt-20 max-md:pb-8">
                <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                    <div className="absolute inset-0 bg-gradient-to-b from-surface/70 via-background to-background" />
                    {/* weicher Lichtfleck als Verlauf statt blur-Filter (billiger zu malen, besseres LCP auf Mobilgeräten) */}
                    <div className="absolute -top-56 right-[-15%] w-[56rem] h-[56rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_14%,transparent),transparent)]" />
                </div>
                <div className="container mx-auto px-4 relative">
                    <KiDemo turnstileSiteKey={turnstileSiteKey} begruessungNachStimme={begruessungNachStimme}>
                        {/* [01.11.2026] AUFTRAG-116 (P4): Antwort-Kapsel (Texte in components/ki-telefonassistent/hub-texte.ts, Preis aus
                            der Preis-Konstante). [10.12.2026] S2027-C: H1 mit Produktname «OneCall AI» (farbig) plus Gattungsbegriff. */}
                        <p className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary">
                            <span className="relative flex w-2 h-2" aria-hidden="true">
                                <span className="absolute inset-0 rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
                                <span className="relative w-2 h-2 rounded-full bg-primary" />
                            </span>
                            {HUB_UEBERZEILE}
                        </p>
                        <h1 className="mt-4 text-[clamp(1.9rem,8vw,2.45rem)] leading-[1.075] sm:text-5xl lg:text-[3.1rem] xl:text-[3.6rem] font-bold tracking-[-0.035em] text-text-primary text-balance">
                            {/* Textinhalt = HUB_H1; ab lg Umbruch nach «OneCall AI:», damit «KI-Telefonassistent» nicht am Bindestrich bricht */}
                            <span className="text-primary-hover dark:text-primary">{PRODUKT}</span>
                            {HUB_H1.slice(PRODUKT.length, HUB_H1.indexOf(GATTUNG))}
                            <br className="hidden lg:inline" />
                            <span className="lg:whitespace-nowrap">{GATTUNG}</span>
                            {HUB_H1.slice(HUB_H1.indexOf(GATTUNG) + GATTUNG.length)}
                        </h1>
                        {/* [01.11.2026] AUFTRAG-116 (Nachtrag N1): Handy eine Schriftstufe kleiner (text-base), damit das
                            Eingabefeld #ki-demo-url bei 375×812 im ersten Bild bleibt (Ziel ≤ 600 px); Kapsel ungekürzt. */}
                        <p id="antwort" className="mt-4 text-base sm:text-lg text-text-secondary leading-relaxed max-w-[38rem]">
                            {hubAntwort()}
                        </p>
                        {/* [01.11.2026] AUFTRAG-116 (Nachtrag N1): zweiter Absatz erst ab sm sichtbar (bleibt im DOM) —
                            auf dem Handy erklärt sich das Eingabefeld direkt darunter selbst. */}
                        <p className="hidden sm:block mt-3 text-base text-text-secondary max-w-[38rem]">{HUB_TESTEN}</p>
                    </KiDemo>
                    {/* [01.11.2026] AUFTRAG-116 (Nachtrag N1): «Aktualisiert am …» unter dem Demo-Widget statt im Hero-Textblock,
                        damit es das Eingabefeld nicht nach unten drückt. */}
                    <Aktualisiert pfad={KI_BASIS} className="mt-8" />
                </div>
            </section>

            {/* [11.12.2026] S2027-D2: Untermenü der Seite (nur Handy), direkt nach dem Hero */}
            <Abschnittsleiste eintraege={ABSCHNITTE} />

            {/* [10.12.2026] S2027-C: Auf einen Blick — Problem, Lösung, für wen, Kosten; dann ein Hauptweg (Demo) und ein Nebenweg (Anfrage) */}
            <section id="ueberblick" aria-labelledby="ueberblick-titel" className="pb-16 lg:pb-24 scroll-mt-24 max-md:pt-8 max-md:pb-12">
                <div className="container mx-auto px-4">
                    <h2 id="ueberblick-titel" className="text-2xl md:text-3xl font-bold tracking-tight text-text-primary text-balance">
                        {PRODUKT} auf einen Blick
                    </h2>
                    <ul className="mt-6 rounded-3xl border border-border bg-card divide-y divide-border lg:divide-y-0 lg:divide-x lg:grid lg:grid-cols-4">
                        {eckdaten.map((e) => (
                            <li key={e.frage} className="flex gap-3.5 p-4 sm:p-5 lg:flex-col lg:gap-0 lg:p-7">
                                <span className="flex-shrink-0 w-10 h-10 lg:w-11 lg:h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center lg:mb-5" aria-hidden="true">
                                    <e.icon className="w-5 h-5" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-text-secondary">{e.frage}</span>
                                    <span className="mt-0.5 block text-base sm:text-lg font-bold leading-snug text-text-primary">{e.titel}</span>
                                    <span className="mt-1 block text-sm lg:text-[0.9375rem] leading-relaxed text-text-secondary">{e.text}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                        {/* natives <a> wegen des Hashs (Next-<Link> löst kein hashchange aus) */}
                        <Button variant="primary" size="lg" className="px-7" asChild>
                            <a href="#live-test" data-ueberblick-demo="">
                                <PhoneCall className="w-5 h-5" aria-hidden="true" />
                                Jetzt kostenlos testen
                            </a>
                        </Button>
                        <p className="text-text-secondary">
                            Lieber zuerst ein Gespräch?{' '}
                            <a href="#anfrage" data-anfrage-knopf="" className="font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2">
                                {ANFRAGE_TEXTE.cta}
                            </a>{' '}
                            oder <a href="tel:+41522221818" className="font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 whitespace-nowrap">052 222 18 18</a>
                        </p>
                    </div>
                </div>
            </section>

            {/* [10.12.2026] S2027-C: Prozessgrafik — wie ein Anruf entgegengenommen, verarbeitet, dokumentiert und bei Bedarf weitergeleitet wird */}
            <Abschnitt
                id="ablauf"
                titel={`So funktioniert ${PRODUKT} am Telefon`}
                intro={
                    <p>
                        Vom Klingeln bis zur Notiz in Ihrem Postfach: Der {GATTUNG} nimmt den Anruf entgegen, klärt das Anliegen, hält es fest und leitet je nach Paket weiter, was nicht warten kann.
                    </p>
                }
                hintergrund="surface"
                sprungziel
                kopfRechts={
                    <Link href={`${KI_BASIS}/funktionen`} className="inline-flex items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 whitespace-nowrap max-md:min-h-11">
                        Alle Funktionen
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                }
            >
                <AnrufAblauf />
            </Abschnitt>

            {/* Nutzen in drei Kacheln (S2027-D2: auf dem Handy Aufklappzeilen) */}
            <Abschnitt
                titel="Was der Assistent Ihrem Betrieb abnimmt"
                intro={
                    <p>
                        Der KI-Telefonassistent {PRODUKT} ist eine Telefonistin, die nie in der Pause ist: Er nimmt Anrufe an, wenn niemand Zeit hat, beantwortet Fragen aus Ihrem Wissen und hält fest, was Sie erledigen müssen. Für kleine und mittlere Betriebe in der Schweiz, die kein eigenes Sekretariat haben oder es entlasten wollen.
                    </p>
                }
            >
                <IconZeilen rasterKlasse="grid md:grid-cols-3 gap-5" eintraege={nutzen} />
            </Abschnitt>

            {/* Branchen (Anker #betriebe für das Menü «Für wen»; S2027-D2: auf dem Handy Wischreihe) */}
            <Abschnitt
                id="betriebe"
                titel="Für welche Betriebe"
                intro={<p>Überall, wo das Team arbeitet, statt am Telefon zu sitzen. Für sechs Branchen zeigen wir typische Anrufe und wie der Assistent sie behandelt.</p>}
                hintergrund="surface"
                sprungziel
                kopfRechts={
                    <Link href={`${KI_BASIS}/branchen`} className="inline-flex items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 whitespace-nowrap max-md:min-h-11">
                        Alle Branchen
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                }
            >
                <Wischreihe als="ul" label="Branchen" rasterKlasse="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {BRANCHEN.map((b) => {
                        const Icon = branchenIcons[b.slug];
                        return (
                            <li key={b.slug}>
                                <Link href={`${KI_BASIS}/branchen/${b.slug}`} className="group h-full flex gap-4 p-5 rounded-2xl bg-card border border-border hover:border-primary/50 transition-colors">
                                    <span className="flex-shrink-0 w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center" aria-hidden="true">
                                        <Icon className="w-5 h-5" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="flex items-center gap-1.5 font-bold text-text-primary group-hover:text-primary">
                                            {b.name}
                                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                                        </span>
                                        <span className="mt-1 block text-sm text-text-secondary leading-relaxed">{b.teaser}</span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </Wischreihe>
                <p className="mt-6 text-text-secondary max-md:mt-4">
                    Ihre Branche ist nicht dabei? Gastronomie, Coiffeur, Physiotherapie oder Beratung funktionieren nach demselben Prinzip.{' '}
                    <Link href="/kontakt" className="font-semibold text-text-primary underline underline-offset-4 decoration-primary">
                        Fragen Sie uns
                    </Link>
                    .
                </p>
            </Abschnitt>

            {/* Preise-Teaser (Werte aus der Preis-Konstante) */}
            <Abschnitt
                id="preise"
                titel="Preise"
                intro={<p>Pakete nach Gesprächsminuten und Funktionen, monatlich oder im Jahresabo. Der Testanruf ist kostenlos.</p>}
                sprungziel
            >
                <PreisTeaser />
                <Beratung anlass="Seite KI-Telefonassistent" className="mt-6 max-md:mt-4" />
            </Abschnitt>

            {/* [31.10.2026] AUFTRAG-114: direkte Anfrage ohne vorherigen Testanruf (nach dem Preis-Teaser) */}
            <AnfrageFormular hintergrund="surface" />

            {/* Ohne / Mit Assistent (S2027-D2: Sprungziel «Alltag», auf dem Handy Wischreihe) */}
            <Abschnitt
                id="alltag"
                titel="Ohne und mit Assistent"
                intro={<p>Was sich im Alltag ändert, sehen Sie am besten an den Momenten, in denen heute niemand abnimmt.</p>}
                sprungziel
            >
                <OhneMit zeilen={ohneMit} />
            </Abschnitt>

            {/* Mundart */}
            <Abschnitt titel="Versteht Mundart und antwortet auch so" hintergrund="surface">
                <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start max-md:gap-6">
                    <Prosa className="lg:col-span-7">
                        <p>
                            In der Deutschschweiz ist Mundart die Alltagssprache, auch am Telefon. Der Assistent versteht Schweizerdeutsch und spricht es auch. Anrufende müssen nicht auf Hochdeutsch umstellen, und wer lieber Hochdeutsch oder Englisch spricht, wird ebenso bedient.
                        </p>
                        <p>
                            Er arbeitet mit Sprach-zu-Sprach-KI: Er hört das Gesprochene und antwortet direkt, statt Text in Sprache umzuwandeln und Bausteine vorzulesen. Dialekte sind vielfältig, und nicht jeder Ausdruck aus jeder Region wird auf Anhieb verstanden. Im Testanruf ist Schweizerdeutsch deshalb noch als «in Erprobung» gekennzeichnet. Prüfen Sie ihn am besten mit Ihrem eigenen Dialekt.
                        </p>
                        <p>
                            <Link href={`${KI_BASIS}/schweizerdeutsch`}>Mehr zu Schweizerdeutsch und den Grenzen</Link>
                        </p>
                    </Prosa>
                    <div className="lg:col-span-5">
                        <Gespraech
                            sprache="gsw"
                            titel="So tönt es"
                            zeilen={[
                                { wer: 'anrufer', text: 'Grüezi, bi üs gheit immer wieder d Sicherig use. Chönd Sie emal verbicho?' },
                                { wer: 'assistent', text: 'Sicher. Isch nume ein Ruum betroffe oder s ganze Huus?' },
                                { wer: 'anrufer', text: 'Nume d Chuchi.' },
                                { wer: 'assistent', text: 'Guet, dänn nimm ich das als dringendi Störig uf. Wie isch Ihri Adrässe?' },
                            ]}
                        />
                        <p className="mt-3 text-sm text-text-secondary">Beispiel, gekürzt.</p>
                    </div>
                </div>
            </Abschnitt>

            {/* Anwendungen */}
            <Abschnitt
                titel="Wofür Betriebe ihn einsetzen"
                intro={<p>Sie können mit einer Aufgabe starten und später weitere dazunehmen. Jede Anwendung zeigt ein Beispielgespräch in Mundart und auf Hochdeutsch.</p>}
                kopfRechts={
                    <Link href={`${KI_BASIS}/anwendungen`} className="inline-flex items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 whitespace-nowrap max-md:min-h-11">
                        Alle Anwendungen
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                }
            >
                {/* S2027-D2: auf dem Handy Wischreihe (fünf Anwendungen zum Durchblättern) */}
                <Wischreihe label="Anwendungen" rasterKlasse="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
                    {ANWENDUNGEN.map((a) => (
                        // Hülle: Die Karte (h-full) streckt sich in der Wischreihe auf die Höhe der höchsten Karte
                        <div key={a.slug}>
                            <IconKachel icon={anwendungIcons[a.slug]} titel={a.name} href={`${KI_BASIS}/anwendungen/${a.slug}`}>
                                {a.teaser}
                            </IconKachel>
                        </div>
                    ))}
                </Wischreihe>
            </Abschnitt>

            {/* Vom Testanruf zum eigenen Assistenten: sechs Schritte */}
            <Abschnitt
                id="so-funktioniert-es"
                titel="Vom Testanruf zum eigenen Assistenten"
                intro={
                    REGISTRIERUNG_AKTIV ? (
                        <p>Die ersten zwei Schritte machen Sie oben auf dieser Seite. Danach eröffnen Sie ein kostenloses Konto und richten den Assistenten für Ihren Betrieb ein.</p>
                    ) : (
                        <p>Die ersten zwei Schritte machen Sie oben auf dieser Seite selbst: Website eingeben, Anruf annehmen. Danach fragen Sie ein Angebot an, und wir richten den Assistenten mit Ihnen für Ihren Betrieb ein.</p>
                    )
                }
                hintergrund="surface"
                sprungziel
                kopfRechts={
                    <Link href={`${KI_BASIS}/so-funktioniert-es`} className="inline-flex items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 whitespace-nowrap max-md:min-h-11">
                        Ablauf im Detail
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                }
            >
                <Schrittfolge schritte={schritte} spalten={3} />
            </Abschnitt>

            {/* Warum InfraOne (S2027-D2: auf dem Handy Aufklappzeilen) */}
            <Abschnitt
                titel="Warum mit InfraOne"
                intro={<p>InfraOne ist ein IT-Dienstleister aus Winterthur. {PRODUKT} ist für uns kein Einzelprodukt, sondern Teil von Telefonie und IT, die wir für KMU betreiben.</p>}
            >
                <IconZeilen rasterKlasse="grid sm:grid-cols-2 xl:grid-cols-4 gap-5" eintraege={warumInfraOne} />
            </Abschnitt>

            {/* Vertrauen: Datenschutz und Technik */}
            <section className="py-16 lg:py-24 bg-surface max-md:py-12">
                <div className="container mx-auto px-4">
                    <div className="rounded-3xl border border-border bg-card p-6 md:p-10 grid lg:grid-cols-12 gap-8 lg:gap-12 max-md:p-5 max-md:gap-6">
                        <div className="lg:col-span-7">
                            <span className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 max-md:w-11 max-md:h-11 max-md:rounded-xl max-md:mb-4" aria-hidden="true">
                                <ShieldCheck className="w-7 h-7 max-md:w-5 max-md:h-5" />
                            </span>
                            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-text-primary mb-5 max-md:mb-4">Datenschutz, offen erklärt</h2>
                            <Prosa>
                                {/* [31.10.2026] AUFTRAG-114: Namen der KI-Anbieter nur noch in der Datenschutzerklärung */}
                                <p>
                                    Der Assistent läuft auf Servern in der Schweiz, bei Infomaniak in Satigny, die Telefonie über Schweizer Provider. <KiAnbieterSatz />
                                </p>
                                <p>
                                    Gespräche werden nicht aufgezeichnet. Sie erhalten Transkript und Zusammenfassung per E-Mail. Einen Auftragsverarbeitungsvertrag nach Schweizer Datenschutzgesetz erhalten Sie auf Anfrage.
                                </p>
                            </Prosa>
                        </div>
                        <ul className="lg:col-span-5 space-y-3 self-center">
                            <li>
                                <Link href={`${KI_BASIS}/sicherheit-datenschutz`} className="group flex items-center justify-between gap-4 rounded-2xl border border-border p-5 hover:border-primary/50 transition-colors">
                                    <span>
                                        <span className="block font-semibold text-text-primary group-hover:text-primary">Sicherheit und Datenschutz</span>
                                        <span className="block text-sm text-text-secondary">Wo was läuft, was erfasst wird, AVV</span>
                                    </span>
                                    <ArrowRight className="w-5 h-5 flex-shrink-0 text-primary" aria-hidden="true" />
                                </Link>
                            </li>
                            <li>
                                <Link href="/datenschutz#testanruf-ki-telefonassistent" className="group flex items-center justify-between gap-4 rounded-2xl border border-border p-5 hover:border-primary/50 transition-colors">
                                    <span>
                                        <span className="block font-semibold text-text-primary group-hover:text-primary">Datenschutzhinweise zum Testanruf</span>
                                        <span className="block text-sm text-text-secondary">Was mit Website und Nummer passiert</span>
                                    </span>
                                    <ArrowRight className="w-5 h-5 flex-shrink-0 text-primary" aria-hidden="true" />
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* FAQ-Auszug */}
            <Abschnitt
                id="fragen"
                titel="Häufige Fragen"
                sprungziel
                kopfRechts={
                    <Link href={`${KI_BASIS}/faq`} className="inline-flex items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 whitespace-nowrap max-md:min-h-11">
                        Alle Fragen
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                }
            >
                <FaqListe eintraege={hubFaq} />
            </Abschnitt>

            {/* Weiterlesen: interne Verlinkung */}
            <Querverweise
                links={[
                    { titel: 'Vergleich', text: 'KI-Assistent, Anrufbeantworter, Telefonservice, Sekretariat oder Sprachmenü?', href: `${KI_BASIS}/vergleich`, icon: Scale },
                    { titel: 'So funktioniert es', text: 'Vom Testanruf zum eigenen Assistenten, Schritt für Schritt.', href: `${KI_BASIS}/so-funktioniert-es`, icon: ClipboardList },
                    { titel: 'Glossar', text: 'Sprach-zu-Sprach-KI, Rufumleitung, vPBX und weitere Begriffe erklärt.', href: `${KI_BASIS}/glossar`, icon: BookOpen },
                    { titel: 'Cloud-Telefonie', text: 'Telefonanlage aus der Cloud, in die sich der Assistent einfügt.', href: '/cloud-telefonie', icon: PhoneCall },
                    { titel: 'IT-Support', text: 'Hilfe per Fernwartung und vor Ort, für KMU in der Ostschweiz.', href: '/it-support', icon: Headset },
                    { titel: 'Kontakt', text: 'Erstgespräch vereinbaren oder direkt anrufen.', href: '/kontakt', icon: Mail },
                ]}
            />

            {/* Abschluss-CTA */}
            <AbschlussCta
                titel={`Bereit für Ihren eigenen ${GATTUNG}en?`}
                text={`Testen Sie ${PRODUKT} oben mit Ihrer Website, kostenlos und ohne Anmeldung. Oder sprechen Sie direkt mit uns über Ihren Betrieb.`}
                liveHref="#live-test"
                anfrageHref="#anfrage"
            />
        </>
    );
}
