'use client';

/**
 * Webdesign: Hauptseite (/webdesign, Hub-Modus) und zwölf Regionsseiten (/webdesign/<region>).
 * [11.12.2026] S2027-D Handy-Ansicht (Phase 2, Los 4), nur unter 768 px, ab 768 px bildpunktgleich:
 * Abschnittsleiste nach dem Hero; Pakete der Hauptseite als Reiter (Preis im Reiter, alle drei ohne Antippen
 * sichtbar); Branchen der Regionen als Aufklappzeilen; Referenzen als Wischreihe; Ablauf als schlichte Zeilen;
 * Technologien als Reiter; Keystatic-Funktionen als Aufklappzeilen, Bildschirmfotos als Wischreihe.
 * Texte, Reihenfolge, Überschriften und Links unverändert.
 */
import Link from 'next/link';
import Image from 'next/image';
import { 
    Check, ArrowRight, Code, Rocket, Palette, Star, ExternalLink, ChevronDown, Blocks, FileCode, Zap, Target, Sparkles, Wrench,
    Factory, Stethoscope, ShoppingBag, Landmark, Palette as PaletteIcon, Lightbulb, Cpu,
    Wine, Plane, Hammer, Users, Utensils, Apple, Ship, Shirt, CalendarDays, Music, 
    Pill, FlaskConical, Truck, Hotel, Heart, Clock, Mountain, HardHat, Bitcoin, Building2, GraduationCap
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AnimatedSection, StaggerItem } from '@/components/ui/AnimatedSection';
import { useState, type ReactNode } from 'react';
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import { MobilReiter } from '@/components/mobil/MobilReiter';
import { Wischreihe } from '@/components/mobil/Wischreihe';
import { Aufklappzeile, Aufklappzeilen } from '@/components/mobil/Aufklappzeilen';
import mobil from '@/components/mobil/mobil.module.css';

// Handy: Untermenü der Seite (Hauptseite mit Ablauf, Regionen mit Branchen)
const ABSCHNITTE_HUB: AbschnittsEintrag[] = [
    { id: 'pakete', label: 'Pakete' },
    { id: 'referenzen', label: 'Referenzen' },
    { id: 'ablauf', label: 'Ablauf' },
    { id: 'technologie', label: 'Technik' },
    { id: 'fragen', label: 'Fragen' },
];
const ABSCHNITTE_REGION: AbschnittsEintrag[] = [
    { id: 'pakete', label: 'Pakete' },
    { id: 'branchen', label: 'Branchen' },
    { id: 'referenzen', label: 'Referenzen' },
    { id: 'technologie', label: 'Technik' },
    { id: 'fragen', label: 'Fragen' },
];

// Pricing packages
const packages = [
    {
        name: 'Starter',
        price: 'CHF 990',
        description: 'Perfekt für Startups und Kleinunternehmen',
        platforms: 'Wix / WordPress / Next.js',
        features: [
            'Bis zu 5 Seiten',
            'Responsive Design',
            'Kontaktformular',
            'SEO-Grundoptimierung',
            'SSL-Zertifikat',
            '3 Monate Support',
        ],
        popular: false,
    },
    {
        name: 'KMU',
        price: 'CHF 2\'490',
        description: 'Für etablierte Unternehmen',
        platforms: 'Wix / WordPress / Next.js',
        features: [
            'Bis zu 15 Seiten',
            'Individuelles Design',
            'Blog-Funktion',
            'Erweiterte SEO',
            'Google Analytics',
            'Newsletter-Integration',
            'Social Media Anbindung',
            '6 Monate Support',
        ],
        popular: true,
    },
    {
        name: 'Pro',
        price: 'CHF 4\'990',
        description: 'Maximale Performance & Kontrolle',
        platforms: 'Next.js + Keystatic CMS',
        features: [
            'Unbegrenzte Seiten',
            'Headless CMS',
            'Maximale Performance',
            'Vollständige SEO',
            'Custom Entwicklung',
            'API-Integration',
            'Multi-Language',
            '12 Monate Support',
        ],
        popular: false,
    },
];

// References
const references = [
    {
        name: 'Schaltkraft AG',
        url: 'https://www.schaltkraft.ch',
        description: 'Elektroinstallationen & Gebäudetechnik',
        quote: 'Unsere neue Website fühlt sich endlich so professionell an wie unsere Arbeit. Die Seite ist klar aufgebaut, schnell und auf das Wesentliche reduziert. Wir wurden von Anfang an verstanden und konnten unsere Inhalte Schritt für Schritt gemeinsam sauber aufbauen. Änderungen sind heute unkompliziert möglich, genau so wie wir es wollten.',
        author: 'Albert Sulejmani',
        role: 'CEO Schaltkraft AG',
        image: '/images/webdesign-referenzen/website-referenz-industrie.jpg',
    },
    {
        name: 'Elektro-Tel AG',
        url: 'https://www.elektro-tel.ch',
        description: 'Elektro & Telekommunikation',
        quote: 'Von der ersten Idee bis zur fertigen Website lief alles strukturiert und transparent. Die neue Seite ist modern, übersichtlich und leicht zu pflegen. Besonders schätzen wir, dass wir Inhalte selbst anpassen können, ohne jedes Mal extern Hilfe zu brauchen.',
        author: 'Salvatore Irrera',
        role: 'Inhaber Elektro-Tel AG',
        image: '/images/webdesign-referenzen/website-referenz-handwerk.jpg',
    },
    // [11.12.2026] Inhaber: Höppli Architektur entfernt; Apple Property Group und LWL-Techniker ohne Zitat
    // (keine freigegebene Kundenstimme), Bild = Bildschirmfoto der Startseite vom 11.12.2026
    {
        name: 'Apple Property Group AG',
        url: 'https://apple-group.ch',
        description: 'Immobilien, Tägerwilen',
        image: '/images/webdesign-hero-refs/webdesign-ref-apple-group-2026.webp',
    },
    {
        name: 'LWL-Techniker Schweiz GmbH',
        url: 'https://lwl-techniker.ch',
        description: 'Glasfasertechnik, St. Gallen',
        image: '/images/webdesign-hero-refs/webdesign-ref-lwl-techniker-2026.webp',
    },
];

