import { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';
import Image from 'next/image';
import { MapPin, Phone, Mail, Clock, Facebook, Instagram, Linkedin } from 'lucide-react';
import { AnimatedSection, StaggerContainer, StaggerItem } from '@/components/ui/AnimatedSection';
import { ContactSection } from '@/components/sections/ContactSection';
import {
    generateContactPageSchema,
    generateContactPageLocalBusinessSchema,
    generateBreadcrumbListSchema,
    generateWebPageSchema,
} from '@/lib/seo/schema';
import { BASE_URL } from '@/lib/constants';

export const metadata: Metadata = {
    title: 'Kontakt | IT-Support Winterthur anfragen',
    description: 'Kontaktieren Sie InfraOne IT Solutions an 4 Standorten: Winterthur, Schaffhausen, Tägerwilen und Kleinandelfingen. Telefon 052 222 18 18.',
    keywords: ['Kontakt InfraOne', 'IT Support Winterthur', 'IT Beratung'],
    alternates: {
        canonical: 'https://infraone.ch/kontakt',
    },
    ...seitenOg({ pfad: '/kontakt', titel: vorlagenTitel('Kontakt | IT-Support Winterthur anfragen'), beschreibung: 'Kontaktieren Sie InfraOne IT Solutions an 4 Standorten: Winterthur, Schaffhausen, Tägerwilen und Kleinandelfingen. Telefon 052 222 18 18.' }),
};

// [11.12.2026] S2027-D Handy-Ansicht (Los 5): unter 768 px Standorte und Kontaktangaben als schlichte Zeilen mit
// Trennlinie statt Karten, knappere Abstände. Alle Angaben und Links bleiben sichtbar, ab 768 px unverändert.
const locations = [
    {
        city: 'Winterthur',
        isMain: true,
        street: 'Rudolf-Diesel-Strasse 25',
        zip: '8404',
        mapUrl: 'https://maps.app.goo.gl/KZcGeudRfoJSirLA9',
        mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2700.1!2d8.7252!3d47.497!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x479a998d8a3ad9cb%3A0x8f3e4b4b4b4b4b4b!2sRudolf-Diesel-Strasse%2025%2C%208404%20Winterthur!5e0!3m2!1sde!2sch!4v1234567890',
    },
    {
        city: 'Schaffhausen',
        isMain: false,
        street: 'Solenbergstrasse 35',
        zip: '8207',
        mapUrl: 'https://maps.google.com/?q=Solenbergstrasse+35+8207+Schaffhausen',
        mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2695.1!2d8.6363!3d47.6969!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sSolenbergstrasse%2035%2C%208207%20Schaffhausen!5e0!3m2!1sde!2sch!4v1234567890',
    },
    {
        city: 'Tägerwilen',
        isMain: false,
        street: 'Bahnhofstrasse 17',
        zip: '8274',
        mapUrl: 'https://maps.google.com/?q=Bahnhofstrasse+17+8274+Tägerwilen',
        mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2697.1!2d9.1408!3d47.6582!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sBahnhofstrasse%2017%2C%208274%20Tägerwilen!5e0!3m2!1sde!2sch!4v1234567890',
    },
    {
        city: 'Kleinandelfingen',
        isMain: false,
        street: 'Einfangstrasse 8',
        zip: '8451',
        mapUrl: 'https://maps.google.com/?q=Einfangstrasse+8+8451+Kleinandelfingen',
        mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2697.1!2d8.6900!3d47.5961!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sEinfangstrasse%208%2C%208451%20Kleinandelfingen!5e0!3m2!1sde!2sch!4v1234567890',
    },
];

export default function KontaktPage() {
    // 1. ContactPage Schema
    const contactPageSchema = generateContactPageSchema();

    // 2-5. LocalBusiness Schemas für alle 4 Standorte
    const localBusinessSchemas = locations.map((location) =>
        generateContactPageLocalBusinessSchema(location, location.city.toLowerCase())
    );

    // 6. Breadcrumb Schema
    const breadcrumbSchema = generateBreadcrumbListSchema([
        { name: 'Home', url: BASE_URL },
        { name: 'Kontakt', url: `${BASE_URL}/kontakt` },
    ]);

    // 7. WebPage Schema
    const webPageSchema = generateWebPageSchema(
        `${BASE_URL}/kontakt`,
        'Kontakt - InfraOne IT Solutions',
        'Kontaktieren Sie InfraOne IT Solutions an 4 Standorten in der Ostschweiz.'
    );

    return (
        <>
            {/* 1. ContactPage Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageSchema) }}
            />

            {/* 2-5. LocalBusiness Schemas (4 Standorte) */}
            {localBusinessSchemas.map((schema, index) => (
                <script
                    key={`localbusiness-${index}`}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
                />
            ))}

            {/* 6. Breadcrumb Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            {/* 7. WebPage Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
            />

            {/* Hero Section */}
            <section className="relative py-12 lg:py-16 bg-gradient-to-br from-background via-background to-surface overflow-hidden max-md:py-10">
                <div className="absolute inset-0 opacity-10">
                    <Image src="/images/hero_homepage_1768423161913.webp" alt="InfraOne IT Solutions Kontakt und Standorte in der Ostschweiz" fill className="object-cover" priority aria-hidden="true" />
                </div>
                <div className="container mx-auto px-4 text-center relative z-10">
                    <AnimatedSection animation="slideUp">
                        <h1 className="text-4xl md:text-5xl font-bold text-text-primary mb-4">
                            <span className="gradient-text">Kontakt</span>
                        </h1>
                        <p className="text-lg text-text-secondary max-w-2xl mx-auto">
                            Besuchen Sie uns an einem unserer 4 Standorte oder kontaktieren Sie uns direkt.
                        </p>
                    </AnimatedSection>
                </div>
            </section>

            {/* Locations Grid */}
            <section className="py-12 lg:py-16 bg-surface">
                <div className="container mx-auto px-4">
                    <AnimatedSection animation="slideUp" className="text-center mb-10 max-md:mb-5">
                        <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">
                            Unsere Standorte
                        </h2>
                        <p className="text-text-secondary">4 x in der Ostschweiz für Sie vor Ort</p>
                    </AnimatedSection>

                    <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-md:gap-0 max-md:border-t max-md:border-border" staggerDelay={0.1}>
                        {locations.map((location) => (
                            <StaggerItem key={location.city}>
                                <a
                                    href={location.mapUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group block h-full p-6 rounded-2xl bg-card border border-border hover:border-primary hover:shadow-xl transition-all duration-150 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-3 max-md:hover:border-border max-md:hover:shadow-none"
                                >
                                    <div className="flex items-start gap-4 max-md:gap-3">
                                        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors max-md:h-9 max-md:w-9 max-md:rounded-lg">
                                            <MapPin className="w-6 h-6 max-md:h-5 max-md:w-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-text-primary flex items-center gap-2">
                                                {location.city}
                                                {location.isMain && (
                                                    <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full">
                                                        Hauptsitz
                                                    </span>
                                                )}
                                            </h3>
                                            <p className="text-sm text-text-secondary mt-1 max-md:mt-0.5">
                                                {location.street}<br />
                                                {location.zip} {location.city}
                                            </p>
                                        </div>
                                    </div>
                                </a>
                            </StaggerItem>
                        ))}
                    </StaggerContainer>

                    {/* Contact Info */}
                    <div className="mt-12 max-md:mt-6">
                        <div className="grid sm:grid-cols-3 gap-6 max-md:grid-cols-1 max-md:gap-0 max-md:border-t max-md:border-border">
                            <a
                                href="tel:+41522221818"
                                className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary transition-colors text-center max-md:min-h-12 max-md:flex-row max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-2.5 max-md:text-left max-md:hover:border-border"
                            >
                                <Phone className="w-6 h-6 text-primary" />
                                <span className="font-semibold text-text-primary">052 222 18 18</span>
                                <span className="text-xs text-text-secondary max-md:ml-auto max-md:text-sm">Telefon</span>
                            </a>
                            <a
                                href="mailto:info@infraone.ch"
                                className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary transition-colors text-center max-md:min-h-12 max-md:flex-row max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-2.5 max-md:text-left max-md:hover:border-border"
                            >
                                <Mail className="w-6 h-6 text-primary" />
                                <span className="font-semibold text-text-primary">info@infraone.ch</span>
                                <span className="text-xs text-text-secondary max-md:ml-auto max-md:text-sm">E-Mail</span>
                            </a>
                            <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border text-center max-md:min-h-12 max-md:flex-row max-md:gap-3 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent max-md:px-0 max-md:py-2.5 max-md:text-left">
                                <Clock className="w-6 h-6 text-primary" />
                                <span className="font-semibold text-text-primary">Mo-Fr 8:00-17:00</span>
                                <span className="text-xs text-text-secondary max-md:ml-auto max-md:text-sm">Öffnungszeiten</span>
                            </div>
                        </div>

                        {/* Social Media */}
                        <div className="mt-8 flex justify-center gap-4 max-md:mt-6">
                            <a
                                href="https://www.facebook.com/profile.php?id=61587228175938"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-12 h-12 rounded-xl bg-card border border-border hover:border-primary hover:bg-primary hover:text-white text-text-secondary transition-all duration-150 flex items-center justify-center"
                                aria-label="Facebook"
                            >
                                <Facebook className="w-6 h-6" />
                            </a>
                            <a
                                href="https://www.instagram.com/infraoneit/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-12 h-12 rounded-xl bg-card border border-border hover:border-primary hover:bg-primary hover:text-white text-text-secondary transition-all duration-150 flex items-center justify-center"
                                aria-label="Instagram"
                            >
                                <Instagram className="w-6 h-6" />
                            </a>
                            <a
                                href="https://www.linkedin.com/in/infraone-it-solutions"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-12 h-12 rounded-xl bg-card border border-border hover:border-primary hover:bg-primary hover:text-white text-text-secondary transition-all duration-150 flex items-center justify-center"
                                aria-label="LinkedIn"
                            >
                                <Linkedin className="w-6 h-6" />
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Contact Form Section */}
            <ContactSection />

            {/* Map Section - Clickable Static Image */}
            <section className="py-0">
                <a
                    href="https://www.google.com/maps/d/u/0/viewer?mid=1qrDQP5-5myC_ouXC45qpdf4Vl_Ge_c0&ll=47.53687988859944%2C8.747026250000007&z=10"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full relative h-[300px] sm:h-[400px] md:h-[450px] lg:h-[500px] xl:h-[600px] group overflow-hidden cursor-pointer"
                >
                    {/* Static Map Image */}
                    <Image
                        src="/images/infraone-standorte.jpg"
                        alt="InfraOne Standorte: Winterthur (Hauptsitz), Schaffhausen, Tägerwilen, Kleinandelfingen"
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        priority={false}
                        quality={90}
                    />

                    {/* Hover Overlay mit Hinweis */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm px-8 py-4 rounded-xl shadow-2xl flex items-center gap-3">
                            <MapPin className="w-6 h-6 text-primary" />
                            <span className="font-semibold text-text-primary text-lg">Karte in Google Maps öffnen</span>
                        </div>
                    </div>
                </a>
            </section>
        </>
    );
}
