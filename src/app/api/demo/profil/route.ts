/**
 * POST /api/demo/profil  Body {scan_id} → {scan_id, schritte, profil, profil_quelle, …}
 *
 * Stufe 2 von 2 (AUFTRAG-092): baut aus dem gespeicherten Extrakt das
 * KI-Profil (Zeitlimit höchstens 3,2 s). Fällt die KI aus oder ist sie zu langsam, bleibt das
 * deterministische regelbasierte Profil — die Demo scheitert nie an der KI.
 * Höchstens zwei KI-Versuche je Scan; ein KI-Profil wird zwischengespeichert.
 * Reichte das Scan-Budget nicht für die Team-Seiten, lädt dieser Schritt sie höchstens 600 ms
 * nach (optional; zu langsam → übersprungen). Es werden keine Nutzerdaten oder Fehlerdetails geloggt.
 *
 * OneCall-Demo: nur für den Browser, der den Scan gestartet hat (Scan-Bindung, Cookie `onecall_scan_bind`;
 * sonst 403 {fehler, code: «scan_bindung»}). Darf parallel zur Anzeige des Scan-Ergebnisses laufen.
 *
 * AUFTRAG-112: nur für Vollscans — gesperrter Host (Sperrliste) → 404, Vorprüfungs-Scan (Firma noch
 * nicht bestätigt) → 409 {code: «scan_unvollstaendig», fehler}.
 */
import { antwort, fehler, leseJson, MELDUNG, scanUnvollstaendig } from '@/lib/demo/api';
import { baueProfil } from '@/lib/demo/profil';
import { leseScan, scanStufe, speichereScan } from '@/lib/demo/scans';
import { scanFreigegeben } from '@/lib/demo/sperrliste';
import { formatiereNummer } from '@/lib/demo/nummer';
import { ergaenzeTeam } from '@/lib/demo/scanner';
import { bindungAbgewiesen, pruefeBindung } from '@/lib/demo/scanbindung';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 26;

/** Längste KI-Frist im Profil-Schritt */
const KI_ZEIT_MAX_MS = 3_200;
/** Längste Zeit für das optionale Nachladen der Team-Seiten */
const TEAM_ZEIT_MAX_MS = 600;

export async function POST(req: Request) {
    const body = await leseJson(req, 1_000);
    const scanId = typeof body?.scan_id === 'string' ? body.scan_id : '';
    const scan = await leseScan(scanId);
    // AUFTRAG-112: gesperrter Host → wie abgelaufen; Vorprüfung → erst nach der Bestätigung und dem Vollscan
    if (!scan || !scanFreigegeben(scan)) return fehler(MELDUNG.scanAbgelaufen, 404);
    if (scanStufe(scan) === 'vorpruefung') return scanUnvollstaendig();
    // KI-Kosten nur für den Browser, der den Scan gestartet hat (Cookie `onecall_scan_bind`)
    try {
        if (!(await pruefeBindung(req, scan.id))) return bindungAbgewiesen();
    } catch (e) {
        console.error('[demo/profil] Scan-Bindung nicht lesbar:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }

    const t0 = Date.now();
    // Optionale Team-Seiten, für die das Scan-Budget nicht reichte: höchstens 600 ms nachladen, sonst überspringen.
    // Ein Fehler hier darf das Profil nie verhindern (keine Details loggen).
    let teamErgaenzt = false;
    if (scan.extrakt.team_offen?.length) {
        try {
            const t = await ergaenzeTeam(scan.extrakt, TEAM_ZEIT_MAX_MS);
            teamErgaenzt = t.geladen > 0;
            if (scan.profil_quelle === 'ki') await speichereScan(scan);
        } catch {
            console.warn('[demo/profil] Team-Ergänzung übersprungen');
        }
    }
    if (scan.profil_quelle !== 'ki' && scan.ki_versuche < 2) {
        scan.ki_versuche += 1;
        // Kurze KI-Frist (höchstens 3,2 s); danach bleibt es beim deterministischen Regel-Profil
        const ergebnis = await baueProfil(scan.extrakt, KI_ZEIT_MAX_MS);
        if (ergebnis.fehler) console.warn('[demo/profil] Rückfall auf Regeln');
        if (ergebnis.quelle === 'ki' || teamErgaenzt) {
            // logo_url bestimmt der Scan (geprüftes Logo, ggf. Proxy-Link für Inline-SVG)
            scan.profil = { ...ergebnis.profil, logo_url: scan.profil.logo_url };
            scan.profil_quelle = ergebnis.quelle;
            scan.assistent_weiblich = ergebnis.weiblich;
            if (ergebnis.quelle === 'ki') scan.profil_ms = ergebnis.ms;
        }
        await speichereScan(scan);
    }
    return antwort({
        scan_id: scan.id,
        schritte: [{ schluessel: 'wissen', ok: scan.profil.wissen.length > 0 }],
        profil: scan.profil,
        profil_quelle: scan.profil_quelle,
        assistent_weiblich: scan.assistent_weiblich,
        funde: {
            telefon: scan.profil.telefon ? formatiereNummer(scan.profil.telefon) : null,
            oeffnungszeiten: scan.profil.oeffnungszeiten_text,
            wissen: scan.profil.wissen.length,
            personen: scan.profil.personen?.length ?? 0,
        },
        dauer_ms: Date.now() - t0,
    });
}
