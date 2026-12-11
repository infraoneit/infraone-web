/**
 * Strukturierte Daten (schema.org) aus src/lib/angebot.ts: Angebotskatalog mit den vier Geschäftsfeldern und
 * den eigenen Produkten.
 *
 * [11.12.2026] S2027 (Sitzung A): neu, für Startseite, /leistungen, /produkte und /ai-information. Ersetzt auf der
 * Startseite generateHomepageOfferCatalogSchema() aus schema.ts (dort unverändert gelassen, weil schema.ts auch
 * den KI-Teil von Sitzung C enthält). Keine Preise im Schema ausser den publizierten Ab-Preisen der Produkte.
 */
import { BASE_URL } from '@/lib/constants';
import { GESCHAEFTSFELDER, PRODUKTE } from '@/lib/angebot';
import { FIRMA } from '@/lib/firma';

const abs = (href: string) => (href.startsWith('http') ? href : `${BASE_URL}${href}`);
const anbieter = { '@type': 'Organization', '@id': `${BASE_URL}/#organization`, name: FIRMA.name };

export function angebotsKatalogSchema() {
    return {
        '@context': 'https://schema.org',
        '@type': 'OfferCatalog',
        '@id': `${BASE_URL}/leistungen#katalog`,
        name: `${FIRMA.marke}: Leistungen und eigene Produkte`,
        itemListElement: [
            ...GESCHAEFTSFELDER.map((feld) => ({
                '@type': 'OfferCatalog',
                name: feld.titel,
                description: feld.einleitung,
                url: abs(`/leistungen#${feld.id}`),
                itemListElement: feld.leistungen
                    .filter((l) => !l.produkt)
                    .map((l) => ({
                        '@type': 'Offer',
                        itemOffered: { '@type': 'Service', name: l.titel, description: l.kurz, url: abs(l.href), provider: anbieter, areaServed: 'CH' },
                    })),
            })),
            {
                '@type': 'OfferCatalog',
                name: 'Eigene Produkte',
                url: abs('/produkte'),
                itemListElement: PRODUKTE.map((p) => ({
                    '@type': 'Offer',
                    itemOffered: {
                        '@type': 'Product',
                        name: p.name,
                        category: p.gattung,
                        description: p.kurz,
                        url: abs(p.href),
                        brand: { '@type': 'Brand', name: FIRMA.marke },
                    },
                })),
            },
        ],
    };
}
