/**
 * POST /api/demo/scan  Body {url, turnstile, honigtopf?: ""}  → vollständige Scan-Antwort
 *
 * OneCall-Demo ohne Handelsregister (Zefix): ein einziger Aufruf, ein einziger Abruf der Website.
 * Ablauf: Eingabe formal prüfen → Inhaltsfilter Stufe A (Sperrliste, ohne Netz) → Cloudflare Turnstile
 * (Pflicht, Aktion `onecall_scan`, lib/demo/turnstile.ts) → Limits (Gerät/Adresse, zählt den Versuch) →
 * Inhaltsfilter Stufe B (Cloudflare for Families) → EINMAL `scanneWebsite` (Budget 18 s, Inhaltsfilter auf
 * jedem Hop) → Regel-Profil → Datensatz (Stufe «voll») → Bindung an den Browser → Antwort
 * {scan_id, schritte, profil, profil_quelle, assistent_weiblich, logos, farb_signale, funde, dauer_ms}.
 *
 * Das KI-Profil baut danach POST /api/demo/profil (darf parallel zur Anzeige von Logo usw. laufen). Es gibt
 * keine Vorprüfung und keine zweite Stufe mehr: `scan_id` im Body → 400.
 *
 * Bindung: Die Antwort setzt das Cookie `onecall_scan_bind` (HttpOnly, SameSite=Strict, Path=/api/demo,
 * lib/demo/scanbindung.ts). Profil, Übersetzung und Rückruf gelten nur für diesen Browser.
 * Gerätekennung: Cookie `demo_geraet` (signiert, AUFTRAG-103) — fehlt es oder ist es ungültig, setzt diese
 * Antwort ein neues. Limits je Gerät und je Adresse (lib/demo/limits.ts).
 */
import { antwort, clientIp, fehler, leseJson, MELDUNG } from '@/lib/demo/api';
import { normalisiereEingabe, scanneWebsite, ScanFehler } from '@/lib/demo/scanner';
import { pseudonyme, scanErlaubt } from '@/lib/demo/limits';
import { geraetAusAnfrage, mitGeraetCookie } from '@/lib/demo/geraet';
import { neueScanId, speichereNeuenScan } from '@/lib/demo/scans';
import { datensatzAusScan, vollAntwort } from '@/lib/demo/scanantwort';
import { pruefeHostFreigabe, pruefeSperrliste, scanFreigegeben } from '@/lib/demo/sperrliste';
import { bereinigeSicherheitsdatenKurz, bindungAusAnfrage, bindungCookieKopf, speichereBindung } from '@/lib/demo/scanbindung';
import { pruefeTurnstileToken, TURNSTILE_AKTION_SCAN, turnstileAntwort } from '@/lib/demo/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 26;

/** Längste angenommene Eingabe (Zeichen) */
const URL_MAX = 2_000;

function scanFehlerAntwort(e: unknown): Response {
    if (e instanceof ScanFehler) {
        if (e.code === 'eingabe') return fehler(MELDUNG.urlUngueltig, 400);
        if (e.code === 'gesperrt') return fehler(MELDUNG.urlGesperrt, 422);
        // AUFTRAG-112: Inhaltsfilter (auch nach einer Weiterleitung auf einen gesperrten Host)
        if (e.code === 'inhalt') return fehler(MELDUNG.urlInhalt, 422);
        if (e.code === 'status') return fehler(MELDUNG.status, 422);
        if (e.code === 'kein_html') return fehler(MELDUNG.keinHtml, 422);
        return fehler(MELDUNG.nichtErreichbar, 422);
    }
    console.error('[demo/scan] unerwarteter Fehler:', e instanceof Error ? e.message : e);
    return fehler(MELDUNG.allgemein, 500);
}

export async function POST(req: Request) {
    // AUFTRAG-103: Cookie mit der ersten Antwort setzen (jede Antwort dieser Route)
    const geraet = geraetAusAnfrage(req);
    const bindung = bindungAusAnfrage(req);
    const res = await scan(req, geraet.hash, bindung.token);
    // Bindungs-Cookie nur nach einem erfolgreichen Scan (frisch, damit die Frist mitläuft)
    if (res.status === 200) res.headers.append('Set-Cookie', bindungCookieKopf(bindung.token));
    return mitGeraetCookie(res, geraet);
}

async function scan(req: Request, geraetHash: string, bindungsToken: string): Promise<Response> {
    const body = await leseJson(req, 4_000);
    if (body) {
        // Honigtopf: muss leer sein; die frühere zweite Stufe ({scan_id}) gibt es nicht mehr
        if (body.honigtopf !== undefined && body.honigtopf !== '') return fehler(MELDUNG.allgemein, 400);
        if (body.scan_id !== undefined) return fehler(MELDUNG.allgemein, 400);
    }

    const url = typeof body?.url === 'string' ? body.url : '';
    let adresse: URL;
    try {
        if (url.length > URL_MAX) return fehler(MELDUNG.urlUngueltig, 400);
        adresse = normalisiereEingabe(url);
    } catch (e) {
        return scanFehlerAntwort(e);
    }

    // AUFTRAG-112, Stufe A: statische Sperrliste — kostet nichts, läuft vor Turnstile und Limit
    if (!pruefeSperrliste(adresse.hostname).ok) return fehler(MELDUNG.urlInhalt, 422);

    // Turnstile ist Pflicht (fail-closed) und kommt VOR dem Limit: Anfragen ohne gültige Prüfung zählen nicht
    // auf die Zähler echter Besucher und lösen keinen Abruf aus.
    const ip = clientIp(req);
    const ts = await pruefeTurnstileToken({ token: body?.turnstile, aktion: TURNSTILE_AKTION_SCAN, ip });
    if (!ts.ok) return turnstileAntwort(ts);

    try {
        const limit = await scanErlaubt(pseudonyme({ ip, geraetHash }));
        if (limit) return fehler(limit.meldung, 429);
    } catch (e) {
        console.error('[demo/scan] Limit-Prüfung fehlgeschlagen:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }

    // AUFTRAG-112, Stufe B: Cloudflare for Families (zählt als Versuch; nicht erreichbar → durchlassen)
    if (!(await pruefeHostFreigabe(adresse.hostname)).ok) return fehler(MELDUNG.urlInhalt, 422);

    let ergebnis: Awaited<ReturnType<typeof scanneWebsite>>;
    try {
        // genau ein Abruf der Website (Inhaltsfilter auf jedem Hop bis zum End-Host)
        ergebnis = await scanneWebsite(url);
    } catch (e) {
        return scanFehlerAntwort(e);
    }
    // End-Host nach Weiterleitungen nochmals gegen die Sperrliste
    if (!scanFreigegeben({ extrakt: ergebnis.extrakt })) return fehler(MELDUNG.urlInhalt, 422);

    try {
        const id = neueScanId();
        const gespeichert = await speichereNeuenScan(datensatzAusScan(id, ergebnis));
        await speichereBindung(gespeichert.id, bindungsToken, gespeichert.ablauf);
        console.info(
            `[demo/scan] scan=${gespeichert.id.slice(0, 10)} ms=${ergebnis.dauer_ms} seiten=${ergebnis.extrakt.seiten.filter((z) => !z.fehler).length}`,
        );
        // gelegentliches Aufräumen (höchstens alle 30 min): begrenzt, wirft nie, wartet höchstens 250 ms
        await bereinigeSicherheitsdatenKurz();
        return antwort(vollAntwort(gespeichert));
    } catch (e) {
        console.error('[demo/scan] Speichern fehlgeschlagen:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }
}
