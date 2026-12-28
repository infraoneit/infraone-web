import Link from 'next/link';
import {
    BookOpenCheck,
    Building2,
    FileText,
    Globe,
    ListChecks,
    Mail,
    MessageSquareText,
    PhoneCall,
    PhoneForwarded,
    RefreshCw,
    Settings2,
    ShieldCheck,
    UserPlus,
} from 'lucide-react';
import { BASE_URL } from '@/lib/constants';
import { generateHowToSchema } from '@/lib/seo/schema';
import { kiMetadata } from '@/components/ki-telefonassistent/meta';
import { JsonLd } from '@/components/ki-telefonassistent/JsonLd';
import { kiKrumen, kiSeitenSchemas } from '@/components/ki-telefonassistent/Brotkrumen';
import { Abschnitt, AbschlussCta, Hakenliste, Prosa, Querverweise, SeitenKopf, Schrittfolge, type Schritt } from '@/components/ki-telefonassistent/Bausteine';
import { KI_BASIS } from '@/components/ki-telefonassistent/seiten';
import { inEntwicklung } from '@/lib/in-entwicklung';
import { AnrufAblauf } from '@/components/ki-telefonassistent/AnrufAblauf';
import { PRODUKT } from '@/lib/ki-produkt';
import { REGISTRIERUNG_AKTIV, wennRegistrierung } from '@/lib/onecall-registrierung';
import { registrierenHref } from '@/lib/onecall-adressen';
import { BROWSER_STIMME_AKTIV } from '@/lib/onecall-stimme';
import { Beratung } from '@/components/ki-telefonassistent/Beratung';
// [11.12.2026] S2027-D2 Los 1: Handy-Ansicht verdichten (ab 768 px unverändert)
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import mobil from '@/components/mobil/mobil.module.css';

/** S2027-D2: Untermenü auf dem Handy («Was Sie bereithalten sollten» gehört zum Eintrag «Dauer») */
const ABSCHNITTE: AbschnittsEintrag[] = [
    { id: 'live-testen', label: 'Testen' },
    { id: 'einrichten', label: 'Einrichten' },
    { id: 'betrieb', label: 'Betrieb' },
    { id: 'anruf', label: 'Anruf' },
    { id: 'dauer', label: 'Dauer' },
];

const PFAD = `${KI_BASIS}/so-funktioniert-es`;
const TITEL = 'So funktioniert der KI-Telefonassistent | InfraOne';
const BESCHREIBUNG =
    'Vom kostenlosen Testanruf über die Einrichtung mit Website-Scan, Wissen und Rufumleitung bis zum Betrieb: So kommen Sie zu Ihrem KI-Telefonassistenten.';

export const metadata = kiMetadata({ pfad: PFAD, titel: TITEL, beschreibung: BESCHREIBUNG });

const testSchritte: Schritt[] = [
    { icon: Globe, titel: 'Website eingeben', text: 'Auf der Seite KI-Telefonassistent geben Sie Ihre Website-Adresse ein. Wir lesen die öffentlichen Seiten: Leistungen, Kontakt, Öffnungszeiten, Logo und Farben.' },
    { icon: PhoneCall, titel: 'Aufgaben wählen', text: 'Sie tippen an, was der Assistent tun soll, zum Beispiel Fragen beantworten oder Termine aufnehmen. Dazu Sprache und Telefonnummer. Das geht schon, während die Website gelesen wird.' },
    {
        icon: MessageSquareText,
        titel: BROWSER_STIMME_AKTIV ? 'Mit ihm sprechen' : 'Der Assistent ruft an',
        text: `${BROWSER_STIMME_AKTIV ? 'Er ruft Sie an, oder Sie sprechen direkt im Browser mit ihm. ' : ''}Er stellt Ihre Firma vor, beantwortet Fragen und nimmt ein Anliegen auf. Kostenlos, ohne Anmeldung, zwei Tests pro Gerät und Tag.`,
    },
    // Registrierung nur mit Build-Schalter NEXT_PUBLIC_ONECALL_REGISTRATION=1; sonst bleibt der Weg über das Anfrageformular (#anfrage)
    REGISTRIERUNG_AKTIV
        ? {
              icon: UserPlus,
              titel: 'Konto eröffnen',
              text: (
                  <>
                      Gefällt Ihnen der Assistent, eröffnen Sie ein{' '}
                      <a href={registrierenHref()} className="text-text-primary underline underline-offset-4 decoration-primary">
                          kostenloses Konto
                      </a>. Ihre Website ist der Anfang, den Rest passen Sie selbst an.
                  </>
              ),
          }
        : {
              icon: Mail,
              titel: 'Angebot anfragen',
              text: (
                  <>
                      Gefällt Ihnen der Assistent, fragen Sie über das{' '}
                      <a href={`${KI_BASIS}#anfrage`} className="text-text-primary underline underline-offset-4 decoration-primary">
                          Anfrageformular
                      </a>{' '}
                      ein Angebot an. Wir melden uns bei Ihnen.
                  </>
              ),
          },
];

