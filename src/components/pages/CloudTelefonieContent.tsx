import Link from 'next/link';
import Image from 'next/image';
import { Phone, Cloud, Globe, Wifi, Users, Calculator, CheckCircle, ArrowRight, ExternalLink, Shield, Zap, Smartphone, Building2, Headphones, Settings, Tv, Hash } from 'lucide-react';
import { AnimatedSection, StaggerContainer, StaggerItem } from '@/components/ui/AnimatedSection';
import { Button } from '@/components/ui/Button';
import { FAQList } from '@/components/ui/FAQList';
import { globalFaqs, pricingModules } from '@/data/telefonie';
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import mobil from '@/components/mobil/mobil.module.css';
import { Wischreihe } from '@/components/mobil/Wischreihe';

/*
 * [11.12.2026] S2027-D2 Handy-Ansicht (Los 3), nur unter 768 px, ab 768 px bildpunktgleich (alle Anpassungen max-md:):
 * Untermenü der Seite nach dem Hero; Vorteile, Inklusivleistungen, Erweiterungen (mit Preisen, sichtbar) und weitere
 * Lösungen als schlichte Zeilen mit Trennlinie statt Karten; Branchen als Wischreihe (Karten seitlich wischen);
 * Abstände wie auf /cloud-telefonie. Alle Texte und Preise bleiben im HTML und ohne Aufklappen lesbar.
 */

// Vorteile einer Cloud-Telefonanlage
const benefits = [
    {
        icon: <Cloud className="w-6 h-6" />,
        title: 'Wartungsfrei',
        description: 'Keine lokale Hardware, keine Updates – wir kümmern uns um alles.',
    },
    {
        icon: <Globe className="w-6 h-6" />,
        title: 'Von überall telefonieren',
        description: 'Homeoffice, Büro oder unterwegs – Ihre Nummer ist immer dabei.',
    },
    {
        icon: <Zap className="w-6 h-6" />,
        title: 'Schnelle Einrichtung',
        description: 'Keine langen Installationen. In wenigen Tagen einsatzbereit.',
    },
    {
        icon: <Shield className="w-6 h-6" />,
        title: 'Schweizer Rechenzentren',
        description: 'DSG-konform. Ihre Daten bleiben in der Schweiz.',
    },
];

// Basis-Funktionen (im Preis inbegriffen)
const baseFunctions = [
    'Unbegrenzte interne Anrufe',
    'Peoplefone Handy-App (iOS/Android)',
    'Kostenlose Anrufe zwischen Peoplefone-Kunden (auch international)',
    'Anrufweiterleitung & Rufgruppen',
    'Voicemail mit E-Mail-Benachrichtigung',
    'Online-Portal zur Verwaltung',
    'Statistiken & Anrufhistorie',
    'Fax2Mail',
    'Telefonbuch & Kurzwahlen',
];

// Optionale Erweiterungen (Zusatzoptionen zu vPBX Basic; bei vPBX Plus bereits inklusive)
const extensions = [
    { name: 'Softphone-Lizenzen (PC/Mac-App)', price: 'CHF 2.–/User/Monat (bei vPBX Plus inklusive)' },
    { name: 'Zusätzliche Warteschlaufe (Queue)', price: 'CHF 5.–/Monat' },
    { name: 'Zusätzliches IVR (Sprachmenü)', price: 'CHF 5.–/Monat' },
    { name: 'CRM-Integration', price: 'Auf Anfrage' },
    { name: 'Callcenter-Funktionen', price: 'Auf Anfrage' },
    { name: 'Gesprächsaufzeichnung', price: 'Auf Anfrage' },
];

// Alte Pricing Modules entfernt, da importiert aus data/telefonie.ts

// Alternative Lösungen
const alternativeSolutions = [
    {
        icon: <Settings className="w-6 h-6" />,
        name: '3CX',
        description: 'Flexible IP-Telefonanlage für grössere Umgebungen',
    },
    {
        icon: <Users className="w-6 h-6" />,
        name: 'MS Teams Telefonie',
        description: 'Telefonie direkt in Microsoft Teams integriert',
    },
    {
        icon: <Building2 className="w-6 h-6" />,
        name: 'On-Premise Anlagen',
        description: 'Betreuung bestehender lokaler Telefonanlagen',
    },
];

// Cloud-Telefonie Region-Daten kommen jetzt aus JSON-Files in
// content/leistungen/cloud-telefonie-regions/. Hub-Modus nutzt hubDefaultData unten.
import type { CloudTelefonieRegionData } from '@/lib/leistungen';

