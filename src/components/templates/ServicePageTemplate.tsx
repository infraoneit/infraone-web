import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, CheckCircle, Phone, Users, Hash, Tv, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AnimatedSection, StaggerContainer, StaggerItem } from '@/components/ui/AnimatedSection';
import { FAQList } from '@/components/ui/FAQList';

interface Feature {
    number: string;
    title: string;
    description: string;
    highlight?: string;
}

interface ProcessStep {
    title: string;
    description: string;
}

interface Advantage {
    icon: React.ReactNode;
    title: string;
    description: string;
}

interface ContentSection {
    title: string;
    paragraphs: string[];
}

interface ServicePageProps {
    // Hero
    headline: string;
    subheadline: string;
    description: string;
    heroImage?: string;

    // Features
    features: Feature[];

    // Freie Inhaltssektionen (zwischen Features und Process)
    contentSections?: ContentSection[];

    // Process
    processHeadline?: string;
    processSteps?: ProcessStep[];

    // Advantages
    advantages?: Advantage[];

    // CTA
    // Pricing (Optional)
    pricingModules?: {
        vpbxBasic: {
            title: string;
            subtitle: string;
            tiers: { range: string; price: string }[];
            features: string[];
        };
        vpbxPlus: {
            title: string;
            subtitle: string;
            tiers: { range: string; price: string }[];
            features: string[];
        };
        tariffs: { name: string; price: string; description: string }[];
        internetTV: { name: string; price: string }[];
        phoneNumbers: { range: string; price: string }[];
    };
    ctaHeadline: string;
    ctaButtonLabel?: string;
    ctaButtonHref?: string;

    // FAQs
    faqs?: { question: string; answer: string }[];
}