// Platforms
const platforms = [
    {
        name: 'Wix',
        icon: <Blocks className="w-8 h-8" />,
        description: 'Der einfache Einstieg',
        forWhom: 'Ideal für Startups, Freelancer und kleine Unternehmen, die schnell online sein wollen.',
        pros: [
            'Schnelle Umsetzung',
            'Einfache Bedienung',
            'Günstige Wartung',
            'Viele Vorlagen',
        ],
        cons: ['Begrenzte Anpassung', 'Weniger SEO-Kontrolle'],
    },
    {
        name: 'WordPress',
        icon: <FileCode className="w-8 h-8" />,
        description: 'Der bewährte Klassiker',
        forWhom: 'Für KMU, die Flexibilität und viele Erweiterungen benötigen.',
        pros: [
            'Riesiges Plugin-System',
            'Bewährte Technologie',
            'Viele Designer kennen es',
            'Blog-Funktionen',
        ],
        cons: ['Regelmässige Updates nötig', 'Kann langsam werden'],
    },
    {
        name: 'Next.js + Keystatic',
        icon: <Zap className="w-8 h-8" />,
        description: 'Die Zukunft des Webs',
        forWhom: 'Für Unternehmen, die maximale Performance, Sicherheit und SEO wollen.',
        pros: [
            'Blitzschnelle Ladezeiten',
            'Maximale SEO-Performance',
            'Höchste Sicherheit',
            'Einfaches CMS',
            'Keine Wartung nötig',
        ],
        cons: ['Höhere Initialkosten'],
        highlight: true,
    },
];

// FAQs
const faqs = [
    {
        question: 'Wie lange dauert die Erstellung einer Website?',
        answer: 'Je nach Umfang zwischen 2-8 Wochen. Eine Starter-Website kann in 2 Wochen live sein, komplexere Projekte benötigen entsprechend mehr Zeit.',
    },
    {
        question: 'Was kostet die monatliche Wartung?',
        answer: 'Bei Wix und WordPress fallen Hosting- und Wartungskosten von ca. CHF 20-50/Monat an. Next.js-Websites sind wartungsfrei und kosten nur das Hosting (ab CHF 10/Monat).',
    },
    {
        question: 'Kann ich die Website selbst bearbeiten?',
        answer: 'Ja! Bei allen Plattformen erhalten Sie Zugang zu einem CMS. Besonders einfach ist Keystatic: Hier können Sie Texte und Bilder direkt im Browser bearbeiten.',
    },
    {
        question: 'Ist meine Website für Suchmaschinen optimiert?',
        answer: 'Ja, SEO ist bei allen Paketen inklusive. Bei Pro-Websites mit Next.js erreichen wir die bestmöglichen Lighthouse-Scores.',
    },
    {
        question: 'Was passiert nach dem Go-Live?',
        answer: 'Sie erhalten Support gemäss Ihrem Paket (3-12 Monate). Danach bieten wir günstige Wartungsverträge an.',
    },
];

// Hub-Daten (verwendet wenn data prop nicht gesetzt = Hub-Modus).
// Spoke-Daten kommen aus JSON-Files in content/leistungen/webdesign-regions/.
import type { WebdesignRegionData } from '@/lib/leistungen';

const hubDefaultData: WebdesignRegionData = {
    slug: 'default',
    name: 'Schweiz',
    headline: 'Webdesign Schweiz',
    subheadline: 'Moderne Websites für Schweizer Unternehmen',
    description: 'Von der einfachen Visitenkarte bis zur komplexen Web-Applikation, wir designen und entwickeln Websites, die überzeugen und verkaufen.',
    intro: 'Die Schweiz ist ein Land der KMU. Über 99% aller Unternehmen sind kleine und mittlere Betriebe, die das Rückgrat unserer Wirtschaft bilden. Genau für diese Unternehmen entwickeln wir Websites: pragmatisch, bezahlbar und mit echtem Mehrwert. Unser Team in Winterthur betreut Kunden in der gesamten Deutschschweiz, persönlich und auf Augenhöhe.',
    localBenefits: ['Schweizer Qualität', 'Persönliche Betreuung', 'Faire Preise', 'Schnelle Umsetzung'],
    stats: [{ label: 'Referenzen (Auszug)', value: 'schaltkraft.ch' }, { label: 'Referenzprojekte', value: 'auf Anfrage' }],
    localFaq: { question: 'Betreuen Sie auch Kunden ausserhalb der Deutschschweiz?', answer: 'Ja, wir arbeiten remote mit Kunden in der ganzen Schweiz zusammen. Persönliche Treffen sind in den meisten Fällen nicht nötig.' },
    localIndustries: [],
    additionalFaqs: [],
    whyChooseUs: '',
    metaTitle: '',
    metaDescription: '',
    keywords: [],
    hasPhysicalLocation: false,
    areaServed: [],
};


// CSS-"Browserfenster" fuer die Referenz-Collage im Hero (AUFTRAG-016, Baustein B).
// url = sichtbare URL-Zeile; ohne url zeigt die Leiste neutral "Referenzprojekt" (kein Link, keine URL).
function BrowserFrame({ url, children }: { url?: string; children: ReactNode }) {
    return (
        <div className="rounded-xl overflow-hidden border border-black/40 bg-neutral-900 shadow-2xl">
            <div className="flex items-center gap-1.5 px-3 py-2 bg-neutral-800">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400 shrink-0" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shrink-0" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-400 shrink-0" />
                {url ? (
                    <span className="ml-2 flex-1 truncate rounded-md bg-neutral-700/80 px-2.5 py-1 text-[11px] leading-none text-neutral-300">{url}</span>
                ) : (
                    <span className="ml-2 flex-1 truncate rounded-md bg-neutral-700/40 px-2.5 py-1 text-[11px] leading-none italic text-neutral-500">Referenzprojekt</span>
                )}
            </div>
            {children}
        </div>
    );
}

const heroReferenzen = {
    schaltkraft: { href: 'https://www.schaltkraft.ch', url: 'schaltkraft.ch', img: '/images/webdesign-hero-refs/webdesign-ref-schaltkraft-2026.webp', alt: 'Referenz: Website Schaltkraft AG' },
    elektrotel: { href: 'https://www.elektro-tel.ch', url: 'elektro-tel.ch', img: '/images/webdesign-hero-refs/webdesign-ref-elektrotel-2026.webp', alt: 'Referenz: Website Elektro-Tel AG' },
    // [11.12.2026] Inhaber: BeerTracker und Höppli Architektur ersetzt durch LWL-Techniker und Apple Property Group
    lwlTechniker: { href: 'https://lwl-techniker.ch', url: 'lwl-techniker.ch', img: '/images/webdesign-hero-refs/webdesign-ref-lwl-techniker-2026.webp', alt: 'Referenz: Website LWL-Techniker Schweiz GmbH' },
    appleGroup: { href: 'https://apple-group.ch', url: 'apple-group.ch', img: '/images/webdesign-hero-refs/webdesign-ref-apple-group-2026.webp', alt: 'Referenz: Website Apple Property Group AG' },
};

interface WebdesignContentProps {
    /**
     * Region-Daten aus content/leistungen/webdesign-regions/<slug>.json.
     * Wenn nicht gesetzt, rendert die Komponente den Hub-Modus mit hubDefaultData.
     */
    data?: WebdesignRegionData;
    showRegionalLinks?: boolean;
}

