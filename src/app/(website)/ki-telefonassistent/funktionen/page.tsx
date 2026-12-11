import Link from 'next/link';
import { ArrowRight, Ban, Building2, FileText, ListChecks } from 'lucide-react';
import { kiMetadata } from '@/components/ki-telefonassistent/meta';
import { JsonLd } from '@/components/ki-telefonassistent/JsonLd';
import { kiKrumen, kiSeitenSchemas } from '@/components/ki-telefonassistent/Brotkrumen';
import { Abschnitt, AbschlussCta, Querverweise, SeitenKopf } from '@/components/ki-telefonassistent/Bausteine';
import { Gespraech } from '@/components/ki-telefonassistent/Gespraech';
import { FUNKTIONS_GRUPPEN } from '@/components/ki-telefonassistent/inhalte/funktionen';
import { KI_BASIS } from '@/components/ki-telefonassistent/seiten';
import { InEntwicklungBadge } from '@/components/ki-telefonassistent/InEntwicklung';
import { MitKiAnbieterLink } from '@/components/ki-telefonassistent/KiAnbieter';
import { generateItemListSchema } from '@/lib/seo/schema';
import { PRODUKT } from '@/lib/ki-produkt';
// [11.12.2026] S2027-D2 Los 1: Handy-Ansicht verdichten (ab 768 px unverändert)
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import { Wischreihe } from '@/components/mobil/Wischreihe';
import { WischZeile } from '@/components/mobil/WischZeile';
import { Aufklappzeile, Aufklappzeilen } from '@/components/mobil/Aufklappzeilen';
import mobil from '@/components/mobil/mobil.module.css';

/**
 * S2027-D2: Untermenü auf dem Handy (höchstens sechs Einträge für neun Gruppen; Gruppen ohne Eintrag gehören zum Eintrag
 * davor: Mundart und Sprachen zu «Gespräch», Benachrichtigung zu «Notfall», Telefonie zu «Wissen», «bewusst nicht» zu
 * «Sicherheit»). Alle neun Gruppen bleiben über die Themen-Chips im Seitenkopf erreichbar.
 */
const ABSCHNITTE: AbschnittsEintrag[] = [
    { id: 'gespraechsfuehrung', label: 'Gespräch' },
    { id: 'anliegen', label: 'Anliegen' },
    { id: 'termine', label: 'Termine' },
    { id: 'weiterleitung', label: 'Notfall' },
    { id: 'wissen', label: 'Wissen' },
    { id: 'sicherheit', label: 'Sicherheit' },
];

const PFAD = `${KI_BASIS}/funktionen`;
const TITEL = `Funktionen des KI-Telefonassistenten ${PRODUKT} | InfraOne`;
const BESCHREIBUNG =
    // AUFTRAG-114: SMS-Bestätigung wieder verfügbar
    'Alle Funktionen des KI-Telefonassistenten: Mundart, Anliegen erfassen, Terminwünsche, Weiterleitung, Notfall, SMS, Wissen aus der Website und Telefonie.';

export const metadata = kiMetadata({ pfad: PFAD, titel: TITEL, beschreibung: BESCHREIBUNG });

const nichtTun = [
    { titel: 'Keine Zusagen ausserhalb Ihres Wissens', text: 'Er antwortet aus dem, was Sie freigeben. Fehlt etwas, nimmt er das Anliegen für einen Rückruf auf.' },
    { titel: 'Keine Beratung bei ausgeschlossenen Themen', text: 'Medizinische, rechtliche oder technische Ratschläge schliessen Sie aus, wenn Sie das wollen. Dann verweist er an Ihr Team.' },
    { titel: 'Keine Tonaufnahmen', text: 'Gespräche werden nicht aufgezeichnet. Es entstehen Transkript und Zusammenfassung.' },
    { titel: 'Kein Ersatz für Ihre Fachleute', text: 'Er nimmt ab, sortiert und hält fest. Entscheiden, beraten und reparieren bleibt bei Ihnen.' },
];

