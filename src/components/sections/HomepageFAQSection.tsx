'use client';

import { AnimatedSection } from '@/components/ui/AnimatedSection';
import { FAQList } from '@/components/ui/FAQList';
// [11.12.2026] S2027: eine Quelle für Anzeige und FAQ-Schema (vorher doppelt gepflegt, mit unbelegten Zusagen)
import { STARTSEITE_FAQ } from '@/lib/startseite';
// [11.12.2026] S2027-D: Sprungziel #fragen für die Abschnittsleiste (Handy), Darstellung unverändert
import mobil from '@/components/mobil/mobil.module.css';

const homepageFaqs = STARTSEITE_FAQ;

export function HomepageFAQSection() {
    return (
        <section id="fragen" aria-labelledby="fragen-titel" className={`py-16 lg:py-24 bg-background ${mobil.sprungziel}`}>
            <div className="container mx-auto px-4">
                <AnimatedSection animation="slideUp" className="text-center mb-12">
                    <h2 id="fragen-titel" className="text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary mb-4">
                        Häufige Fragen
                    </h2>
                    <p className="text-xl text-text-secondary max-w-2xl mx-auto">
                        Antworten auf die wichtigsten Fragen zu unseren Leistungen und Produkten
                    </p>
                </AnimatedSection>

                <div>
                    <FAQList items={homepageFaqs} twoColumns />
                </div>
            </div>
        </section>
    );
}