export function ServicePageTemplate({
    headline,
    subheadline,
    description,
    heroImage,
    features,
    contentSections = [],
    processHeadline = 'So läuft unsere Zusammenarbeit ab',
    processSteps = [],
    advantages = [],
    pricingModules,
    ctaHeadline,
    ctaButtonLabel = 'Jetzt Beratung anfordern',
    ctaButtonHref = '/kontakt',
    faqs = [],
}: ServicePageProps) {
    return (
        <>
            {/* Hero Section */}
            <section className="relative py-12 md:py-16 lg:py-24 bg-gradient-to-br from-background via-background to-surface overflow-hidden">
                {/* Background Image - dezent wie bei IT-Support SEO Seiten */}
                {heroImage && (
                    <div className="absolute inset-0 opacity-10">
                        <Image
                            src={heroImage}
                            alt={headline}
                            fill
                            className="object-cover"
                            priority
                            quality={85}
                            sizes="100vw"
                            aria-hidden="true"
                        />
                    </div>
                )}

                <div className="container mx-auto px-4 relative z-10">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div className="max-w-xl">
                            <AnimatedSection animation="slideUp">
                                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-4">
                                    <span className="gradient-text">{headline}</span>
                                </h1>
                                <p className="text-xl md:text-2xl text-primary font-medium mb-4">
                                    {subheadline}
                                </p>
                                <p className="text-lg text-text-secondary max-w-2xl mb-8">
                                    {description}
                                </p>
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <Button variant="primary" size="lg" asChild>
                                        <Link href={ctaButtonHref}>
                                            {ctaButtonLabel}
                                            <ArrowRight className="w-5 h-5" />
                                        </Link>
                                    </Button>
                                    <Button variant="outline" size="lg" asChild>
                                        <a href="tel:+41522221818">
                                            <Phone className="w-5 h-5" />
                                            052 222 18 18
                                        </a>
                                    </Button>
                                </div>
                            </AnimatedSection>
                        </div>

                        {/* Hero Image on the right */}
                        {heroImage && (
                            <AnimatedSection animation="slideUp" delay={0.2} className="hidden lg:block">
                                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-border">
                                    <Image
                                        src={heroImage}
                                        alt={headline}
                                        fill
                                        className="object-cover"
                                        priority
                                        quality={85}
                                        sizes="(max-width: 1024px) 100vw, 50vw"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent" />
                                </div>
                            </AnimatedSection>
                        )}
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-16 lg:py-24 bg-surface">
                <div className="container mx-auto px-4">
                    {/* Spalten nach Eintragszahl: volle Reihen auf jedem Breakpoint
                        (6/3 Eintraege -> 3 Spalten, 4/2 -> 2 Spalten) */}
                    <StaggerContainer className={`grid grid-cols-1 md:grid-cols-2 ${features.length % 3 === 0 ? 'lg:grid-cols-3' : ''} gap-6 md:gap-8`} staggerDelay={0.15}>
                        {features.map((feature, index) => (
                            <StaggerItem key={index}>
                                <div
                                    className="group p-8 rounded-2xl bg-card border border-border hover:border-primary/50 hover:shadow-xl hover:-translate-y-[5px] transition-all duration-150"
                                >
                                    <div className="flex items-start gap-6">
                                        <span className="text-5xl font-bold text-primary/20 group-hover:text-primary/40 transition-colors">
                                            {feature.number}
                                        </span>
                                        <div>
                                            <h3 className="text-xl font-bold text-text-primary mb-2">
                                                {feature.title}
                                            </h3>
                                            <p className="text-text-secondary mb-4">
                                                {feature.description}
                                            </p>
                                            {feature.highlight && (
                                                <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
                                                    <CheckCircle className="w-4 h-4" />
                                                    {feature.highlight}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </StaggerItem>
                        ))}
                    </StaggerContainer>
                </div>
            </section>

            {/* Content Sections (Fliesstext in Lesebreite, alternierende Hintergründe) */}
            {contentSections.map((section, sectionIndex) => (
                <section
                    key={sectionIndex}
                    className={`py-16 lg:py-24 ${sectionIndex % 2 === 0 ? 'bg-background' : 'bg-surface'}`}
                >
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="max-w-3xl mx-auto text-text-secondary">
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-6">
                                {section.title}
                            </h2>
                            <div className="space-y-4">
                                {section.paragraphs.map((paragraph, paragraphIndex) => (
                                    <p key={paragraphIndex} className="text-lg text-text-secondary leading-relaxed">
                                        {paragraph}
                                    </p>
                                ))}
                            </div>
                        </AnimatedSection>
                    </div>
                </section>
            ))}

            {/* Process Section */}
            {processSteps.length > 0 && (
                <section className="py-16 lg:py-24 bg-background">
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary">
                                {processHeadline}
                            </h2>
                        </AnimatedSection>

                        <div>
                            <StaggerContainer className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6" staggerDelay={0.1}>
                                {processSteps.map((step, index) => (
                                    <StaggerItem key={index}>
                                        <div
                                            className="flex gap-6 p-6 rounded-xl bg-surface border border-border hover:border-primary/50 hover:translate-x-[10px] transition-all duration-300"
                                        >
                                            <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-bold text-lg">
                                                {index + 1}
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-text-primary mb-2">
                                                    {step.title}
                                                </h3>
                                                <p className="text-text-secondary">
                                                    {step.description}
                                                </p>
                                            </div>
                                        </div>
                                    </StaggerItem>
                                ))}
                            </StaggerContainer>
                        </div>
                    </div>
                </section>
            )}

            {/* Advantages Section */}
            {advantages.length > 0 && (
                <section className="py-16 lg:py-24 bg-surface">
                    <div className="container mx-auto px-4">
                        {/* 4 Vorteile -> 1/2/4 Spalten, 3 -> 1/3, sonst 1/2 (immer volle Reihen) */}
                        <StaggerContainer className={`grid grid-cols-1 ${advantages.length % 4 === 0 ? 'sm:grid-cols-2 lg:grid-cols-4' : advantages.length % 3 === 0 ? 'md:grid-cols-3' : 'sm:grid-cols-2'} gap-8`} staggerDelay={0.15}>
                            {advantages.map((advantage, index) => (
                                <StaggerItem key={index}>
                                    <div className="text-center p-6">
                                        <div className="w-16 h-16 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                                            {advantage.icon}
                                        </div>
                                        <h3 className="text-lg font-bold text-text-primary mb-2">
                                            {advantage.title}
                                        </h3>
                                        <p className="text-text-secondary text-sm">
                                            {advantage.description}
                                        </p>
                                    </div>
                                </StaggerItem>
                            ))}
                        </StaggerContainer>
                    </div>
                </section>
            )}

            {/* Pricing Section (Optional) */}
            {pricingModules && (
                <section id="preise" className="py-16 lg:py-24 bg-background">
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
                                Preisübersicht
                            </h2>
                            <p className="text-text-secondary">
                                Peoplefone Hosted – monatliche Fixpreise, keine versteckten Kosten
                            </p>
                        </AnimatedSection>

                        <div className="space-y-6">
                            {/* vPBX Basic + Plus */}
                            <div className="grid md:grid-cols-2 gap-6">
                                {/* vPBX Basic */}
                                <div className="p-5 rounded-2xl bg-card border border-border">
                                    <div className="flex items-center gap-3 mb-1">
                                        <Phone className="w-5 h-5 text-primary" />
                                        <h3 className="font-bold text-text-primary">{pricingModules.vpbxBasic.title}</h3>
                                    </div>
                                    <p className="text-xs text-text-secondary mb-4">{pricingModules.vpbxBasic.subtitle}</p>
                                    <div className="space-y-2 mb-4">
                                        {pricingModules.vpbxBasic.tiers.map((tier, index) => (
                                            <div key={index} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
                                                <span className="text-xs text-text-secondary">{tier.range}</span>
                                                <span className="font-bold text-primary text-sm">{tier.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="pt-3 border-t border-border">
                                        <p className="text-xs font-medium text-text-primary mb-2">Funktionen</p>
                                        <ul className="space-y-1">
                                            {pricingModules.vpbxBasic.features.map((feature, i) => (
                                                <li key={i} className="text-xs text-text-secondary flex items-start gap-1.5">
                                                    <span className="text-primary mt-0.5">·</span>
                                                    <span>{feature}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                {/* vPBX Plus */}
                                <div className="p-5 rounded-2xl bg-primary/5 border border-primary">
                                    <div className="flex items-center gap-3 mb-1">
                                        <Users className="w-5 h-5 text-primary" />
                                        <h3 className="font-bold text-text-primary">{pricingModules.vpbxPlus.title}</h3>
                                    </div>
                                    <p className="text-xs text-text-secondary mb-4">{pricingModules.vpbxPlus.subtitle}</p>
                                    <div className="space-y-2 mb-4">
                                        {pricingModules.vpbxPlus.tiers.map((tier, index) => (
                                            <div key={index} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
                                                <span className="text-xs text-text-secondary">{tier.range}</span>
                                                <span className="font-bold text-primary text-sm">{tier.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="pt-3 border-t border-border">
                                        <p className="text-xs font-medium text-text-primary mb-2">Funktionen</p>
                                        <ul className="space-y-1">
                                            {pricingModules.vpbxPlus.features.map((feature, i) => (
                                                <li key={i} className="text-xs text-text-secondary flex items-start gap-1.5">
                                                    <span className="text-primary mt-0.5">·</span>
                                                    <span>{feature}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Tarife / Nummern / Internet */}
                            <div className="grid md:grid-cols-3 gap-6">
                                {/* Tarifmodelle */}
                                <div className="p-5 rounded-2xl bg-card border border-border">
                                    <div className="flex items-center gap-3 mb-4">
                                        <Phone className="w-5 h-5 text-primary" />
                                        <h3 className="font-bold text-text-primary">Tarifmodelle</h3>
                                    </div>
                                    <div className="space-y-2">
                                        {pricingModules.tariffs.map((tariff, index) => (
                                            <div key={index} className="py-1.5 border-b border-border last:border-0">
                                                <div className="flex justify-between">
                                                    <span className="font-medium text-text-primary text-xs">{tariff.name}</span>
                                                    <span className="font-bold text-primary text-sm">{tariff.price}</span>
                                                </div>
                                                <p className="text-xs text-text-secondary mt-0.5">{tariff.description}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Telefonnummern */}
                                <div className="p-5 rounded-2xl bg-card border border-border">
                                    <div className="flex items-center gap-3 mb-4">
                                        <Hash className="w-5 h-5 text-primary" />
                                        <h3 className="font-bold text-text-primary">Telefonnummern</h3>
                                    </div>
                                    <div className="space-y-2">
                                        {pricingModules.phoneNumbers.map((num, index) => (
                                            <div key={index} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
                                                <span className="text-xs text-text-secondary">{num.range}</span>
                                                <span className="font-bold text-primary text-sm">{num.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-xs text-text-secondary mt-3">pro Monat</p>
                                </div>

                                {/* Internet & TV */}
                                <div className="p-5 rounded-2xl bg-card border border-border">
                                    <div className="flex items-center gap-3 mb-4">
                                        <Tv className="w-5 h-5 text-primary" />
                                        <h3 className="font-bold text-text-primary">Internet & TV</h3>
                                    </div>
                                    <div className="space-y-2">
                                        {pricingModules.internetTV.map((item, index) => (
                                            <div key={index} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
                                                <span className="text-xs text-text-primary">{item.name}</span>
                                                <span className="font-bold text-primary text-sm">{item.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="mt-3 p-2 rounded-lg bg-primary/10">
                                        <p className="text-xs font-medium text-primary">
                                            Kombi: 1 Gbit/s + feste IP = CHF 55.–/Mo
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="text-center mt-8">
                            <a
                                href="https://cloud-telefonanlagen.ch#rechner"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-primary font-medium hover:underline"
                            >
                                Kosten für Ihre Konfiguration berechnen
                                <ExternalLink className="w-4 h-4" />
                            </a>
                        </div>
                    </div>
                </section>
            )}

            {/* FAQs Section */}
            {faqs.length > 0 && (
                <section className="py-16 lg:py-24 bg-surface border-t border-border">
                    <div className="container mx-auto px-4">
                        <AnimatedSection animation="slideUp" className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
                                Häufige Fragen
                            </h2>
                        </AnimatedSection>
                        <div>
                            <FAQList items={faqs} twoColumns />
                        </div>
                    </div>
                </section>
            )}

            {/* Sticky CTA Section */}
            <section className="py-16 lg:py-20 bg-primary relative overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <pattern id="cta-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                                <circle cx="30" cy="30" r="2" fill="white" />
                            </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#cta-grid)" />
                    </svg>
                </div>

                <div className="container mx-auto px-4 relative z-10">
                    <AnimatedSection animation="slideUp" className="max-w-2xl mx-auto text-center text-white">
                        <h2 className="text-3xl md:text-4xl font-bold mb-6">
                            {ctaHeadline}
                        </h2>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Button
                                variant="secondary"
                                size="lg"
                                className="bg-white text-primary hover:bg-white/90"
                                asChild
                            >
                                <Link href={ctaButtonHref}>
                                    {ctaButtonLabel}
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
                                    Jetzt anrufen
                                </a>
                            </Button>
                        </div>
                    </AnimatedSection>
                </div>
            </section>
        </>
    );
}