// Icon-Mapping-Funktion für Branchen
const getIndustryIcon = (industryName: string) => {
    const iconMap: Record<string, any> = {
        'Maschinenbau & Industrie': Factory,
        'Gesundheit & Medizintechnik': Stethoscope,
        'Einzelhandel & Gastronomie': ShoppingBag,
        'Tech-Startups & Innovation': Lightbulb,
        'Finanzdienstleistungen': Landmark,
        'Kreativagenturen & Design': PaletteIcon,
        'Tech & Startups': Cpu,
        'Beratung & Consulting': Users,
        'Industrie & Produktion': Factory,
        'Weinbau & Landwirtschaft': Wine,
        'Tourismus & Rheinfall': Plane,
        'Handwerk & Gewerbe': Hammer,
        'Hotellerie & Gastronomie': Utensils,
        'Obstbau & Direktvermarktung': Apple,
        'Handwerk & Bau': Hammer,
        'Bootsbau & Wassersport': Ship,
        'Textil & Mode': Shirt,
        'Finanzwesen & Versicherungen': Landmark,
        'Gastronomie & Veranstaltungen': CalendarDays,
        'Beratung & Dienstleistungen': Users,
        'Bundesverwaltung & NGOs': Building2,
        'Tourismus & UNESCO-Welterbe': Plane,
        'Bildung & Forschung': GraduationCap,
        'Kulturinstitutionen & Museen': Music,
        'Pharma & Life Sciences': Pill,
        'Chemie & Industrie': FlaskConical,
        'Kunst & Galerien': PaletteIcon,
        'Logistik & Rheinhafen': Truck,
        'Hotellerie & Luxus-Tourismus': Hotel,
        'Ausflugsschifffahrt & Wassersport': Ship,
        'Kultur & Event-Locations': Music,
        'Gesundheit & Wellness': Heart,
        'Energie & Cleantech': Zap,
        'Logistik & Industrie': Truck,
        'Gesundheitswesen & Kliniken': Stethoscope,
        'Handwerk & KMU': Wrench,
        'Blockchain & Crypto': Bitcoin,
        'Unternehmensberatung': Users,
        'Tech-Konzerne & Innovation': Cpu,
        'Uhrenindustrie & Präzision': Clock,
        'Gesundheit & Kliniken': Stethoscope,
        'Tourismus & Barockstadt': Plane,
        'Gewerbe & Handwerk': Hammer,
        'Luxushotellerie & Resorts': Hotel,
        'Skischulen & Bergbahnen': Mountain,
        'Gastronomie & Kulinarik': Utensils,
        'Bau & Energietechnik': HardHat,
    };
    return iconMap[industryName] || Factory;
};