const einrichtung: Array<Schritt & { id: string }> = [
    { id: 'website-scan', icon: Globe, titel: 'Website-Scan', text: 'Ausgangspunkt ist Ihre Website. Leistungen, Öffnungszeiten, Kontakt und Abläufe werden zum Grundwissen des Assistenten.' },
    { id: 'wissen-pruefen', icon: BookOpenCheck, titel: 'Wissen prüfen', text: 'Sie prüfen das Wissen und ergänzen, was nicht online steht: Abläufe, häufige Fragen, Parkplätze. Und Sie schliessen Themen aus, die er nicht behandeln soll.' },
    { id: 'begruessung', icon: MessageSquareText, titel: 'Begrüssung und Haltung', text: 'Begrüssungstext, Sprache, förmlich oder locker, Ihr Text für die Zeit ausserhalb der Öffnungszeiten. Bei Bedarf mehrere Agenten, etwa für Tag und Nacht.' },
    // AUFTRAG-114: SMS-Bestätigung verfügbar (Kalendereintrag: Badge in der Checkliste unten)
    { id: 'regeln', icon: Settings2, titel: 'Regeln festlegen', text: 'Wohin er weiterleitet, was als Notfall gilt und an welche Nummer er Notfälle meldet, wer die Notizen und Terminwünsche erhält und ob Anrufende eine SMS-Bestätigung bekommen.' },
    { id: 'rufumleitung', icon: PhoneForwarded, titel: 'Rufumleitung oder Nummer', text: 'Sie leiten Ihre Nummer um (immer, bei besetzt, nach einigen Klingeltönen oder ausserhalb der Öffnungszeiten) oder Sie erhalten eine neue Nummer. Mit Cloud-Telefonie von InfraOne direkt in der Anlage.' },
    { id: 'freigabe', icon: ShieldCheck, titel: 'Testen und freigeben', text: 'Sie rufen selbst an und hören, wie der Assistent antwortet. Erst nach Ihrer Freigabe nimmt er echte Anrufe an.' },
];

const betrieb: Schritt[] = [
    { icon: Mail, titel: 'Notiz nach jedem Gespräch', text: 'Name, Firma, Anliegen, Rückrufnummer, Zusammenfassung und Transkript per E-Mail.' },
    { icon: RefreshCw, titel: 'Anpassen, wenn sich etwas ändert', text: 'Ferien, neue Leistungen, andere Notfallregeln im Winter: Wissen und Regeln passen wir an.' },
    { icon: FileText, titel: 'Lücken schliessen', text: 'Die Transkripte zeigen, welche Fragen der Assistent noch nicht beantworten konnte. Daraus wird neues Wissen.' },
];

const bereithalten = [
    'die Adresse Ihrer Website',
    'Öffnungszeiten, auch an Feiertagen und in den Ferien',
    'häufige Fragen Ihrer Kundschaft und Ihre Antworten',
    'Themen, über die der Assistent nicht sprechen soll',
    'die Nummer für Weiterleitungen und die Notfallnummer',
    'die E-Mail-Adressen, an die die Notizen gehen',
    // AUFTRAG-113: Kalendereintrag in Entwicklung (Zusatz → Badge in der Hakenliste)
    inEntwicklung('Zugang zum Microsoft-365-Kalender für den Kalendereintrag'),
    'Zugang zur Telefonanlage oder zum Anbieter für die Rufumleitung',
];

