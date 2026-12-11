import { ImageResponse } from 'next/og';
import { notFound } from 'next/navigation';
import { CENTRAL_SEITE_ERREICHBAR } from '@/lib/central-sichtbarkeit';

/**
 * OG-Bild der Produktseite InfraOne Central (S2027-B, 10.12.2026), 1200×630, beim Build statisch erzeugt.
 * Schematisch, ohne Produktansicht und ohne Zahlen.
 * [11.12.2026] Solange CENTRAL_SEITE_ERREICHBAR false ist, antwortet auch diese Adresse mit 404.
 */
// ausgeblendet: Next setzt og:image:alt auch in die 404-Antwort, deshalb dort ohne Produktnamen
export const alt = CENTRAL_SEITE_ERREICHBAR ? 'InfraOne Central: Ihr Unternehmen auf einer Plattform' : 'InfraOne';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const MODULE = ['Kunden', 'Offerten', 'Verträge', 'Rechnungen', 'Buchhaltung'];

export default function Bild() {
    if (!CENTRAL_SEITE_ERREICHBAR) notFound();
    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '64px 72px',
                    background: 'linear-gradient(160deg, #0A120A 0%, #121E12 60%, #16301a 100%)',
                    color: '#F0F5F0',
                    fontFamily: 'sans-serif',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 26, color: '#A8C4A8' }}>
                    <div style={{ width: 14, height: 14, borderRadius: 999, background: '#4CAF50' }} />
                    Eigenes Produkt von InfraOne
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2, lineHeight: 1.02 }}>InfraOne Central</div>
                    <div style={{ marginTop: 18, fontSize: 40, color: '#D7E6D7', lineHeight: 1.2 }}>Ihr Unternehmen auf einer Plattform</div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                    {MODULE.map((m) => (
                        <div
                            key={m}
                            style={{
                                display: 'flex',
                                padding: '12px 22px',
                                borderRadius: 16,
                                border: '2px solid #2A3D2A',
                                background: 'rgba(76,175,80,0.10)',
                                fontSize: 26,
                                color: '#F0F5F0',
                            }}
                        >
                            {m}
                        </div>
                    ))}
                </div>
            </div>
        ),
        size,
    );
}
