'use client';

/**
 * Hero der Startseite.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitte 3 und 6): neue Positionierung als erste Zeile der H1,
 * die rankenden Begriffe (IT-Support, Telefonie, Webdesign, KMU, Winterthur) bleiben in der zweiten Zeile der H1
 * und in der Überzeile. Das Serverraum-Bild bleibt (Wunsch des Inhabers).
 * [11.12.2026] Inhaber hat diese Fassung gewählt; die Vergleichsfassung ?hero=b (Kacheln statt Bild) ist entfernt.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Phone, Star, MapPin, Tag, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { testimonials } from '@/data/testimonials';
import { PRODUKTE } from '@/lib/angebot';
import { FIRMA, POSITIONIERUNG, STANDORTE } from '@/lib/firma';
import { WischZeile } from '@/components/mobil/WischZeile';

/**
 * Schnellzugriff für Besucher, die ein bestimmtes Thema suchen (klassische IT-Kunden zuerst), dahinter die ersten
 * zwei sichtbaren eigenen Produkte: OneCall AI und InfraOne Central, solange Central ausgeblendet ist
 * (src/lib/central-sichtbarkeit.ts) OneCall AI und Digital Signage.
 */
const SCHNELLZUGRIFF = [
    { label: 'IT-Support', href: '/it-support' },
    { label: 'Cloud-Telefonie', href: '/cloud-telefonie' },
    { label: 'Webdesign', href: '/webdesign' },
    ...PRODUKTE.slice(0, 2).map((p) => ({ label: p.name, href: p.href })),
];

function Serverbild({ aktuell, setAktuell }: { aktuell: number; setAktuell: (i: number) => void }) {
    return (
        <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/50 to-primary/20 rounded-2xl blur-lg opacity-50" />
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border-2 border-primary/20 shadow-2xl">
                <Image
                    src="/images/hero_it_network_1768423176860.webp"
                    alt="IT-Infrastruktur und Serverraum"
                    fill
                    className="object-cover"
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    quality={80}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
            </div>

            {/* Rotierende Google-Bewertung */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="absolute -top-4 -right-4 bg-card border border-border rounded-xl p-4 shadow-xl w-[220px]"
            >
                <div className="flex gap-0.5 mb-2" role="img" aria-label="5 von 5 Sternen">
                    {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-primary text-primary" aria-hidden="true" />
                    ))}
                </div>
                <div className="h-[80px] relative overflow-hidden">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={aktuell}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.3 }}
                        >
                            <p className="text-xs text-text-secondary italic leading-relaxed line-clamp-3">&ldquo;{testimonials[aktuell].quote}&rdquo;</p>
                            <p className="text-xs font-semibold text-primary mt-2">{testimonials[aktuell].name}, Google-Bewertung</p>
                        </motion.div>
                    </AnimatePresence>
                </div>
                <div className="flex gap-1.5 mt-2">
                    {testimonials.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setAktuell(index)}
                            className={`w-1.5 h-1.5 rounded-full transition-all duration-150 ${index === aktuell ? 'bg-primary w-4' : 'bg-border hover:bg-primary/50'}`}
                            aria-label={`Bewertung ${index + 1}`}
                        />
                    ))}
                </div>
            </motion.div>
        </div>
    );
}

export function HeroSection() {
    const [aktuell, setAktuell] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setAktuell((prev) => (prev + 1) % testimonials.length);
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    return (
        // [31.10.2026] AUFTRAG-114: mobil normaler Fluss mit py-12, ab lg 90vh und zentriert (siehe Verlauf)
        <section className="relative min-h-0 py-12 lg:min-h-[90vh] lg:py-12 flex items-center overflow-hidden bg-gradient-to-br from-background via-background to-surface">
            {/* Background Image */}
            <div className="absolute inset-0 opacity-10">
                <Image src="/images/hero_homepage_1768423161913.webp" alt="" fill className="object-cover" priority sizes="100vw" quality={75} aria-hidden="true" />
            </div>

            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-30 pointer-events-none z-[1]">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(61,150,70,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(61,150,70,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(61,150,70,0.15)_0%,transparent_50%)]" />
            </div>

            <div className="container mx-auto px-4 relative z-10">
                <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                    {/* Text: bewusst ohne Einblend-Animation (H1 ist das LCP-Element) */}
                    <div className="relative">
                        <p className="text-sm font-medium text-primary mb-4 uppercase tracking-wider">IT-Dienstleister Winterthur</p>

                        <h1 className="font-bold text-text-primary mb-6 leading-tight">
                            <span className="block text-4xl md:text-5xl xl:text-6xl gradient-text pb-1 text-balance">Ihr Technologiepartner für IT, Software und KI</span>
                            {/* Trenner für Vorleser und Suchmaschinen (sonst «…KIIT-Support»), optisch durch den Zeilenumbruch ersetzt */}
                            <span className="sr-only">: </span>
                            <span className="block mt-3 text-xl md:text-2xl xl:text-3xl font-semibold text-text-primary">
                                IT-Support, Telefonie und Webdesign für KMU in Winterthur und der Ostschweiz
                            </span>
                        </h1>

                        <p className="text-lg md:text-xl text-text-secondary mb-8 max-w-xl leading-relaxed">{POSITIONIERUNG.unterzeile}</p>

                        <div className="flex flex-col sm:flex-row gap-4 mb-8">
                            <Button variant="primary" size="lg" className="text-base" asChild>
                                <Link href="/kontakt" data-messpunkt="erstgespraech" data-messpunkt-ziel="hero">
                                    Kostenloses Erstgespräch
                                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                                </Link>
                            </Button>
                            <Button variant="outline" size="lg" className="text-base" asChild>
                                <a href={FIRMA.telefonLink}>
                                    <Phone className="w-5 h-5" aria-hidden="true" />
                                    {FIRMA.telefon}
                                </a>
                            </Button>
                        </div>

                        {/* Schnellzugriff: jeder findet seinen Begriff sofort.
                            [11.12.2026] S2027-D: auf dem Handy eine wischbare Zeile statt drei Zeilen Chips (WischZeile) */}
                        <nav aria-label="Schnellzugriff" className="mb-8">
                            <WischZeile className="flex flex-wrap gap-2">
                                {SCHNELLZUGRIFF.map((s) => (
                                    <li key={s.href}>
                                        <Link
                                            href={s.href}
                                            className="inline-flex min-h-10 items-center rounded-full border border-border bg-card/70 px-4 text-sm font-medium text-text-primary hover:border-primary/60 hover:text-primary transition-colors"
                                        >
                                            {s.label}
                                        </Link>
                                    </li>
                                ))}
                            </WischZeile>
                        </nav>

                        {/* Vertrauen: nur Belegtes */}
                        <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-text-secondary">
                            <li className="flex items-center gap-2">
                                <Users className="w-5 h-5 text-primary" aria-hidden="true" />
                                <span>{FIRMA.kunden.charAt(0).toUpperCase() + FIRMA.kunden.slice(1)} betreut</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <MapPin className="w-5 h-5 text-primary" aria-hidden="true" />
                                <span>{STANDORTE.length} Standorte in der Region</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <Tag className="w-5 h-5 text-primary" aria-hidden="true" />
                                <span>Offene Preise</span>
                            </li>
                        </ul>
                    </div>

                    {/* Rechte Seite: Serverraum-Bild */}
                    <div className="relative hidden lg:block">
                        <Serverbild aktuell={aktuell} setAktuell={setAktuell} />
                    </div>
                </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        </section>
    );
}
