import { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';
import Image from 'next/image';
import { ExternalLink, Handshake, Cpu } from 'lucide-react';
import { AnimatedSection, StaggerContainer, StaggerItem } from '@/components/ui/AnimatedSection';
import { PromoSection } from '@/components/sections/PromoSection';
import { Aufklappzeile, Aufklappzeilen } from '@/components/mobil/Aufklappzeilen';
import { gewerbepartner, technologiepartner } from '@/data/partners';
import { BASE_URL } from '@/lib/constants';

export const metadata: Metadata = {
    // Das Layout haengt "| InfraOne" automatisch an - hier nur der Seitenname.
    title: 'Partner',
    description:
        'Mit wem wir zusammenarbeiten: Elektrofachbetriebe für gemeinsame Projekte und die Hersteller, deren Technik wir bei unseren Kunden einsetzen und betreuen.',
    keywords: ['InfraOne Partner', 'IT Partner Winterthur', 'peoplefone Partner', '3CX Partner', 'Milestone'],
    alternates: { canonical: `${BASE_URL}/partner` },
    ...seitenOg({ pfad: '/partner', titel: vorlagenTitel('Partner'), beschreibung: 'Mit wem wir zusammenarbeiten: Elektrofachbetriebe für gemeinsame Projekte und die Hersteller, deren Technik wir bei unseren Kunden einsetzen und betreuen.' }),
};

export default function PartnerPage() {
    return (
        <>
            {/* Hero */}
            <section className="relative py-16 lg:py-24 bg-gradient-to-br from-background via-background to-surface overflow-hidden max-md:py-12">
                <div className="container mx-auto px-4 relative z-10">
                    <AnimatedSection animation="slideUp">
                        <div className="max-w-3xl">
                            <p className="text-sm font-medium text-primary mb-4 uppercase tracking-wider">
                                Zusammenarbeit
                            </p>
                            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-6">
                                Unsere Partner
                            </h1>
                            <p className="text-lg md:text-xl text-text-secondary leading-relaxed">
                                Gute IT entsteht selten allein. Wir arbeiten mit Elektrofachbetrieben zusammen,
                                wenn ein Projekt Strom und Daten gleichzeitig braucht — und wir setzen Technik
                                ein, hinter der wir stehen. Hier steht, wer das ist und warum.
                            </p>
                        </div>
                    </AnimatedSection>
                </div>
            </section>

            {/* Gewerbepartner */}
            <section className="py-16 lg:py-24 bg-surface max-md:py-12">
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp">
                        <div className="flex items-center gap-3 mb-4">
                            <Handshake className="w-6 h-6 text-primary" />
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary">
                                Partner im Gewerbe
                            </h2>
                        </div>
                        <p className="text-text-secondary max-w-2xl mb-10 max-md:mb-6">
                            Betriebe, mit denen wir Projekte gemeinsam ausführen — jeder macht das, was er am
                            besten kann.
                        </p>
                    </AnimatedSection>

                    <StaggerContainer className="grid gap-6" staggerDelay={0.08}>
                        {gewerbepartner.map(p => (
                            <StaggerItem key={p.name}>
                                <div className="bg-card border border-border rounded-2xl p-6 lg:p-8 h-full">
                                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-4">
                                        <h3 className="text-xl font-bold text-text-primary">{p.name}</h3>
                                        <span className="text-sm text-text-secondary">{p.kurz}</span>
                                    </div>
                                    <p className="text-text-secondary leading-relaxed mb-5">{p.text}</p>
                                    <a
                                        href={p.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 text-primary hover:underline font-medium max-md:min-h-11"
                                    >
                                        Website besuchen
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                </div>
                            </StaggerItem>
                        ))}
                    </StaggerContainer>
                </div>
            </section>

            {/* Technologiepartner. [11.12.2026] S2027-D Handy-Ansicht: unter 768 px vierzehn Zeilen zum Aufklappen (Logo und
                Name sichtbar, Beschrieb und Link beim Antippen; die erste offen), damit alle Hersteller auf einen Blick zu
                sehen sind. Ab 768 px die bisherigen Karten, jede blendet wie bisher einzeln ein (gleiche Verzögerung wie
                das frühere StaggerContainer). */}
            <section className="py-16 lg:py-24 bg-background max-md:py-12">
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp">
                        <div className="flex items-center gap-3 mb-4">
                            <Cpu className="w-6 h-6 text-primary" />
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary">
                                Technologie, die wir einsetzen
                            </h2>
                        </div>
                        <p className="text-text-secondary max-w-2xl mb-10 max-md:mb-6">
                            Diese Hersteller stecken in den Lösungen, die wir bei unseren Kunden aufbauen und
                            betreuen.
                        </p>
                    </AnimatedSection>

                    <Aufklappzeilen rasterKlasse="reveal-stagger-container grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {technologiepartner.map((p, index) => (
                            <Aufklappzeile
                                key={p.name}
                                offen={index === 0}
                                stil={{ animationDelay: `${index * 0.05}s` }}
                                karteKlasse="reveal-stagger-item bg-card border border-border rounded-2xl p-6 h-full flex flex-col max-md:[--zeilen-symbol:5.5rem] max-md:[--zeilen-einzug:0rem]"
                                titelKlasse="text-lg font-bold text-text-primary"
                                titelAbstand="mt-5"
                                symbolKlasse="max-md:bg-white! max-md:px-1.5 max-md:py-1 max-md:ring-1 max-md:ring-black/10"
                                symbol={
                                    // Das Logo wiederholt nur den Namen daneben: für Hilfstechnik ausgeblendet (sonst stünde er
                                    // doppelt in der Überschrift); der Alternativtext bleibt für die Bildsuche.
                                    <span className="h-14 flex items-center max-md:contents" aria-hidden="true">
                                        {/* Einheitlicher weisser Logo-Chip (AUFTRAG-016, Baustein C): Veeam (gruener Block)
                                            und Milestone (weisser Grund) blieben sonst weisse Rechtecke; dunkle Logo-Teile
                                            (Fortinet, HPE, Synology, Swisscom, Ubiquiti) wuerden auf dunklem Chip verschwinden.
                                            Auf dem Handy ist das Symbol-Feld der Zeile selbst der weisse Chip. */}
                                        <span className="rounded-lg bg-white px-3 py-2 ring-1 ring-black/10 max-md:contents">
                                            {/* h-8 + eager: peoplefone/iWay-SVGs haben keine intrinsische Groesse
                                                (nur viewBox) und blieben sonst 0x0 (Chrome-Layout-Quirk). */}
                                            <Image
                                                src={p.logo}
                                                alt={p.name}
                                                width={140}
                                                height={48}
                                                loading="eager"
                                                className={`h-8 w-auto object-contain max-md:h-full max-md:w-full${p.logoClass ? ` ${p.logoClass}` : ''}`}
                                            />
                                        </span>
                                    </span>
                                }
                                titel={p.name}
                            >
                                <p className="text-sm text-primary mb-3 max-md:mb-2">{p.kurz}</p>
                                <p className="text-text-secondary text-sm leading-relaxed flex-1 max-md:text-[0.9375rem]">
                                    {p.text}
                                </p>
                                <a
                                    href={p.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 text-primary hover:underline text-sm font-medium mt-5 max-md:mt-1 max-md:min-h-11 max-md:self-start"
                                >
                                    Zum Hersteller
                                    <ExternalLink className="w-4 h-4" />
                                </a>
                            </Aufklappzeile>
                        ))}
                    </Aufklappzeilen>
                </div>
            </section>

            {/* Abschluss - dieselbe gruene Leiste wie die Neukunden-Sektion auf der Startseite */}
            <PromoSection
                icon={Handshake}
                headline="Sie sind Elektrofachbetrieb?"
                description="Wenn bei Ihren Projekten regelmässig IT-Fragen auftauchen, die Sie nicht selbst abdecken wollen: Wir übernehmen den IT-Teil und lassen die Kundenbeziehung dort, wo sie hingehört — bei Ihnen."
                ctaLabel="Gespräch vereinbaren"
                ctaHref="/kontakt"
            />
        </>
    );
}
