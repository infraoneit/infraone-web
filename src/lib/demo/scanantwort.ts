/**
 * Antwort und Datensatz des Schnell-Scans (POST /api/demo/scan {url, turnstile}).
 *
 * Ein einziger Abruf (`scanneWebsite`) liefert alles: Regel-Profil, Logos, Farbsignale, Funde. Die Antwort
 * ist die bisherige «Vollscan»-Antwort; das KI-Profil baut danach POST /api/demo/profil (parallel zur Anzeige).
 */
import { gueltigeLogos, logoFuerKarte, logoUrlFuerProfil } from './logo';
import { formatiereNummer } from './nummer';
import { regelProfil } from './profil';
import type { ScanErgebnis } from './scanner';
import type { ScanMitVersuchen } from './scans';

/** Felder des neuen Scan-Datensatzes aus dem Ergebnis von `scanneWebsite` (Stufe «voll», Regel-Profil). */
export function datensatzAusScan(id: string, s: ScanErgebnis) {
    const x = s.extrakt;
    const bestes = gueltigeLogos(x.logo_kandidaten)[0] ?? null;
    const regel = regelProfil(x);
    // AUFTRAG-096: relativer Proxy-Pfad (kein Host in den Antworten)
    regel.profil.logo_url = logoUrlFuerProfil(bestes?.k ?? null, bestes?.index ?? 0, id);
    return {
        id,
        stufe: 'voll' as const,
        extrakt: x,
        profil: regel.profil,
        profil_quelle: 'regeln' as const,
        assistent_weiblich: regel.weiblich,
        schritte: s.schritte,
        dauer_ms: s.dauer_ms,
    };
}

/** Antwort eines Scans, aus dem gespeicherten Datensatz. */
export function vollAntwort(scan: ScanMitVersuchen) {
    const x = scan.extrakt;
    const logos = gueltigeLogos(x.logo_kandidaten);
    return {
        scan_id: scan.id,
        schritte: scan.schritte.map(({ schluessel, ok }) => ({ schluessel, ok })),
        profil: scan.profil,
        profil_quelle: scan.profil_quelle,
        assistent_weiblich: scan.assistent_weiblich,
        // AUFTRAG-096: geordnete Kandidaten (höchstens 4); die Karte prüft sie der Reihe nach im Browser (Sichtbarkeit)
        logos: logos.slice(0, 4).map(({ k, index }) => logoFuerKarte(k, index, scan.id)),
        // gewichtete Farbsignale: die Karte ergänzt die im Browser gemessene Logo-Farbe und wählt mit denselben Regeln
        farb_signale: x.farb_signale,
        funde: {
            seiten: x.seiten.filter((s) => !s.fehler).length,
            firma: scan.profil.firma,
            telefon: scan.profil.telefon ? formatiereNummer(scan.profil.telefon) : null,
            oeffnungszeiten: scan.profil.oeffnungszeiten_text,
            farbe: x.farben?.primaer ?? null,
            farbe_quelle: x.farbe_quelle,
            plattform: x.plattform,
            // AUFTRAG-102: erkannte Ansprechpersonen (Name/Rolle stehen im Profil)
            personen: scan.profil.personen?.length ?? 0,
        },
        dauer_ms: scan.dauer_ms,
    };
}
