/**
 * POST /api/demo/stimme
 * Body {scan_id, sprache, einwilligung: true, honigtopf: "", aufgaben?, farben?, logo_index?, turnstile}
 * → 201 {schein: {daten, sig}} oder 4xx/5xx {fehler}
 *
 * Schein für ein Gespräch im Browser («Im Browser sprechen»). Es gelten dieselben Schutzprüfungen in derselben
 * Reihenfolge wie beim Testanruf (`/api/demo/anruf`): Eingabe → Dienst bereit → Scan, Sperrliste und Bindung an diesen
 * Browser → frische Turnstile-Prüfung «onecall_call» → atomare Reservierung in denselben Zählern (gesamt, Gerät, Adresse).
 * Testanruf und Browser-Gespräch teilen sich damit das Tageskontingent. Es entsteht kein Auftrag und keine Speicherung auf
 * der Website: Der Schein geht an den Browser, der damit genau ein Gespräch beim Sprachdienst eröffnet.
 */
import { antwort, clientIp, empfaengerBereit, fehler, leseJson, MELDUNG, scanUnvollstaendig } from '@/lib/demo/api';
import { pruefeAufgaben } from '@/lib/demo/aufgaben';
import { geraetAusAnfrage, mitGeraetCookie } from '@/lib/demo/geraet';
import { anrufReservieren, pseudonyme } from '@/lib/demo/limits';
import { leseScan, scanStufe } from '@/lib/demo/scans';
import { bindungAbgewiesen, pruefeBindung } from '@/lib/demo/scanbindung';
import { scheinSchluessel, stelleScheinAus } from '@/lib/demo/schein';
import { sitzungsProfil } from '@/lib/demo/sitzungsprofil';
import { scanFreigegeben } from '@/lib/demo/sperrliste';
import { pruefeTurnstileToken, TURNSTILE_AKTION_ANRUF, turnstileAntwort } from '@/lib/demo/turnstile';
import { SPRACHEN, type Sprache } from '@/lib/demo/typen';
import { BROWSER_STIMME_AKTIV } from '@/lib/onecall-stimme';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

export async function POST(req: Request) {
    if (!BROWSER_STIMME_AKTIV) return fehler(MELDUNG.allgemein, 404);
    const geraet = geraetAusAnfrage(req);
    return mitGeraetCookie(await stimme(req, geraet.hash), geraet);
}

async function stimme(req: Request, geraetHash: string): Promise<Response> {
    const body = await leseJson(req, 4_000);
    if (!body) return fehler(MELDUNG.allgemein, 400);
    if (body.honigtopf !== undefined && body.honigtopf !== '') return fehler(MELDUNG.allgemein, 400);
    if (body.einwilligung !== true) return fehler(MELDUNG.einwilligungGespraech, 400);
    const sprache = body.sprache as Sprache;
    if (!SPRACHEN.includes(sprache)) return fehler(MELDUNG.allgemein, 400);
    const aufgaben = pruefeAufgaben(body.aufgaben);
    if (aufgaben === null) return fehler(MELDUNG.allgemein, 400);

    // Pause-Schalter und Konfiguration wie beim Testanruf; ohne Schlüssel nie ein Schein
    const schluessel = scheinSchluessel();
    if (!empfaengerBereit() || !schluessel) {
        console.error('[demo/stimme] Browser-Gespräche deaktiviert');
        return antwort({ fehler: MELDUNG.allgemein }, 503, { 'Retry-After': '300' });
    }

    const scan = await leseScan(typeof body.scan_id === 'string' ? body.scan_id.slice(0, 40) : '');
    if (!scan) return fehler(MELDUNG.scanAbgelaufen, 410);
    if (!scanFreigegeben(scan)) return fehler(MELDUNG.scanAbgelaufen, 404);
    try {
        if (!(await pruefeBindung(req, scan.id))) return bindungAbgewiesen();
    } catch (e) {
        console.error('[demo/stimme] Scan-Bindung nicht lesbar:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }
    if (scanStufe(scan) !== 'voll') return scanUnvollstaendig();

    // Profil vor Turnstile und Limit prüfen: Reicht der Scan nicht für ein Gespräch, kostet das weder Prüfung noch Platz
    const profil = sitzungsProfil({ scan, farben: body.farben, logoIndex: body.logo_index, aufgaben, ursprung: new URL(req.url).origin });
    const schein = stelleScheinAus({ profil, sprache, schluessel });
    if (!schein) {
        console.error('[demo/stimme] Profil ausserhalb der erlaubten Grenzen');
        return fehler(MELDUNG.allgemein, 422);
    }

    const ip = clientIp(req);
    const ts = await pruefeTurnstileToken({ token: body.turnstile, aktion: TURNSTILE_AKTION_ANRUF, ip });
    if (!ts.ok) return turnstileAntwort(ts);

    try {
        const reservierung = await anrufReservieren(pseudonyme({ ip, geraetHash }));
        if (!reservierung.ok) return fehler(reservierung.entscheid.meldung, 429);
    } catch (e) {
        console.error('[demo/stimme] Limit-Reservierung fehlgeschlagen:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }
    return antwort({ schein }, 201);
}