const hubDefaultData: CloudTelefonieRegionData = {
    slug: 'default',
    name: 'Schweiz',
    headline: 'Cloud-Telefonanlagen',
    subheadline: 'VoIP-Telefonie für Schweizer KMU',
    description: 'Wartungsfreie Cloud-Telefonanlagen mit Peoplefone für Schweizer KMU.',
    intro: 'In der Schweiz setzen immer mehr Unternehmen auf Cloud-Telefonie. Die Vorteile liegen auf der Hand: Keine wartungsintensive Hardware vor Ort, flexible Arbeitsplätze im Homeoffice, und professionelle Telefonielösungen zu planbaren Kosten. Als zertifizierter Peoplefone-Partner beraten wir Sie unabhängig und finden die optimale Lösung für Ihr Unternehmen. Von der Einmann-Firma bis zum 50-Personen-Betrieb, wir kennen die Anforderungen von Schweizer KMU.',
    regionalImage: '/images/hero_telefonie_1768423192251.webp',
    localBenefits: ['Keine Hardware', 'Wartungsfrei', 'Flexibles Homeoffice', 'Schweizer Rechenzentren'],
    stats: [{ label: 'Ø Setup-Zeit', value: '5–7 Tage' }, { label: 'Rechenzentren', value: 'Schweiz' }],
    localFaq: { question: 'Kann ich meine bestehende Nummer behalten?', answer: 'Ja. Wir portieren Ihre bestehenden Festnetz- und Mobilnummern zu Peoplefone. Der Prozess dauert meist 5 bis 10 Arbeitstage und läuft unterbrechungsfrei.' },
    localIndustries: [],
    additionalFaqs: [],
    whyChooseUs: '',
    metaTitle: '',
    metaDescription: '',
    keywords: [],
};


interface CloudTelefonieContentProps {
    /**
     * Region-Daten aus content/leistungen/cloud-telefonie-regions/<slug>.json.
     * Wenn nicht gesetzt, rendert die Komponente den Hub-Modus mit hubDefaultData.
     */
    data?: CloudTelefonieRegionData;
    showRegionalLinks?: boolean;
}

