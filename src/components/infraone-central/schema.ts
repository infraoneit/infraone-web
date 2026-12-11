/**
 * InfraOne Central: strukturierte Daten der Produktseite (S2027-B, 10.12.2026).
 *
 * Eigene Datei, damit src/lib/seo/schema.ts (gemeinsam genutzt) unberührt bleibt.
 * SoftwareApplication bewusst OHNE offers und OHNE aggregateRating: Es gibt keinen bestätigten
 * Preis und keine Bewertungen. Die Organisation wird über @id mit dem seitenweiten Schema verknüpft.
 */
import { BASE_URL } from '@/lib/constants';
import { CENTRAL_NAME, CENTRAL_PFAD, FAQ, FUNKTIONEN, META } from './inhalte';

const URL = `${BASE_URL}${CENTRAL_PFAD}`;
/** Verweis auf die seitenweite Organisation (gleiche @id wie in src/lib/seo/schema.ts) */
const ORG = { '@id': `${BASE_URL}/#organization` };

export function centralSoftwareSchema() {
    return {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': `${URL}#software`,
        name: CENTRAL_NAME,
        alternateName: 'InfraOne Central Business OS',
        description: META.beschreibung,
        url: URL,
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Business OS / ERP',
        inLanguage: 'de-CH',
        featureList: FUNKTIONEN.flatMap((g) => g.funktionen.map((f) => f.titel)),
        audience: { '@type': 'BusinessAudience', name: 'Kleine und mittlere Unternehmen' },
        publisher: ORG,
        provider: ORG,
    };
}

export function centralWebPageSchema() {
    return {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': `${URL}#webpage`,
        url: URL,
        name: META.titel,
        description: META.beschreibung,
        inLanguage: 'de-CH',
        isPartOf: { '@type': 'WebSite', '@id': `${BASE_URL}/#website`, url: BASE_URL },
        about: { '@id': `${URL}#software` },
        publisher: ORG,
    };
}

export const CENTRAL_KRUMEN = [
    { name: 'Startseite', url: BASE_URL },
    { name: 'Produkte', url: `${BASE_URL}/produkte` },
    { name: CENTRAL_NAME, url: URL },
];

export function centralBreadcrumbSchema() {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: CENTRAL_KRUMEN.map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: k.name, item: k.url })),
    };
}

export function centralFaqSchema() {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ.map((f) => ({
            '@type': 'Question',
            name: f.frage,
            acceptedAnswer: { '@type': 'Answer', text: f.antwort },
        })),
    };
}
