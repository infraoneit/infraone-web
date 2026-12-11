import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
    ShieldCheck,
    CalendarCheck,
    ClipboardList,
    Cloud,
    MessageSquareText,
    PhoneForwarded,
    PhoneIncoming,
    Siren,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { kiMetadata } from '@/components/ki-telefonassistent/meta';
import { JsonLd } from '@/components/ki-telefonassistent/JsonLd';
import { kiKrumen, kiSeitenSchemas } from '@/components/ki-telefonassistent/Brotkrumen';
import { Abschnitt, AbschlussCta, Prosa, Querverweise, SeitenKopf, type LinkKarte } from '@/components/ki-telefonassistent/Bausteine';
import { GespraechPaar } from '@/components/ki-telefonassistent/Gespraech';
import { BRANCHEN, branche } from '@/components/ki-telefonassistent/inhalte/branchen';
import { anwendung } from '@/components/ki-telefonassistent/inhalte/anwendungen';
import { KI_BASIS } from '@/components/ki-telefonassistent/seiten';
import { InEntwicklungBadge } from '@/components/ki-telefonassistent/InEntwicklung';
// [11.12.2026] S2027-D2 Los 1: Handy-Ansicht verdichten (ab 768 px unverändert)
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import { Aufklappzeile, Aufklappzeilen } from '@/components/mobil/Aufklappzeilen';

/** S2027-D2: Untermenü auf dem Handy */
const ABSCHNITTE: AbschnittsEintrag[] = [
    { id: 'alltag', label: 'Alltag' },
    { id: 'anrufe', label: 'Anrufe' },
    { id: 'beispiel', label: 'Beispiel' },
    { id: 'einbindung', label: 'Einbindung' },
    { id: 'hinweise', label: 'Hinweise' },
];

export const dynamicParams = false;

export function generateStaticParams() {
    return BRANCHEN.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const b = branche(slug);
    if (!b) return {};
    return kiMetadata({ pfad: `${KI_BASIS}/branchen/${b.slug}`, titel: b.metaTitel, beschreibung: b.metaBeschreibung });
}

const ANWENDUNG_ICONS: Record<string, LucideIcon> = {
    erreichbarkeit: PhoneIncoming,
    auskunft: MessageSquareText,
    'anliegen-erfassen': ClipboardList,
    terminbuchung: CalendarCheck,
    notfall: Siren,
};
const INTEGRATION_ICONS: LucideIcon[] = [Siren, CalendarCheck, PhoneForwarded, Cloud];

function integrationIcon(titel: string, i: number): LucideIcon {
    if (/notfall|pikett/i.test(titel)) return Siren;
    if (/termin|kalender|besichtigung/i.test(titel)) return CalendarCheck;
    if (/weiterleit/i.test(titel)) return PhoneForwarded;
    if (/agent|werkstatt und verkauf/i.test(titel)) return Users;
    if (/telefonie|microsoft|it/i.test(titel)) return Cloud;
    return INTEGRATION_ICONS[i % INTEGRATION_ICONS.length];
}