export function CloudTelefonieContent({ data, showRegionalLinks = true }: CloudTelefonieContentProps) {
    const isHubPage = !data;
    const content = data ?? hubDefaultData;
    const regionSlug = data?.slug;
    const title = content.headline;

    const regions = [
        { name: 'Zürich', href: '/cloud-telefonie/zuerich' },
        { name: 'Winterthur', href: '/cloud-telefonie/winterthur' },
        { name: 'Schaffhausen', href: '/cloud-telefonie/schaffhausen' },
        { name: 'Thurgau', href: '/cloud-telefonie/thurgau' },
        { name: 'St. Gallen', href: '/cloud-telefonie/st-gallen' },
        { name: 'Rapperswil', href: '/cloud-telefonie/rapperswil' },
    ].filter(r => !regionSlug || !r.href.includes(regionSlug));

    // Combine Global (Hub) FAQs + Local FAQ + Additional FAQs
    const combinedFaqs = [
        ...globalFaqs,
        content.localFaq,
        ...(content.additionalFaqs || [])
    ];

    const hatBranchen = regions.length > 0 && !!content.localIndustries && content.localIndustries.length > 0;
    const abschnitte: AbschnittsEintrag[] = [
        { id: 'vorteile', label: 'Vorteile' },
        { id: 'inklusive', label: 'Inklusive' },
        { id: 'preise', label: 'Preise' },
        ...(hatBranchen ? [{ id: 'branchen', label: 'Branchen' }] : []),
        { id: 'fragen', label: 'Fragen' },
    ];

    return (
        <>
            {/* Hero */}
            <section className="relative py-16 lg:py-24 bg-gradient-to-br from-background via-background to-surface overflow-hidden max-md:py-12">
                {/* Background Image - dezent wie bei IT-Support SEO Seiten */}
                <div className="absolute inset-0 opacity-10">
                    <Image src="/images/hero_telefonie_1768423192251.webp" alt="Cloud-Telefonie und VoIP-Arbeitsplatz in einem Schweizer Büro" fill className="object-cover" priority aria-hidden="true" />
                </div>
                <div className="container mx-auto px-4 relative z-10">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div className="max-w-xl">
                            <AnimatedSection animation="slideUp">
                                <p className="text-sm font-medium text-primary mb-4 uppercase tracking-wider">
                                    {content.subheadline}
                                </p>
                                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-6">
                                    <span className="gradient-text">{title}</span>{' '}
                                    <span className="block mt-2">Wartungsfrei. Flexibel. Schweiz.</span>
                                </h1>
                                <p className="text-xl text-text-secondary mb-8 max-w-2xl">
                                    VoIP-Telefonie mit Peoplefone: ohne lokale Hardware, ohne Wartungsaufwand.
                                    Telefonieren Sie von überall: Büro, Homeoffice oder unterwegs.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <Button variant="primary" size="lg" asChild>
                                        <a href="https://cloud-telefonanlagen.ch#rechner" target="_blank" rel="noopener noreferrer">
                                            <Calculator className="w-5 h-5" />
                                            Kosten berechnen
                                        </a>
                                    </Button>
                                    <Button variant="outline" size="lg" asChild>
                                        <Link href="/kontakt">
                                            Offerte anfordern
                                            <ArrowRight className="w-5 h-5" />
                                        </Link>
                                    </Button>
                                </div>
                            </AnimatedSection>
                        </div>

                        {/* Hero Image on the right */}
                        <AnimatedSection animation="slideUp" delay={0.2} className="hidden lg:block">
                            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-border">
                                <Image
                                    src={content.regionalImage || '/images/hero_telefonie_1768423192251.webp'}
                                    alt={content.headline}
                                    fill
                                    className="object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent" />
                            </div>
                        </AnimatedSection>
                    </div>
                </div>
            </section>

            {/* Handy: Untermenü der Seite, klebt danach unter der Kopfzeile */}
            <Abschnittsleiste eintraege={abschnitte} />

            {/* Regional Intro - Unique per Region */}
            <section className="py-12 lg:py-16 bg-background">
                <div className="container mx-auto px-4">
                    <div>
                        <AnimatedSection animation="slideUp">
                            <p className="text-lg text-text-secondary leading-relaxed mb-8 max-w-3xl max-md:text-base max-md:mb-6">{content.intro}</p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-md:gap-4">
                                {/* Benefits */}
                                <div className="p-6 rounded-2xl bg-card border border-border max-md:p-5">
                                    <h3 className="font-bold text-text-primary mb-4 max-md:mb-3">Ihre Vorteile</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-md:grid-cols-2">
                                        {content.localBenefits.map((benefit, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
                                                <span className="text-sm text-text-secondary">{benefit}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Stats */}
                                <div className="p-6 rounded-2xl bg-primary/5 border border-primary max-md:p-5">
                                    <h3 className="font-bold text-text-primary mb-4 max-md:mb-3">In Zahlen</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        {content.stats.map((stat, i) => (
                                            <div key={i} className="text-center">
                                                <div className="text-2xl font-bold text-primary">{stat.value}</div>
                                                <div className="text-xs text-text-secondary">{stat.label}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </AnimatedSection>
                    </div>
                </div>
            </section>

            {/* Beispiel-Paket Highlight */}
            <section className="py-12 bg-primary">
                <div className="container mx-auto px-4">
                    <div className="text-center text-white">
                        <p className="text-sm uppercase tracking-wider mb-2">Beispielkonfiguration</p>
                        <h2 className="text-2xl md:text-3xl font-bold mb-4">
                            Komplettpaket für 20 Benutzer
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <div className="bg-white/10 rounded-xl p-4">
                                <p className="text-2xl font-bold">20</p>
                                <p className="text-sm opacity-80">Benutzer</p>
                            </div>
                            <div className="bg-white/10 rounded-xl p-4">
                                <p className="text-2xl font-bold">10</p>
                                <p className="text-sm opacity-80">Rufnummern</p>
                            </div>
                            <div className="bg-white/10 rounded-xl p-4">
                                <p className="text-2xl font-bold">CH+EU</p>
                                <p className="text-sm opacity-80">Flatrate inkl.</p>
                            </div>
                            <div className="bg-white/10 rounded-xl p-4">
                                <p className="text-2xl font-bold">1 Gbit</p>
                                <p className="text-sm opacity-80">Internet + IP</p>
                            </div>
                        </div>
                        <div className="bg-white/20 rounded-2xl p-6 inline-block">
                            <p className="text-4xl md:text-5xl font-bold">CHF 147.–</p>
                            <p className="text-sm opacity-80">pro Monat inkl. MwSt., Flatrate inklusive</p>
                        </div>
                        <p className="mt-4 text-sm opacity-70">
                            Mit vPBX Plus für volle Funktionalität. Zzgl. einmaliger Installation & Portierung.
                        </p>
                    </div>
                </div>
            </section>

            {/* Vorteile (Handy: Zeilen mit Trennlinie, Symbol links, Text sichtbar) */}
            <section id="vorteile" className={`py-16 lg:py-24 bg-surface max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-12 max-md:mb-6">
                        <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
                            Warum Cloud-Telefonie?
                        </h2>
                        <p className="text-text-secondary max-w-2xl mx-auto">
                            Moderne Telefonie ohne lokale Telefonanlage – flexibel, skalierbar und ohne Wartungsaufwand.
                        </p>
                    </AnimatedSection>

                    <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-md:gap-0 max-md:border-t max-md:border-border" staggerDelay={0.1}>
                        {benefits.map((benefit, index) => (
                            <StaggerItem key={index}>
                                <div className="h-full p-6 rounded-2xl bg-card border border-border max-md:grid max-md:grid-cols-[2.5rem_1fr] max-md:gap-x-4 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-4">
                                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 max-md:row-span-2 max-md:mb-0 max-md:h-10 max-md:w-10 max-md:[&>svg]:h-5 max-md:[&>svg]:w-5">
                                        {benefit.icon}
                                    </div>
                                    <h3 className="text-lg font-bold text-text-primary mb-2 max-md:mb-0.5 max-md:text-base">{benefit.title}</h3>
                                    <p className="text-sm text-text-secondary">{benefit.description}</p>
                                </div>
                            </StaggerItem>
                        ))}
                    </StaggerContainer>
                </div>
            </section>

            {/* Was ist inklusive (Handy: Zeilen mit Trennlinie statt Kästchen, Preise sichtbar) */}
            <section id="inklusive" className={`py-16 lg:py-24 bg-background max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <div className="grid lg:grid-cols-2 gap-12 max-md:gap-10">
                        {/* Basis-Funktionen */}
                        <div>
                            <AnimatedSection animation="slideUp">
                                <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-6 max-md:mb-4">
                                    Im Basispreis inklusive
                                </h2>
                                <div className="grid grid-cols-1 gap-3 max-md:gap-0 max-md:border-t max-md:border-border">
                                    {baseFunctions.map((func, index) => (
                                        <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-2.5">
                                            <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                                            <span className="text-text-primary text-sm">{func}</span>
                                        </div>
                                    ))}
                                </div>
                            </AnimatedSection>
                        </div>

                        {/* Erweiterungen */}
                        <div>
                            <AnimatedSection animation="slideUp">
                                <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-6 max-md:mb-4">
                                    Optionale Erweiterungen
                                </h2>
                                <div className="space-y-3 max-md:space-y-0 max-md:border-t max-md:border-border">
                                    {extensions.map((ext, index) => (
                                        <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-card border border-border max-md:gap-4 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-3">
                                            <span className="text-text-primary text-sm">{ext.name}</span>
                                            <span className="text-primary font-medium text-sm max-md:text-right">{ext.price}</span>
                                        </div>
                                    ))}
                                </div>
                            </AnimatedSection>
                        </div>
                    </div>
                </div>
            </section>

            {/* Alternative Lösungen */}
            <section className="py-12 lg:py-16 bg-surface">
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-8">
                        <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-4">
                            Weitere Telefonie-Lösungen
                        </h2>
                        <p className="text-text-secondary">
                            Neben Peoplefone bieten wir auch andere Systeme an
                        </p>
                    </AnimatedSection>

                    <div className="grid md:grid-cols-3 gap-6 max-md:gap-0 max-md:border-t max-md:border-border">
                        {alternativeSolutions.map((solution, index) => (
                            <div
                                key={index}
                                className="p-6 rounded-2xl bg-card border border-border text-center hover:-translate-y-[5px] transition-transform duration-300 max-md:grid max-md:grid-cols-[2.5rem_1fr] max-md:gap-x-4 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-4 max-md:text-left max-md:hover:translate-y-0"
                            >
                                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4 max-md:row-span-2 max-md:mx-0 max-md:mb-0 max-md:h-10 max-md:w-10 max-md:[&>svg]:h-5 max-md:[&>svg]:w-5">
                                    {solution.icon}
                                </div>
                                <h3 className="font-bold text-text-primary mb-2 max-md:mb-0.5">{solution.name}</h3>
                                <p className="text-sm text-text-secondary">{solution.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Vereinfachte Preisübersicht für Regionalseiten */}
            <section id="preise" className={`py-16 lg:py-24 bg-background max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-12 max-md:mb-6">
                        <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
                            Transparentes Pricing
                        </h2>
                        {/* [11.12.2026] Inhaber: Telefonie- und Internetpreise inkl. MwSt. (AGB: sonst exkl.) */}
                        <p className="text-text-secondary">
                            Alle Preise inkl. MwSt. Keine versteckten Kosten. Volle Flexibilität.
                        </p>
                    </AnimatedSection>

                    <div className="bg-card rounded-3xl border border-border p-8 lg:p-12 text-center shadow-lg max-md:p-6">
                        <h3 className="text-2xl font-bold text-text-primary mb-4">Flatrate-Modelle für KMU</h3>
                        <p className="text-text-secondary mb-8 max-w-xl mx-auto max-md:mb-6">
                            Kleine Setups starten bei CHF 20 pro Monat inkl. MwSt.: vPBX Basic für 1 bis 5 Benutzer und eine Rufnummer, ohne Flatrate.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Button variant="primary" size="lg" asChild>
                                <Link href="/cloud-telefonie#preise">
                                    Alle Preise & Pakete ansehen
                                    <ArrowRight className="w-5 h-5" />
                                </Link>
                            </Button>
                            <Button variant="outline" size="lg" asChild>
                                <a href="https://cloud-telefonanlagen.ch#rechner" target="_blank" rel="noopener noreferrer">
                                    <Calculator className="w-5 h-5" />
                                    Online-Rechner
                                </a>
                            </Button>
                        </div>
                        <p className="text-xs text-text-secondary mt-6 max-md:mt-4">
                            Transparente Konditionen: Alle Preise stehen offen auf dieser Seite.
                        </p>
                    </div>
                </div>
            </section>


            {/* Regional Industries - Only on Spoke pages */}
            {regions.length > 0 && content.localIndustries && content.localIndustries.length > 0 && (
                <section id="branchen" className={`py-12 lg:py-16 bg-background border-t border-border ${mobil.sprungziel}`}>
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-12 max-md:mb-6">
                            <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-4">
                                Branchenlösungen für {content.headline.replace('Cloud-Telefonie ', '')}
                            </h2>
                            <p className="text-text-secondary max-w-2xl mx-auto">
                                Wir kennen die spezifischen Anforderungen lokaler Branchen.
                            </p>
                        </AnimatedSection>
                        {/* Handy: Branchenkarten seitlich wischen, ab 768 px das bisherige Raster */}
                        <Wischreihe label="Branchenlösungen" rasterKlasse="grid md:grid-cols-3 gap-6">
                            {content.localIndustries.map((industry, index) => (
                                <div key={index} className="p-6 rounded-2xl bg-surface border border-border max-md:p-5">
                                    <h3 className="font-bold text-text-primary mb-2">{industry.name}</h3>
                                    <p className="text-sm text-text-secondary">{industry.need}</p>
                                </div>
                            ))}
                        </Wischreihe>
                    </div>
                </section>
            )}

            {/* Regional FAQs */}
            <section id="fragen" className={`py-16 lg:py-24 bg-surface border-t border-border max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-12 max-md:mb-6">
                        <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-4">
                            Häufige Fragen zu Cloud-Telefonie in {content.headline.replace('Cloud-Telefonie ', '')}
                        </h2>
                    </AnimatedSection>
                    <div>
                        <FAQList items={combinedFaqs} twoColumns />
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-16 lg:py-20 bg-primary max-md:py-12">
                <div className="container mx-auto px-4 text-center text-white">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">
                        Bereit für moderne Telefonie?
                    </h2>
                    <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
                        Kostenloses Erstgespräch: Wir beraten Sie unverbindlich zu Ihrer idealen Lösung.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Button
                            variant="secondary"
                            size="lg"
                            className="bg-white text-primary hover:bg-white/90"
                            asChild
                        >
                            <Link href="/kontakt">
                                Beratung anfordern
                                <ArrowRight className="w-5 h-5" />
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            size="lg"
                            className="border-white text-white hover:bg-white hover:text-primary"
                            asChild
                        >
                            <a href="tel:+41522221818">
                                <Phone className="w-5 h-5" />
                                052 222 18 18
                            </a>
                        </Button>
                    </div>
                </div>
            </section>

            {/* Regionen - Links (nur auf Hub Seite anzeigen oder am Ende von Spokes) */}
            {showRegionalLinks && (
                <section className="py-12 lg:py-16 bg-surface border-t border-border">
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-8">
                            <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-4">
                                Cloud-Telefonie in Ihrer Region
                            </h2>
                        </AnimatedSection>
                        <div className="flex flex-wrap justify-center gap-4">
                            {regions.map((region, index) => (
                                <Link
                                    key={index}
                                    href={region.href}
                                    className="px-6 py-3 rounded-xl bg-card border border-border hover:border-primary hover:bg-primary/5 transition-all text-text-primary font-medium"
                                >
                                    {region.name}
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </>
    );
}