export default function FunktionenSeite() {
    const krumen = kiKrumen({ name: 'Funktionen', pfad: PFAD });
    const itemList = generateItemListSchema(
        FUNKTIONS_GRUPPEN.flatMap((g) => g.funktionen.map((f) => f.titel)),
        'Funktionen des KI-Telefonassistenten',
    );

    return (
        <>
            <JsonLd daten={[...kiSeitenSchemas(PFAD, 'Funktionen des KI-Telefonassistenten', BESCHREIBUNG, krumen), itemList]} />

            {/* [01.11.2026] AUFTRAG-116: pfad für «Aktualisiert am …» in der Brotkrumen-Zeile */}
            <SeitenKopf
                pfad={PFAD}
                krumen={krumen}
                eyebrow="Funktionen"
                titel={`Was der KI-Telefonassistent ${PRODUKT} kann`}
                lead={
                    <p>
                        Der KI-Telefonassistent nimmt Anrufe für Ihren Betrieb entgegen, beantwortet Fragen und hält Anliegen fest, auf Schweizerdeutsch, Hochdeutsch oder Englisch. Hier finden Sie alle Funktionen nach Themen geordnet, jeweils mit einem kurzen Beispiel, wie es sich am Telefon anhört.
                    </p>
                }
                unterLead={
                    <nav aria-label="Funktionsgruppen" className="mt-8 max-md:mt-6">
                        {/* S2027-D2: auf dem Handy eine wischbare Zeile statt vier Zeilen Chips */}
                        <WischZeile className="flex flex-wrap gap-2">
                            {FUNKTIONS_GRUPPEN.map((g) => (
                                <li key={g.id}>
                                    {/* natives <a>: Sprung auf derselben Seite */}
                                    <a
                                        href={`#${g.id}`}
                                        className="inline-flex items-center rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-text-primary hover:border-primary/60 hover:text-primary transition-colors max-md:min-h-11"
                                    >
                                        {g.titel}
                                    </a>
                                </li>
                            ))}
                        </WischZeile>
                    </nav>
                }
            />

            {/* S2027-D2: Untermenü der Seite (nur Handy), direkt nach dem Seitenkopf */}
            <Abschnittsleiste eintraege={ABSCHNITTE} />

            {FUNKTIONS_GRUPPEN.map((g, gi) => (
                <Abschnitt key={g.id} id={g.id} titel={g.titel} intro={<p>{g.intro}</p>} hintergrund={gi % 2 === 0 ? 'surface' : 'background'} sprungziel>
                    {/* S2027-D2: auf dem Handy Wischreihe (Funktionen der Gruppe zum Durchblättern), ab 768 px das bisherige Raster */}
                    <Wischreihe label={g.titel} rasterKlasse={`grid gap-5 ${g.funktionen.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
                        {g.funktionen.map((f) => (
                            <div key={f.id}>
                                {/* mobil.sprungziel: Sprung auf #funktion landet auf dem Handy unter Kopfzeile und Leiste */}
                                <article id={f.id} className={`h-full flex flex-col rounded-2xl border border-border bg-card p-6 scroll-mt-24 max-md:p-5 ${mobil.sprungziel}`}>
                                    <h3 className="text-xl font-bold text-text-primary max-md:text-lg max-md:leading-snug">{f.titel}</h3>
                                    {/* AUFTRAG-113/114: Badge nur noch für den Kalendereintrag */}
                                    {f.inEntwicklung && <InEntwicklungBadge className="mt-2 w-fit" />}
                                    {/* AUFTRAG-114: «Datenschutzerklärung» im KI-Anbieter-Satz verlinkt */}
                                    <p className="mt-2 text-text-secondary leading-relaxed max-md:text-[0.9375rem]">
                                        <MitKiAnbieterLink text={f.text} />
                                    </p>
                                    <p className="mt-5 mb-2 text-xs font-semibold text-text-secondary max-md:mt-4">So hört es sich an</p>
                                    <Gespraech sprache={f.beispiel.sprache} zeilen={f.beispiel.zeilen} titel="Hörbeispiel" kompakt className="bg-background" />
                                    {f.link && (
                                        <Link href={f.link.href} className="mt-auto pt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-hover dark:text-primary max-md:pt-3 max-md:min-h-14">
                                            {f.link.text}
                                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                        </Link>
                                    )}
                                </article>
                            </div>
                        ))}
                    </Wischreihe>
                </Abschnitt>
            ))}

            {/* S2027-D2: auf dem Handy Aufklappzeilen (Symbol, Titel, Pfeil), ab 768 px dieselben Karten */}
            <Abschnitt titel="Was der Assistent bewusst nicht tut" intro={<p>Ein guter Assistent kennt seine Grenzen. Diese hier sind Absicht.</p>} hintergrund="surface">
                <Aufklappzeilen als="ul" rasterKlasse="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 max-md:grid-cols-1!">
                    {nichtTun.map((n, i) => (
                        <Aufklappzeile
                            als="li"
                            key={n.titel}
                            offen={i === 0}
                            karteKlasse="h-full rounded-2xl border border-border bg-card p-6"
                            titelKlasse="font-bold text-text-primary mb-2"
                            titelAbstand="mt-4"
                            symbol={<Ban className="w-5 h-5 text-text-secondary" aria-hidden="true" />}
                            titel={n.titel}
                        >
                            <p className="text-text-secondary leading-relaxed">{n.text}</p>
                        </Aufklappzeile>
                    ))}
                </Aufklappzeilen>
            </Abschnitt>

            <Querverweise
                titel="Funktionen im Einsatz"
                hintergrund="background"
                links={[
                    { titel: 'Anwendungen', text: 'Erreichbarkeit, Auskunft, Anliegen, Termine und Notfall mit Beispielgesprächen.', href: `${KI_BASIS}/anwendungen`, icon: ListChecks },
                    { titel: 'Branchen', text: 'Wie Elektriker, Praxen, Garagen und andere den Assistenten nutzen.', href: `${KI_BASIS}/branchen`, icon: Building2 },
                    { titel: 'Preise', text: 'Welche Funktionen in welchem Paket stecken.', href: `${KI_BASIS}/preise`, icon: FileText },
                ]}
            />

            <AbschlussCta />
        </>
    );
}