export default async function BranchenSeite({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const b = branche(slug);
    if (!b) notFound();

    const pfad = `${KI_BASIS}/branchen/${b.slug}`;
    const krumen = kiKrumen({ name: 'Branchen', pfad: `${KI_BASIS}/branchen` }, { name: b.name, pfad });
    const andere = BRANCHEN.filter((x) => x.slug !== b.slug);

    const querverweise: LinkKarte[] = [
        ...b.anwendungen.map((s) => {
            const a = anwendung(s)!;
            return { titel: `Anwendung: ${a.name}`, text: a.teaser, href: `${KI_BASIS}/anwendungen/${a.slug}`, icon: ANWENDUNG_ICONS[a.slug] };
        }),
        { titel: 'Sicherheit und Datenschutz', text: 'Hosting in der Schweiz, keine Aufzeichnung, kein Training.', href: `${KI_BASIS}/sicherheit-datenschutz`, icon: ShieldCheck },
        { titel: 'Cloud-Telefonie', text: 'Telefonanlage von InfraOne, in die sich der Assistent einfügt.', href: '/cloud-telefonie', icon: Cloud },
        { titel: 'IT-Support', text: 'IT-Betreuung für KMU, per Fernwartung und vor Ort.', href: '/it-support', icon: Users },
    ];

    return (
        <>
            <JsonLd daten={kiSeitenSchemas(pfad, b.h1, b.metaBeschreibung, krumen)} />

            {/* [01.11.2026] AUFTRAG-116: pfad für «Aktualisiert am …» in der Brotkrumen-Zeile */}
            <SeitenKopf pfad={pfad} krumen={krumen} eyebrow={`Branche: ${b.name}`} titel={b.h1} lead={<p>{b.lead}</p>} />

            {/* S2027-D2: Untermenü der Seite (nur Handy), direkt nach dem Seitenkopf */}
            <Abschnittsleiste eintraege={ABSCHNITTE} />

            {/* Alltag der Branche */}
            <Abschnitt id="alltag" titel={b.alltag.titel} hintergrund="surface" sprungziel>
                <Prosa>
                    {b.alltag.absaetze.map((t) => (
                        <p key={t}>{t}</p>
                    ))}
                </Prosa>
            </Abschnitt>

            {/* Typische Anrufe */}
            <Abschnitt id="anrufe" titel="Typische Anrufe und wie der Assistent sie behandelt" intro={<p>Wie er im Einzelfall reagiert, legen Sie bei der Einrichtung fest. So sieht es typischerweise aus:</p>} sprungziel>
                <div className="rounded-3xl border border-border bg-card overflow-hidden">
                    <div className="hidden md:grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] border-b border-border bg-surface/60 text-sm font-semibold text-text-secondary">
                        <div className="px-6 py-4">Anruf</div>
                        <div className="px-6 py-4">So behandelt ihn der Assistent</div>
                    </div>
                    <ul className="divide-y divide-border">
                        {b.anrufe.map((x) => (
                            <li key={x.anruf} className="grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                                <p className="px-5 pt-5 md:px-6 md:py-5 font-semibold text-text-primary max-md:px-4 max-md:pt-4">{x.anruf}</p>
                                <p className="px-5 pt-2 pb-5 md:px-6 md:py-5 text-text-secondary leading-relaxed max-md:px-4 max-md:pt-1 max-md:pb-4 max-md:text-[0.9375rem]">{x.antwort}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </Abschnitt>

            {/* Beispielgespräch */}
            <Abschnitt id="beispiel" titel="Beispielgespräch" intro={<p>Dasselbe Gespräch in Mundart und auf Hochdeutsch.</p>} hintergrund="surface" sprungziel>
                <GespraechPaar beispiel={b.beispiel} firma={b.firma} />
            </Abschnitt>

            {/* Integration (S2027-D2: auf dem Handy Aufklappzeilen; offen sind die erste und jede mit Hinweis «In Entwicklung»,
                damit der Hinweis ohne Antippen sichtbar ist; ab 768 px dieselben Karten) */}
            <Abschnitt id="einbindung" titel="So fügt er sich in Ihren Betrieb ein" sprungziel>
                <Aufklappzeilen rasterKlasse="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 max-md:grid-cols-1!">
                    {b.integration.map((x, i) => {
                        const Icon = integrationIcon(x.titel, i);
                        return (
                            <Aufklappzeile
                                key={x.titel}
                                offen={i === 0 || !!x.inEntwicklung}
                                karteKlasse="h-full p-6 rounded-2xl bg-card border border-border"
                                titelKlasse="text-lg font-bold text-text-primary mb-2"
                                titelAbstand="mt-5"
                                symbol={
                                    <span className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center max-md:contents" aria-hidden="true">
                                        <Icon className="w-5 h-5" />
                                    </span>
                                }
                                titel={x.titel}
                            >
                                {/* AUFTRAG-113/114: Badge nur noch für den Kalendereintrag */}
                                {x.inEntwicklung && <InEntwicklungBadge className="mb-2" />}
                                <p className="text-text-secondary leading-relaxed">{x.text}</p>
                            </Aufklappzeile>
                        );
                    })}
                </Aufklappzeilen>
            </Abschnitt>

            {/* Besonderheiten (S2027-D2: auf dem Handy schlichte Zeilen mit Trennlinie, alles sichtbar) */}
            <Abschnitt id="hinweise" titel={b.achten.titel} hintergrund="surface" sprungziel>
                <div className="grid md:grid-cols-3 gap-5 max-md:gap-0 max-md:border-t max-md:border-border">
                    {b.achten.punkte.map((p) => (
                        <div key={p.titel} className="h-full p-6 rounded-2xl bg-card border border-border max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-4">
                            <h3 className="text-lg font-bold text-text-primary mb-2 max-md:mb-1.5 max-md:leading-snug">{p.titel}</h3>
                            <p className="text-text-secondary leading-relaxed max-md:text-[0.9375rem]">{p.text}</p>
                        </div>
                    ))}
                </div>
                <p className="mt-8 text-text-secondary max-md:mt-6">
                    Weitere Branchen:{' '}
                    {andere.map((x, i) => (
                        <span key={x.slug}>
                            <Link href={`${KI_BASIS}/branchen/${x.slug}`} className="font-semibold text-text-primary underline underline-offset-4 decoration-primary hover:decoration-2">
                                {x.name}
                            </Link>
                            {i < andere.length - 1 ? ', ' : '.'}
                        </span>
                    ))}
                </p>
            </Abschnitt>

            <Querverweise titel="Passt dazu" hintergrund="background" links={querverweise} />

            <AbschlussCta titel={`Testen Sie den Assistenten für Ihren ${b.slug === 'arztpraxis' ? 'Praxisalltag' : 'Betrieb'}`} />
        </>
    );
}