export default function SoFunktioniertEsSeite() {
    const krumen = kiKrumen({ name: 'So funktioniert es', pfad: PFAD });
    const howTo = generateHowToSchema(`${BASE_URL}${PFAD}`, 'Einen KI-Telefonassistenten für Ihren Betrieb einrichten', BESCHREIBUNG, [
        { name: 'Website scannen', text: 'Auf der Seite KI-Telefonassistent die eigene Website eingeben; aus Leistungen, Kontakt, Öffnungszeiten, Logo und Farben entsteht der Testassistent.', anker: 'live-testen' },
        { name: 'Testanruf', text: 'Telefonnummer eingeben und Sprache wählen; der Assistent ruft an, stellt die Firma vor, beantwortet Fragen und nimmt ein Anliegen auf.', anker: 'live-testen' },
        REGISTRIERUNG_AKTIV
            ? { name: 'Konto eröffnen', text: 'Ein kostenloses OneCall-Konto eröffnen und den Assistenten dort selbst anpassen.', anker: 'live-testen' }
            : { name: 'Angebot anfragen', text: 'Über das Anfrageformular auf der Seite KI-Telefonassistent ein Angebot anfragen; InfraOne meldet sich für das Erstgespräch.', anker: 'live-testen' },
        ...einrichtung.map((s) => ({ name: `Einrichtung: ${s.titel}`, text: String(s.text), anker: s.id })),
        { name: 'Im Alltag nutzen', text: 'Nach jedem Gespräch eine Notiz per E-Mail; Wissen und Regeln werden angepasst, wenn sich etwas ändert.', anker: 'betrieb' },
    ]);

    return (
        <>
            <JsonLd daten={[...kiSeitenSchemas(PFAD, 'So funktioniert der KI-Telefonassistent', BESCHREIBUNG, krumen), howTo]} />

            {/* [01.11.2026] AUFTRAG-116: pfad für «Aktualisiert am …» in der Brotkrumen-Zeile */}
            <SeitenKopf
                pfad={PFAD}
                krumen={krumen}
                eyebrow="So funktioniert es"
                titel="Vom Testanruf zum eigenen KI-Telefonassistenten"
                lead={
                    <p>
                        In drei Phasen kommen Sie zu Ihrem KI-Telefonassistenten: Sie testen ihn live mit Ihrer Website, {wennRegistrierung('Sie richten ihn im Konto ein', 'wir richten ihn gemeinsam mit Ihnen ein')}, und danach nimmt er im Alltag Anrufe für Sie an. Diese Seite zeigt jeden Schritt und was Sie dafür bereithalten.
                    </p>
                }
                unterLead={
                    <ol className="mt-8 flex flex-wrap gap-2 text-sm font-medium max-md:mt-6">
                        {[
                            ['#live-testen', '1. Live testen'],
                            ['#einrichten', '2. Einrichten'],
                            ['#betrieb', '3. Betrieb'],
                        ].map(([href, text]) => (
                            <li key={href}>
                                <a href={href} className="inline-flex rounded-full border border-border bg-card px-3.5 py-1.5 text-text-primary hover:border-primary/60 hover:text-primary transition-colors max-md:min-h-11 max-md:items-center">
                                    {text}
                                </a>
                            </li>
                        ))}
                    </ol>
                }
            />

            {/* S2027-D2: Untermenü der Seite (nur Handy), direkt nach dem Seitenkopf */}
            <Abschnittsleiste eintraege={ABSCHNITTE} />

            <Abschnitt
                id="live-testen"
                titel="Phase 1: Live testen"
                intro={
                    <p>
                        Hören Sie zuerst, wie Ihr eigener Assistent klingt. Die Demo baut ihn aus Ihrer Website, ohne Anmeldung und ohne Kosten.
                    </p>
                }
                hintergrund="surface"
                sprungziel
            >
                <Schrittfolge schritte={testSchritte} />
                <p className="mt-8 max-md:mt-5">
                    <Link href={KI_BASIS} className="inline-flex items-center gap-2 font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2 max-md:min-h-11">
                        Zum Testanruf
                    </Link>
                </p>
            </Abschnitt>

            <Abschnitt
                id="einrichten"
                titel="Phase 2: Einrichten"
                intro={
                    <p>
                        Aus dem Testassistenten wird Ihr Assistent: mit geprüftem Wissen, Ihrer Begrüssung, Ihren Regeln und Ihrer Nummer. {wennRegistrierung('Sie machen das im Konto selbst oder lassen es sich von uns zeigen. Bezahlt wird auf Rechnung, die Rufnummer schaltet InfraOne nach der Bestellung frei.', 'Wir führen durch jeden Schritt, Sie entscheiden.')}
                    </p>
                }
                sprungziel
            >
                {/* S2027-D2: auf dem Handy schlichte Zeilen mit Trennlinie (Nummer links neben Titel und Text, Symbol aus);
                    Anker der HowTo-Schritte bleiben und landen unter Kopfzeile und Leiste */}
                <ol className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 max-md:gap-0 max-md:border-t max-md:border-border">
                    {einrichtung.map((s, i) => (
                        <li
                            key={s.id}
                            id={s.id}
                            className={`h-full rounded-2xl border border-border bg-card p-6 scroll-mt-24 max-md:grid max-md:grid-cols-[2.25rem_minmax(0,1fr)] max-md:items-start max-md:gap-x-3.5 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-4 ${mobil.sprungziel}`}
                        >
                            <div className="flex items-center gap-3 mb-4 max-md:row-span-2 max-md:mb-0">
                                <span className="w-9 h-9 rounded-full bg-primary text-white font-bold flex items-center justify-center text-sm" aria-hidden="true">
                                    {i + 1}
                                </span>
                                {s.icon && <s.icon className="w-5 h-5 text-primary max-md:hidden" aria-hidden="true" />}
                            </div>
                            <h3 className="text-lg font-bold text-text-primary mb-2 max-md:mb-1 max-md:pt-1 max-md:leading-7">
                                <span className="sr-only">Schritt {i + 1}: </span>
                                {s.titel}
                            </h3>
                            <p className="text-text-secondary leading-relaxed max-md:text-[0.9375rem]">{s.text}</p>
                        </li>
                    ))}
                </ol>
                <Beratung anlass="Seite So funktioniert es" className="mt-8 max-md:mt-5" />
            </Abschnitt>

            <Abschnitt id="betrieb" titel="Phase 3: Betrieb" intro={<p>Im Alltag merken Sie vom Assistenten vor allem eines: die Notizen in Ihrem Postfach. Er bleibt aber nicht stehen.</p>} hintergrund="surface" sprungziel>
                <Schrittfolge schritte={betrieb} spalten={3} />
                <Prosa className="mt-10 max-md:mt-6">
                    <p>
                        Für Fragen im Betrieb erreichen Sie InfraOne unter <a href="tel:+41522221818">052 222 18 18</a> oder per E-Mail an <a href="mailto:info@infraone.ch">info@infraone.ch</a>. Als IT-Dienstleister mit Standorten in Winterthur, Schaffhausen, Tägerwilen und Kleinandelfingen kümmern wir uns auf Wunsch auch um Telefonanlage und IT rundherum.
                    </p>
                </Prosa>
            </Abschnitt>

            {/* [10.12.2026] S2027-C: Prozessgrafik — was im Betrieb bei jedem Anruf passiert */}
            <Abschnitt
                id="anruf"
                titel={`Was bei einem Anruf passiert`}
                intro={<p>So nimmt {PRODUKT} im Betrieb einen Anruf entgegen, verarbeitet und dokumentiert ihn und leitet bei Bedarf weiter. Die Regeln dafür legen Sie in Phase 2 fest.</p>}
                sprungziel
            >
                <AnrufAblauf />
            </Abschnitt>

            <Abschnitt id="dauer" titel="Wie lange dauert das?" sprungziel>
                <Prosa>
                    <p>
                        Den Testanruf starten Sie selbst auf der Seite KI-Telefonassistent. Für die Einrichtung nennen wir bewusst keine Pauschalzeit: Sie hängt vor allem davon ab, wie schnell das Wissen geprüft ist, die Regeln feststehen und die Rufumleitung eingerichtet ist. Im Erstgespräch erhalten Sie einen konkreten Termin.
                    </p>
                    <p>
                        Schneller geht es, wenn Sie die Punkte unten schon bereithalten. Nichts davon ist Voraussetzung für das erste Gespräch.
                    </p>
                </Prosa>
            </Abschnitt>

            <Abschnitt titel="Was Sie bereithalten sollten" hintergrund="surface">
                <Hakenliste punkte={bereithalten} spalten={2} />
            </Abschnitt>

            <Querverweise
                links={[
                    { titel: 'Funktionen', text: 'Was der Assistent nach der Einrichtung alles kann.', href: `${KI_BASIS}/funktionen`, icon: ListChecks },
                    { titel: 'Sicherheit und Datenschutz', text: 'Wo der Assistent läuft und was mit den Daten passiert.', href: `${KI_BASIS}/sicherheit-datenschutz`, icon: ShieldCheck },
                    { titel: 'Branchen', text: 'Beispiele für die Einrichtung in sechs Branchen.', href: `${KI_BASIS}/branchen`, icon: Building2 },
                ]}
            />

            <AbschlussCta />
        </>
    );
}
