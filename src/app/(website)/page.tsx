/**
 * Startseite.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 6): neue Reihenfolge
 * Positionierung (Hero) → vier Geschäftsfelder → eigene Produkte → Anwendungsfälle → Referenzen →
 * Gründe (+ Partner-Logos) → Häufige Fragen → Kontakt.
 * Entfallen: zehn gleichwertige Leistungskarten (ServicesSection, ersetzt durch die Geschäftsfelder),
 * «Warum InfraOne» mit drei allgemeinen Aussagen (AdvantagesSection, ersetzt durch belegbare Gründe),
 * Promo-Banner (doppelte Handlungsaufforderung zum Kontaktbereich) und Blog-Vorschau (Blog bleibt über
 * Navigation und Footer erreichbar). Titel und Beschreibung (layout.tsx) bleiben unverändert.
 * Strukturierte Daten: wie bisher 16 Blöcke; Angebotskatalog jetzt aus src/lib/angebot.ts, FAQ aus
 * src/lib/startseite.ts (eine Quelle mit der Anzeige).
 * [11.12.2026] S2027-D Handy-Ansicht: Abschnittsleiste (Untermenü der Seite) direkt nach dem Hero, nur unter 768 px.
 * Sprungziele: #geschaeftsfelder, #produkte, #referenzen, #fragen, #kontakt. Reihenfolge und Überschriften unverändert.
 */
import dynamic from 'next/dynamic';
import { HeroSection } from '@/components/sections/HeroSection';
import { GeschaeftsfelderSection } from '@/components/sections/home/GeschaeftsfelderSection';
import { ProdukteSection } from '@/components/sections/home/ProdukteSection';
import { AnwendungsfaelleSection } from '@/components/sections/home/AnwendungsfaelleSection';
import { ReferenzenTeaser } from '@/components/sections/home/ReferenzenTeaser';
import { GruendeSection } from '@/components/sections/home/GruendeSection';
import { RatgeberSection } from '@/components/sections/home/RatgeberSection';
import { Abschnittsleiste, type AbschnittsEintrag } from '@/components/mobil/Abschnittsleiste';
import {
  generateWebSiteSchema,
  generateMainBusinessSchema,
  generateOrganizationSchemaExtended,
  generateContactPageLocalBusinessSchema,
  generateHomepageAggregateRatingSchema,
  generateExternalReviewsSchema,
  generateFAQSchema,
  generateBreadcrumbListSchema,
  generateWebPageSchema,
} from '@/lib/seo/schema';
import { angebotsKatalogSchema } from '@/lib/seo/angebot-schema';
import { testimonials } from '@/data/testimonials';
import { BASE_URL } from '@/lib/constants';
import { POSITIONIERUNG, STANDORTE } from '@/lib/firma';
import { STARTSEITE_FAQ } from '@/lib/startseite';

// Lazy Loading fuer Below-the-fold Sections mit Client-Code (reduziert initiales Bundle)
const PartnerSlider = dynamic(
  () => import('@/components/sections/PartnerSlider').then(mod => ({ default: mod.PartnerSlider })),
  { ssr: true }
);

const ContactSection = dynamic(
  () => import('@/components/sections/ContactSection').then(mod => ({ default: mod.ContactSection })),
  { ssr: true }
);

const HomepageFAQSection = dynamic(
  () => import('@/components/sections/HomepageFAQSection').then(mod => ({ default: mod.HomepageFAQSection })),
  { ssr: true }
);

// Handy: Untermenü der Seite (höchstens sechs Einträge, ein bis zwei Wörter)
const ABSCHNITTE: AbschnittsEintrag[] = [
  { id: 'geschaeftsfelder', label: 'Leistungen' },
  { id: 'produkte', label: 'Produkte' },
  { id: 'referenzen', label: 'Referenzen' },
  { id: 'fragen', label: 'Fragen' },
  { id: 'kontakt', label: 'Kontakt' },
];

// 4 physische Standorte (src/lib/firma.ts)
const locations = STANDORTE.map((s) => ({ city: s.ort, street: s.strasse, zip: s.plz, isMain: s.hauptsitz, mapUrl: s.karte }));

function JsonLd({ daten }: { daten: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(daten) }} />;
}

export default function HomePage() {
  // 1. WebSite, 2. Organization (erweitert), 3. Hauptsitz (ProfessionalService)
  const websiteSchema = generateWebSiteSchema();
  const organizationSchema = generateOrganizationSchemaExtended();
  const mainBusinessSchema = generateMainBusinessSchema();

  // 4-7. LocalBusiness für alle 4 Standorte
  const localBusinessSchemas = locations.map((location) =>
    generateContactPageLocalBusinessSchema(location, location.city.toLowerCase())
  );

  // 8. Angebotskatalog: vier Geschäftsfelder und eigene Produkte (aus src/lib/angebot.ts)
  const offerCatalogSchema = angebotsKatalogSchema();

  // 9-12. Externe Google-Bewertungen, 13. AggregateRating
  const externalReviews = generateExternalReviewsSchema(testimonials);
  const aggregateRatingSchema = generateHomepageAggregateRatingSchema(testimonials);

  // 14. FAQ (dieselben Fragen wie angezeigt)
  const faqSchema = generateFAQSchema(STARTSEITE_FAQ);

  // 15. Breadcrumb, 16. WebPage
  const breadcrumbSchema = generateBreadcrumbListSchema([{ name: 'Home', url: BASE_URL }]);
  const webPageSchema = generateWebPageSchema(
    BASE_URL,
    'InfraOne IT Solutions: Technologiepartner für IT, Software und KI',
    `${POSITIONIERUNG.satz} IT-Support, Cloud-Telefonie, Webdesign, Software und KI für KMU in Winterthur und der Ostschweiz.`
  );

  return (
    <>
      <JsonLd daten={websiteSchema} />
      <JsonLd daten={organizationSchema} />
      <JsonLd daten={mainBusinessSchema} />
      {localBusinessSchemas.map((schema, index) => (
        <JsonLd key={`localbusiness-${index}`} daten={schema} />
      ))}
      <JsonLd daten={offerCatalogSchema} />
      {externalReviews.map((review, index) => (
        <JsonLd key={`review-${index}`} daten={{ '@context': 'https://schema.org', ...review }} />
      ))}
      <JsonLd daten={aggregateRatingSchema} />
      <JsonLd daten={faqSchema} />
      <JsonLd daten={breadcrumbSchema} />
      <JsonLd daten={webPageSchema} />

      {/* 1. Positionierung (above the fold, sofort geladen) */}
      <HeroSection />
      {/* Handy: Untermenü der Seite, klebt danach unter der Kopfzeile */}
      <Abschnittsleiste eintraege={ABSCHNITTE} />
      {/* 2. Vier Geschäftsfelder */}
      <GeschaeftsfelderSection />
      {/* 3. Eigene Produkte */}
      <ProdukteSection />
      {/* 4. Anwendungsfälle */}
      <AnwendungsfaelleSection />
      {/* 5. Referenzen und Kundenstimmen */}
      <ReferenzenTeaser />
      {/* 6. Gründe für eine Zusammenarbeit, Technologiepartner */}
      <GruendeSection />
      <PartnerSlider />
      {/* 7. Häufige Fragen, Kontakt */}
      <HomepageFAQSection />
      {/* Drei neueste Blogbeiträge als Textlinks (interne Verlinkung wie bisher) */}
      <RatgeberSection />
      <ContactSection id="kontakt" />
    </>
  );
}