export function WebdesignContent({ data, showRegionalLinks = true }: WebdesignContentProps) {
    const [openFaq, setOpenFaq] = useState<number | null>(null);
    const isHubPage = !data;
    const content = data ?? hubDefaultData;
    const regionSlug = data?.slug;

    const regions = [
        { name: 'Winterthur', href: '/webdesign/winterthur' },
        { name: 'Zürich', href: '/webdesign/zuerich' },
        { name: 'Schaffhausen', href: '/webdesign/schaffhausen' },
        { name: 'Thurgau', href: '/webdesign/thurgau' },
        { name: 'St. Gallen', href: '/webdesign/st-gallen' },
        { name: 'Bern', href: '/webdesign/bern' },
        { name: 'Basel', href: '/webdesign/basel' },
        { name: 'Luzern', href: '/webdesign/luzern' },
        { name: 'Aargau', href: '/webdesign/aargau' },
        { name: 'Zug', href: '/webdesign/zug' },
        { name: 'Solothurn', href: '/webdesign/solothurn' },
        { name: 'Graubünden', href: '/webdesign/graubuenden' },
    ].filter(r => r.href !== `/webdesign/${regionSlug}`);

    const hatBranchen = !!(regionSlug && content.localIndustries && content.localIndustries.length > 0);
    const abschnitte = isHubPage ? ABSCHNITTE_HUB : ABSCHNITTE_REGION.filter((e) => e.id !== 'branchen' || hatBranchen);

    return (
        <>
            {/* Hero Section */}
            <section className="relative py-16 lg:py-24 bg-gradient-to-br from-background via-background to-surface overflow-hidden">
                <div className="absolute inset-0 opacity-60 bg-[radial-gradient(ellipse_60%_50%_at_70%_20%,rgba(61,150,70,0.14),transparent),radial-gradient(ellipse_50%_40%_at_15%_85%,rgba(61,150,70,0.10),transparent)]" aria-hidden="true" />
                <div className="container mx-auto px-4 relative z-10">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <AnimatedSection animation="slideUp">
                            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-text-primary mb-6 leading-tight">
                                <span className="gradient-text">{content.headline}</span>
                            </h1>
                            <p className="text-2xl md:text-3xl text-primary font-medium mb-6 leading-snug">
                                {content.subheadline}
                            </p>
                            <p className="text-xl text-text-secondary max-w-xl mb-10 leading-relaxed">
                                {content.description}
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4">
                                <Button variant="primary" size="lg" asChild>
                                    <Link href="/kontakt">
                                        Kostenloses Erstgespräch
                                        <ArrowRight className="w-5 h-5" />
                                    </Link>
                                </Button>
                                <Button variant="outline" size="lg" asChild>
                                    <a href="#pakete">
                                        Pakete ansehen
                                    </a>
                                </Button>
                            </div>
                        </AnimatedSection>
                        {isHubPage ? (
                            <AnimatedSection animation="slideUp" delay={0.2} className="hidden lg:block">
                                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                                    {/* Positionstausch (Inhaber 11.08.): Schaltkraft ist die Vorzeige-Referenz
                                        und steht zuvorderst (z-30), die Referenz oben links rueckt nach hinten. */}
                                    <a href={heroReferenzen.lwlTechniker.href} target="_blank" rel="noopener" className="absolute left-0 top-0 z-10 block w-[62%] -rotate-3 transition-transform duration-300 hover:-translate-y-1 hover:rotate-0">
                                        <BrowserFrame url={heroReferenzen.lwlTechniker.url}>
                                            <Image src={heroReferenzen.lwlTechniker.img} alt={heroReferenzen.lwlTechniker.alt} width={800} height={557} className="w-full h-auto" />
                                        </BrowserFrame>
                                    </a>
                                    <a href={heroReferenzen.elektrotel.href} target="_blank" rel="noopener" className="absolute right-0 top-[10%] z-20 block w-[55%] rotate-2 transition-transform duration-300 hover:-translate-y-1 hover:rotate-0">
                                        <BrowserFrame url={heroReferenzen.elektrotel.url}>
                                            <Image src={heroReferenzen.elektrotel.img} alt={heroReferenzen.elektrotel.alt} width={800} height={557} className="w-full h-auto" />
                                        </BrowserFrame>
                                    </a>
                                    <a href={heroReferenzen.schaltkraft.href} target="_blank" rel="noopener" className="absolute left-[2%] top-[47%] z-30 block w-[56%] rotate-1 transition-transform duration-300 hover:-translate-y-1 hover:rotate-0">
                                        <BrowserFrame url={heroReferenzen.schaltkraft.url}>
                                            <Image src={heroReferenzen.schaltkraft.img} alt={heroReferenzen.schaltkraft.alt} width={800} height={557} className="w-full h-auto" />
                                        </BrowserFrame>
                                    </a>
                                    <a href={heroReferenzen.appleGroup.href} target="_blank" rel="noopener" className="absolute right-[-12%] top-[56%] z-40 block w-[52%] -rotate-6 transition-transform duration-300 hover:-translate-y-1 hover:rotate-0">
                                        <BrowserFrame url={heroReferenzen.appleGroup.url}>
                                            <Image src={heroReferenzen.appleGroup.img} alt={heroReferenzen.appleGroup.alt} width={800} height={557} className="w-full h-auto" />
                                        </BrowserFrame>
                                    </a>
                                </div>
                            </AnimatedSection>
                        ) : content.regionalImage ? (
                            <AnimatedSection animation="slideUp" delay={0.2} className="hidden lg:block">
                                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-border">
                                    <Image
                                        src={content.regionalImage}
                                        alt={content.headline}
                                        fill
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent" />
                                </div>
                            </AnimatedSection>
                        ) : null}
                    </div>
                </div>
            </section>

            {/* Handy: Untermenü der Seite, klebt danach unter der Kopfzeile */}
            <Abschnittsleiste eintraege={abschnitte} />

            {/* Regional Intro Section - Unique per Region */}
            <section className="py-12 lg:py-16 bg-background">
                <div className="container mx-auto px-4">
                    <div>
                        <AnimatedSection animation="slideUp">
                            <p className="text-xl text-text-secondary leading-relaxed mb-10 max-md:text-base max-md:mb-6">
                                {content.intro}
                            </p>

                            {/* Local Benefits & Stats */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-md:gap-4">
                                {/* Benefits */}
                                <div className="p-8 rounded-2xl bg-card border border-border max-md:p-5">
                                    <h3 className="text-xl font-bold text-text-primary mb-6 max-md:mb-4">Ihre Vorteile</h3>
                                    <div className="grid grid-cols-2 gap-4 max-md:gap-3">
                                        {content.localBenefits.map((benefit, i) => (
                                            <div key={i} className="flex items-center gap-3 max-md:gap-2">
                                                <Check className="w-5 h-5 text-primary flex-shrink-0" />
                                                <span className="text-base text-text-secondary max-md:text-sm">{benefit}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Stats */}
                                <div className="p-8 rounded-2xl bg-primary/5 border border-primary max-md:p-5">
                                    <h3 className="text-xl font-bold text-text-primary mb-6 max-md:mb-4">In Zahlen</h3>
                                    <div className="grid grid-cols-2 gap-6">
                                        {content.stats.map((stat, i) => (
                                            <div key={i} className="text-center">
                                                <div className="text-3xl font-bold text-primary mb-2 max-md:text-xl max-md:break-words max-md:mb-1">{stat.value}</div>
                                                <div className="text-sm text-text-secondary">{stat.label}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </AnimatedSection>
                    </div>
                </div>
            </section>

            {/* Pricing Section - Differentiated for Hub vs Spoke */}
            <section id="pakete" className={`py-16 lg:py-24 bg-surface max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-16 max-md:mb-6">
                        <h2 className="text-4xl md:text-5xl font-bold text-text-primary mb-6 max-md:mb-3">
                            {isHubPage ? 'Investition in Ihre digitale Zukunft' : `Webdesign-Pakete für ${content.headline.replace('Webdesign ', '')}`}
                        </h2>
                        <p className="text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed max-md:text-base">
                            {isHubPage
                                ? 'Faire Preise, keine Überraschungen. Jedes Projekt beginnt mit einem kostenlosen Erstgespräch.'
                                : 'Dieselbe Qualität, angepasst an Ihre regionalen Bedürfnisse.'}
                        </p>
                    </AnimatedSection>

                    {isHubPage ? (
                        /* Hub: Full detailed packages. Handy: ein Paket je Reiter, Preis steht im Reiter (alle drei ohne Antippen sichtbar) */
                        <MobilReiter
                            name="paket"
                            label="Webdesign-Pakete"
                            rasterKlasse="grid grid-cols-1 lg:grid-cols-3 gap-8"
                            eintraege={packages.map((pkg) => ({
                                id: pkg.name.toLowerCase(),
                                label: pkg.name,
                                zusatz: pkg.price,
                                badge: pkg.popular ? 'Beliebt' : undefined,
                            }))}
                        >
                            {packages.map((pkg, index) => (
                                <AnimatedSection
                                    key={index}
                                    animation="slideUp"
                                    delay={index * 0.15}
                                    className={`relative p-10 rounded-3xl border-2 hover:-translate-y-3 ${pkg.popular
                                        ? 'bg-gradient-to-br from-primary via-primary to-primary/90 text-white border-primary shadow-2xl shadow-primary/30 scale-105 hover:scale-[1.07]'
                                        : 'bg-gradient-to-br from-card to-surface border-border hover:border-primary hover:shadow-2xl hover:scale-[1.02]'
                                        } transition-all duration-200 max-md:p-6 max-md:scale-100 max-md:hover:scale-100 max-md:hover:translate-y-0`}
                                >
                    {pkg.popular && (
                        <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-white text-primary text-sm font-bold px-6 py-2 rounded-full shadow-lg max-md:hidden">
                            Beliebt
                        </div>
                    )}

                                    <div className="text-center mb-8 max-md:mb-5">
                                        <h3 className={`text-3xl font-bold mb-3 ${pkg.popular ? 'text-white' : 'text-text-primary'} max-md:sr-only`}>
                                            {pkg.name}
                                        </h3>
                                        <div className={`text-5xl font-extrabold mb-3 ${pkg.popular ? 'text-white' : 'text-primary'} max-md:text-4xl max-md:mb-2`}>
                                            {pkg.price}
                                        </div>
                                        <p className={`text-base mb-4 ${pkg.popular ? 'text-white/90' : 'text-text-secondary'} max-md:mb-3`}>
                                            {pkg.description}
                                        </p>
                                        <div className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${pkg.popular ? 'bg-white/20 text-white' : 'bg-primary/15 text-primary'} max-md:py-1.5`}>
                                            {pkg.platforms}
                                        </div>
                                    </div>

                                    <ul className="space-y-4 mb-10 max-md:space-y-2 max-md:mb-6">
                                        {pkg.features.map((feature, i) => (
                                            <li key={i} className="flex items-start gap-3">
                                                <Check className={`w-6 h-6 flex-shrink-0 mt-0.5 ${pkg.popular ? 'text-white' : 'text-primary'} max-md:w-5 max-md:h-5`} />
                                                <span className={`text-base leading-relaxed ${pkg.popular ? 'text-white/95' : 'text-text-secondary'}`}>
                                                    {feature}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>

                                    <Button
                                        variant={pkg.popular ? 'secondary' : 'primary'}
                                        size="lg"
                                        className={`w-full text-base py-6 ${pkg.popular ? 'bg-white text-primary hover:bg-white/95 shadow-lg' : 'hover:scale-105'} transition-all max-md:py-3 max-md:hover:scale-100`}
                                        asChild
                                    >
                                        <Link href="/kontakt">
                                            Jetzt anfragen
                                            <ArrowRight className="w-5 h-5" />
                                        </Link>
                                    </Button>
                                </AnimatedSection>
                            ))}
                        </MobilReiter>
                    ) : (
                        /* Spoke: Condensed packages with CTA to Hub */
                        <div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 max-md:gap-3 max-md:mb-6">
                                {packages.map((pkg, index) => (
                                    <AnimatedSection
                                        key={index}
                                        animation="slideUp"
                                        delay={index * 0.1}
                                        className={`p-8 rounded-2xl border-2 text-center hover:-translate-y-1.5 ${pkg.popular
                                            ? 'bg-gradient-to-br from-primary to-primary/90 text-white border-primary shadow-xl scale-105'
                                            : 'bg-card border-border hover:border-primary hover:shadow-lg'
                                            } transition-all duration-200 max-md:p-5 max-md:scale-100`}
                                    >
                                        <h3 className={`text-xl font-bold mb-2 ${pkg.popular ? 'text-white' : 'text-text-primary'}`}>
                                            {pkg.name}
                                        </h3>
                                        <div className={`text-3xl font-extrabold mb-3 ${pkg.popular ? 'text-white' : 'text-primary'}`}>
                                            {pkg.price}
                                        </div>
                                        <p className={`text-sm leading-relaxed ${pkg.popular ? 'text-white/80' : 'text-text-secondary'}`}>
                                            {pkg.features.slice(0, 3).join(' • ')}
                                        </p>
                                    </AnimatedSection>
                                ))}
                            </div>
                            <div className="text-center">
                                <Button variant="outline" size="lg" asChild className="hover:scale-105 transition-transform">
                                    <Link href="/webdesign#pakete">
                                        Alle Pakete im Detail ansehen
                                        <ArrowRight className="w-5 h-5" />
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Local Industries Section - Only for regional pages */}
            {hatBranchen && (
                <section id="branchen" className={`py-12 lg:py-16 bg-background ${mobil.sprungziel}`}>
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-12 max-md:mb-6">
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4 max-md:mb-3">
                                Webdesign für {content.headline.replace('Webdesign ', '')}er Branchen
                            </h2>
                            <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed max-md:text-base">
                                Wir verstehen die spezifischen Anforderungen der lokalen Wirtschaft und entwickeln Lösungen, die zum Betrieb passen.
                            </p>
                        </AnimatedSection>

                        {/* Handy: Branchen als Zeilen zum Aufklappen (die erste offen), ab md das bisherige Bento-Raster */}
                        <Aufklappzeilen rasterKlasse="grid grid-cols-1 md:grid-cols-6 gap-6 auto-rows-fr max-md:auto-rows-auto">
                            {content.localIndustries.map((industry, index) => {
                                // Bento-Grid: Variiere die Spaltengröße für visuelle Hierarchie
                                let colSpan = 'md:col-span-2';
                                if (index === 0) colSpan = 'md:col-span-4';
                                else if (index === 2) colSpan = 'md:col-span-3';
                                else if (index === 3) colSpan = 'md:col-span-3';
                                
                                const IconComponent = getIndustryIcon(industry.name);
                                
                                return (
                                    <Aufklappzeile
                                        key={index}
                                        offen={index === 0}
                                        stil={index ? { animationDelay: `${index * 0.12}s` } : undefined}
                                        karteKlasse={`reveal reveal-slide-up ${colSpan} group relative p-10 rounded-3xl bg-card border border-border/50 hover:border-primary/30 hover:-translate-y-1.5 hover:scale-[1.01] transition-all duration-200 shadow-sm hover:shadow-[0_0_40px_rgba(61,150,70,0.12)] max-md:shadow-none max-md:hover:shadow-none max-md:hover:translate-y-0 max-md:hover:scale-100`}
                                        titelKlasse="relative z-10 text-xl font-bold text-text-primary mb-4 group-hover:text-primary transition-colors duration-200"
                                        titelAbstand="mt-6"
                                        symbol={
                                            <span className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-200 max-md:contents">
                                                <IconComponent className="w-8 h-8 text-primary" />
                                            </span>
                                        }
                                        titel={industry.name}
                                    >
                                        {/* Subtiler Glow-Effekt mit Primary-Farbe */}
                                        <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none max-md:hidden"
                                             style={{
                                                 background: 'radial-gradient(circle at center, rgba(61, 150, 70, 0.05) 0%, transparent 70%)'
                                             }}
                                        />
                                        <p className="relative z-10 text-base text-text-secondary mb-8 leading-relaxed max-md:mb-3 max-md:text-[0.9375rem]">
                                            {industry.description}
                                        </p>
                                        <div className="relative z-10 pt-6 border-t border-border/60 max-md:pt-3">
                                            <p className="text-sm text-primary font-semibold mb-3 max-md:mb-1">
                                                Was diese Branche braucht:
                                            </p>
                                            <p className="text-sm text-text-secondary leading-relaxed">
                                                {industry.websiteNeeds}
                                            </p>
                                        </div>
                                    </Aufklappzeile>
                                );
                            })}
                        </Aufklappzeilen>

                        {content.whyChooseUs && (
                            <div className="mt-16 text-center max-md:mt-8">
                                <div className="inline-block p-12 rounded-3xl bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/20 max-w-4xl max-md:p-6 max-md:rounded-2xl">
                                    {/* Großes Icon oben */}
                                    <div className="w-20 h-20 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-6 max-md:w-12 max-md:h-12 max-md:mb-3">
                                        <Star className="w-10 h-10 text-primary max-md:w-6 max-md:h-6" />
                                    </div>

                                    <h3 className="text-2xl font-bold text-text-primary mb-4 max-md:text-xl max-md:mb-2">
                                        Warum InfraOne für {content.headline.replace('Webdesign ', '')}?
                                    </h3>

                                    <p className="text-lg text-text-secondary leading-relaxed max-md:text-base">
                                        {content.whyChooseUs}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* References Section */}
            <section id="referenzen" className={`py-16 lg:py-24 bg-background max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-16 max-md:mb-6">
                        <h2 className="text-4xl md:text-5xl font-bold text-text-primary mb-6 max-md:mb-3">
                            Unsere Referenzen
                        </h2>
                        <p className="text-xl text-text-secondary max-md:text-base">Projekte, auf die wir stolz sind</p>
                    </AnimatedSection>

                    {/* [11.12.2026] vier Referenzen: 2 x 2 statt drei Spalten (sonst eine einzelne Karte in der zweiten Reihe).
                        Handy: Karten seitlich wischen, Reihenfolge unverändert */}
                    {/* Ab 768 px blendet wie bisher jede Karte einzeln ein (gleiche Verzögerung wie das frühere StaggerContainer);
                        auf dem Handy blendet die Reihe als Ganzes ein (die Reihe ist dort selbst eine Rollfläche). */}
                    <Wischreihe label="Referenzen" einblenden rasterKlasse="reveal-stagger-container grid grid-cols-1 md:grid-cols-2 gap-6">
                        {references.map((ref, index) => (
                            <StaggerItem key={index} style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="h-full rounded-2xl bg-card border border-border hover:border-primary transition-colors overflow-hidden">
                                    {ref.image && (ref.url ? (
                                        <a href={ref.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden bg-surface">
                                            <Image
                                                src={ref.image}
                                                alt={`Website ${ref.name}`}
                                                width={400}
                                                height={280}
                                                className="w-full h-56 object-contain p-4 hover:scale-105 transition-transform duration-200 max-md:h-40 max-md:p-3"
                                            />
                                        </a>
                                    ) : (
                                        <div className="block overflow-hidden bg-surface">
                                            <Image
                                                src={ref.image}
                                                alt={`Website ${ref.name}`}
                                                width={400}
                                                height={280}
                                                className="w-full h-56 object-contain p-4 max-md:h-40 max-md:p-3"
                                            />
                                        </div>
                                    ))}
                                    <div className="p-6 max-md:p-5">
                                        <div className="mb-4 max-md:mb-2">
                                            <h3 className="text-lg font-bold text-text-primary mb-1">{ref.name}</h3>
                                            <p className="text-sm text-text-secondary">{ref.description}</p>
                                        </div>
                                        {ref.url && (
                                            <a
                                                href={ref.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-2 text-primary text-sm font-medium hover:underline mb-4 max-md:min-h-11 max-md:mb-1"
                                            >
                                                Website ansehen
                                                <ExternalLink className="w-4 h-4" />
                                            </a>
                                        )}
                                        {ref.quote && (
                                            <div className="pt-4 border-t border-border">
                                                <div className="flex gap-1 mb-2">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star key={i} className="w-4 h-4 fill-primary text-primary" />
                                                    ))}
                                                </div>
                                                <p className="text-sm text-text-secondary italic mb-2">"{ref.quote}"</p>
                                                <p className="text-xs text-text-secondary">
                                                    <span className="font-medium text-text-primary">{ref.author}</span>, {ref.role}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </StaggerItem>
                        ))}
                    </Wischreihe>

                    {!isHubPage && (
                        <div className="text-center mt-12 max-md:mt-6">
                            <Link
                                href="/webdesign#referenzen"
                                className="inline-flex items-center gap-2 text-primary font-medium hover:underline max-md:min-h-11"
                            >
                                Alle Referenzen auf der Webdesign-Hauptseite ansehen
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    )}
                </div>
            </section>

            {/* Hub-Exclusive: Methodology Section */}
            {isHubPage && (
                <section id="ablauf" className={`py-16 lg:py-24 bg-surface max-md:py-12 ${mobil.sprungziel}`}>
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-16 max-md:mb-6">
                            <h2 className="text-4xl md:text-5xl font-bold text-text-primary mb-6 max-md:mb-3">
                                So arbeiten wir
                            </h2>
                            <p className="text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed max-md:text-base">
                                Ein strukturierter Prozess für messbare Ergebnisse. Vier Phasen von der Idee bis zum Launch.
                            </p>
                        </AnimatedSection>

                        {/* Handy: vier Phasen als schlichte Zeilen mit Trennlinie (Symbol links), ab md die bisherigen Karten */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-md:gap-0 max-md:border-t max-md:border-border">
                            {[
                                { step: '01', title: 'Discovery', desc: 'Wir analysieren Ihre Ziele, Zielgruppe und Wettbewerber. Gemeinsam definieren wir die optimale Strategie.', icon: Target },
                                { step: '02', title: 'Design', desc: 'Modernes UI/UX-Design, das Ihre Marke stärkt. Wireframes und interaktive Prototypen zur Freigabe.', icon: Palette },
                                { step: '03', title: 'Entwicklung', desc: 'Sauberer Code, optimierte Performance. Wir bauen mit bewährten Technologien für maximale Stabilität.', icon: Wrench },
                                { step: '04', title: 'Launch', desc: 'Testing, SEO-Feinschliff und Go-Live. Danach: kontinuierliche Optimierung und Support.', icon: Rocket },
                            ].map((phase, index) => {
                                const IconComponent = phase.icon;
                                return (
                                    <AnimatedSection
                                        key={index}
                                        animation="slideUp"
                                        delay={index * 0.1}
                                        className="group relative p-10 rounded-3xl bg-card border border-border/50 hover:border-primary/30 hover:-translate-y-1.5 hover:scale-[1.01] transition-all duration-200 shadow-sm hover:shadow-[0_0_40px_rgba(61,150,70,0.12)] max-md:rounded-none max-md:border-0 max-md:border-b max-md:border-border max-md:bg-transparent max-md:px-0 max-md:py-4 max-md:shadow-none max-md:hover:shadow-none max-md:hover:translate-y-0 max-md:hover:scale-100"
                                    >
                                        {/* Subtiler Glow-Effekt mit Primary-Farbe */}
                                        <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none max-md:hidden"
                                             style={{
                                                 background: 'radial-gradient(circle at center, rgba(61, 150, 70, 0.05) 0%, transparent 70%)'
                                             }}
                                        />

                                        <div className="relative z-10 max-md:grid max-md:grid-cols-[2.25rem_1fr] max-md:gap-x-3.5">
                                            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-all duration-200 max-md:row-span-3 max-md:w-9 max-md:h-9 max-md:rounded-[0.625rem] max-md:mb-0 max-md:group-hover:scale-100 max-md:group-hover:rotate-0">
                                                <IconComponent className="w-8 h-8 text-primary max-md:w-5 max-md:h-5" />
                                            </div>
                                            <div className="text-xs font-bold text-primary mb-2 max-md:mb-0.5">{phase.step}</div>
                                            <h3 className="text-xl font-bold text-text-primary mb-3 group-hover:text-primary transition-colors duration-200 max-md:text-base max-md:mb-1">{phase.title}</h3>
                                            <p className="text-base text-text-secondary leading-relaxed max-md:text-[0.9375rem]">{phase.desc}</p>
                                        </div>
                                    </AnimatedSection>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {/* Platforms Section */}
            <section id="technologie" className={`py-16 lg:py-24 bg-background max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-16 max-md:mb-6">
                        <h2 className="text-4xl md:text-5xl font-bold text-text-primary mb-6 max-md:mb-3">
                            Welche Technologie passt zu Ihnen?
                        </h2>
                        <p className="text-xl text-text-secondary max-md:text-base">Wir beraten Sie ehrlich, ohne Buzzwords</p>
                    </AnimatedSection>

                    {/* Handy: drei Technologien als Reiter (Name im Reiter), ab md das bisherige Raster */}
                    <MobilReiter
                        name="technologie"
                        label="Technologien"
                        rasterKlasse="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                        eintraege={platforms.map((platform) => ({
                            id: platform.name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, ''),
                            label: platform.name.split(' + ')[0],
                            symbol: platform.icon,
                            badge: platform.highlight ? 'Empfohlen' : undefined,
                        }))}
                    >
                        {platforms.map((platform, index) => (
                            <div
                                key={index}
                                className={`p-6 rounded-2xl border hover:-translate-y-[5px] transition-transform duration-300 ${platform.highlight
                                    ? 'bg-primary/5 border-primary'
                                    : 'bg-card border-border'
                                    } max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 max-md:hover:translate-y-0`}
                            >
                                {platform.highlight && (
                                    <span className="inline-block bg-primary text-white text-xs font-bold px-3 py-1 rounded-full mb-4 max-md:hidden">
                                        Empfohlen
                                    </span>
                                )}
                                <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 max-md:hidden">
                                    {platform.icon}
                                </div>
                                <h3 className="text-xl font-bold text-text-primary mb-2 max-md:sr-only">{platform.name}</h3>
                                <p className="text-primary font-medium text-sm mb-3 max-md:text-base max-md:mb-2">{platform.description}</p>
                                <p className="text-sm text-text-secondary mb-4 max-md:text-[0.9375rem] max-md:mb-3">{platform.forWhom}</p>

                                {isHubPage && (
                                    <>
                                        <div className="space-y-2 mb-4 max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-2 max-md:space-y-0 max-md:mb-3">
                                            {platform.pros.map((pro, i) => (
                                                <div key={i} className="flex items-center gap-2 text-sm">
                                                    <Check className="w-4 h-4 text-primary max-md:shrink-0" />
                                                    <span className="text-text-secondary">{pro}</span>
                                                </div>
                                            ))}
                                        </div>

                                        {platform.cons && (
                                            <div className="text-xs text-text-secondary opacity-70">
                                                Zu beachten: {platform.cons.join(', ')}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </MobilReiter>

                    {/* Keystatic Highlight - Hub-only */}
                    {isHubPage && (
                        <div className="mt-12 max-md:mt-8">
                            <div className="p-8 rounded-2xl bg-gradient-to-r from-primary/10 to-primary/5 border border-primary max-md:p-5">
                                <div className="space-y-8 max-md:space-y-6">
                                    <div className="text-center">
                                        <h3 className="text-2xl md:text-3xl font-bold text-text-primary mb-4 max-md:text-xl max-md:mb-2">
                                            Keystatic CMS: Ihr Content, Ihre Kontrolle
                                        </h3>
                                        <p className="text-text-secondary max-w-2xl mx-auto max-md:text-[0.9375rem]">
                                            Keystatic ist ein modernes Content Management System, das direkt in Ihre Website integriert ist.
                                            Keine separate Admin-Oberfläche, keine komplizierte Einarbeitung – einfach einloggen und loslegen.
                                        </p>
                                    </div>

                                    {/* Feature Grid */}
                                    {/* Handy: drei Funktionen als Zeilen zum Aufklappen (die erste offen), ab md die bisherigen Karten */}
                                    <Aufklappzeilen rasterKlasse="grid md:grid-cols-3 gap-6">
                                        {[
                                            { titel: 'Visueller Editor', icon: Palette, text: 'Bearbeiten Sie Texte, Bilder und Inhalte direkt im Browser – mit sofortiger Live-Vorschau.' },
                                            { titel: 'Git-basiert', icon: Code, text: 'Alle Änderungen werden versioniert gespeichert. Jederzeit zurückrollen, nichts geht verloren.' },
                                            { titel: 'Blitzschnell', icon: Rocket, text: 'Keine Datenbank, keine Server-Last. Ihre Website lädt schneller als je zuvor.' },
                                        ].map((funktion, i) => {
                                            const FunktionIcon = funktion.icon;
                                            return (
                                                <Aufklappzeile
                                                    key={funktion.titel}
                                                    offen={i === 0}
                                                    ebene="h4"
                                                    karteKlasse="p-4 rounded-xl bg-card border border-border"
                                                    titelKlasse="font-bold text-text-primary mb-2"
                                                    titelAbstand="mt-3"
                                                    symbol={
                                                        <span className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center max-md:contents">
                                                            <FunktionIcon className="w-5 h-5 text-primary" />
                                                        </span>
                                                    }
                                                    titel={funktion.titel}
                                                >
                                                    <p className="text-sm text-text-secondary max-md:text-[0.9375rem]">
                                                        {funktion.text}
                                                    </p>
                                                </Aufklappzeile>
                                            );
                                        })}
                                    </Aufklappzeilen>

                                    {/* Image Gallery (Handy: seitlich wischen) */}
                                    <Wischreihe label="Bildschirmfotos Keystatic" rasterKlasse="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                        <a
                                            href="/images/keyststic_dashboard.jpg"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group rounded-xl overflow-hidden shadow-lg border border-border hover:border-primary transition-all hover:shadow-xl"
                                        >
                                            <div className="relative overflow-hidden">
                                                <Image
                                                    src="/images/keyststic_dashboard.jpg"
                                                    alt="Keystatic Dashboard – Übersichtliche Content-Verwaltung mit allen Bereichen Ihrer Website"
                                                    width={400}
                                                    height={250}
                                                    className="w-full h-auto group-hover:scale-105 transition-transform duration-200 max-md:aspect-[16/10] max-md:object-cover max-md:object-left-top"
                                                />
                                                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors flex items-center justify-center">
                                                    <ExternalLink className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
                                                </div>
                                            </div>
                                            <p className="p-3 text-xs text-text-secondary bg-card group-hover:text-primary transition-colors">Dashboard-Übersicht</p>
                                        </a>
                                        <a
                                            href="/images/keyststic_example-projects.jpg"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group rounded-xl overflow-hidden shadow-lg border border-border hover:border-primary transition-all hover:shadow-xl"
                                        >
                                            <div className="relative overflow-hidden">
                                                <Image
                                                    src="/images/keyststic_example-projects.jpg"
                                                    alt="Keystatic Projekteverwaltung – Einfache Bearbeitung von Portfolio und Referenzen"
                                                    width={400}
                                                    height={250}
                                                    className="w-full h-auto group-hover:scale-105 transition-transform duration-200 max-md:aspect-[16/10] max-md:object-cover max-md:object-left-top"
                                                />
                                                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors flex items-center justify-center">
                                                    <ExternalLink className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
                                                </div>
                                            </div>
                                            <p className="p-3 text-xs text-text-secondary bg-card group-hover:text-primary transition-colors">Projekte verwalten</p>
                                        </a>
                                        <a
                                            href="/images/keyststic_example-jobs.jpg"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group rounded-xl overflow-hidden shadow-lg border border-border hover:border-primary transition-all hover:shadow-xl sm:col-span-2 md:col-span-1"
                                        >
                                            <div className="relative overflow-hidden">
                                                <Image
                                                    src="/images/keyststic_example-jobs.jpg"
                                                    alt="Keystatic Stellenanzeigen – Karriereseite selbst pflegen ohne Programmierkenntnisse"
                                                    width={400}
                                                    height={250}
                                                    className="w-full h-auto group-hover:scale-105 transition-transform duration-200 max-md:aspect-[16/10] max-md:object-cover max-md:object-left-top"
                                                />
                                                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors flex items-center justify-center">
                                                    <ExternalLink className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
                                                </div>
                                            </div>
                                            <p className="p-3 text-xs text-text-secondary bg-card group-hover:text-primary transition-colors">Jobs & Karriere</p>
                                        </a>
                                    </Wischreihe>

                                    {/* Benefits List */}
                                    <div className="grid md:grid-cols-2 gap-4 max-md:gap-2.5">
                                        {[
                                            'Live-Vorschau beim Bearbeiten',
                                            'Keine Software-Installation nötig',
                                            'Mehrere Benutzer gleichzeitig',
                                            'Automatische Backups via Git',
                                            'Schweizer Hosting inklusive',
                                            'SEO-Optimierung eingebaut',
                                        ].map((benefit, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <Check className="w-5 h-5 text-primary flex-shrink-0 max-md:w-4 max-md:h-4" />
                                                <span className="text-text-secondary max-md:text-[0.9375rem]">{benefit}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* FAQs Section */}
            <section id="fragen" className={`py-16 lg:py-24 bg-background max-md:py-12 ${mobil.sprungziel}`}>
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-16 max-md:mb-6">
                        <h2 className="text-4xl md:text-5xl font-bold text-text-primary mb-6 max-md:mb-0">
                            Häufige Fragen
                        </h2>
                    </AnimatedSection>

                    <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start max-md:space-y-3">
                        {isHubPage && faqs.map((faq, index) => (
                            <div
                                key={index}
                                className="rounded-xl border border-border bg-card overflow-hidden"
                            >
                                <button
                                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                                    className="w-full flex items-center justify-between p-4 text-left"
                                >
                                    <span className="font-medium text-text-primary">{faq.question}</span>
                                    <ChevronDown className={`w-5 h-5 text-primary transition-transform ${openFaq === index ? 'rotate-180' : ''}`} />
                                </button>
                                {openFaq === index && (
                                    <div className="px-4 pb-4">
                                        <p className="text-text-secondary">{faq.answer}</p>
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Local FAQ - Unique per Region */}
                        <div className="rounded-xl border-2 border-primary bg-primary/5 overflow-hidden">
                            <button
                                onClick={() => setOpenFaq(openFaq === 99 ? null : 99)}
                                className="w-full flex items-center justify-between p-4 text-left"
                            >
                                <span className="font-medium text-text-primary">{content.localFaq.question}</span>
                                <ChevronDown className={`w-5 h-5 text-primary transition-transform ${openFaq === 99 ? 'rotate-180' : ''}`} />
                            </button>
                            {openFaq === 99 && (
                                <div className="px-4 pb-4">
                                    <p className="text-text-secondary">{content.localFaq.answer}</p>
                                </div>
                            )}
                        </div>

                        {/* Additional FAQs - Unique per Region */}
                        {content.additionalFaqs && content.additionalFaqs.map((faq, index) => (
                            <div
                                key={`additional-${index}`}
                                className="rounded-xl border-2 border-primary bg-primary/5 overflow-hidden"
                            >
                                <button
                                    onClick={() => setOpenFaq(openFaq === (100 + index) ? null : (100 + index))}
                                    className="w-full flex items-center justify-between p-4 text-left"
                                >
                                    <span className="font-medium text-text-primary">{faq.question}</span>
                                    <ChevronDown className={`w-5 h-5 text-primary transition-transform ${openFaq === (100 + index) ? 'rotate-180' : ''}`} />
                                </button>
                                {openFaq === (100 + index) && (
                                    <div className="px-4 pb-4">
                                        <p className="text-text-secondary">{faq.answer}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Regional Links */}
            {showRegionalLinks && (
                <section className="py-12 lg:py-16 bg-surface">
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-12 max-md:mb-6">
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-6 max-md:mb-0">
                                Webdesign in Ihrer Region
                            </h2>
                        </AnimatedSection>
                        <div className="flex flex-wrap justify-center gap-4 max-md:gap-2.5">
                            {regions.map((region, index) => (
                                <Link
                                    key={index}
                                    href={region.href}
                                    className="px-6 py-3 rounded-xl bg-card border border-border hover:border-primary hover:bg-primary/5 transition-all text-text-primary font-medium max-md:px-4 max-md:py-2.5"
                                >
                                    {region.name}
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* CTA */}
            <section className="py-16 lg:py-20 bg-primary max-md:py-12">
                <div className="container mx-auto px-4 text-center text-white">
                    <h2 className="text-4xl md:text-5xl font-bold mb-6 max-md:mb-4">
                        Bereit für Ihre neue Website?
                    </h2>
                    <p className="text-xl opacity-90 mb-10 max-w-2xl mx-auto leading-relaxed max-md:text-lg max-md:mb-6">
                        Kostenloses Erstgespräch: Wir beraten Sie unverbindlich.
                    </p>
                    <Button
                        variant="secondary"
                        size="lg"
                        className="bg-white text-primary hover:bg-white/90"
                        asChild
                    >
                        <Link href="/kontakt">
                            Jetzt Kontakt aufnehmen
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                    </Button>
                </div>
            </section>
        </>
    );
}
