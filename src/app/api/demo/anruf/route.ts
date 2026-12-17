import { createHmac } from 'node:crypto';
import { getrennterEmpfang } from '@/lib/demo/api';
import { gespraechsProfil } from '@/lib/demo/gespraech';
/**
 * POST /api/demo/anruf
 * Body {scan_id, nummer, sprache, einwilligung: true, honigtopf: "", farben?, logo_index?, turnstile}
 * → 201 {id} oder 4xx {fehler}
 *
 * Legt einen Rückruf-Auftrag in die Warteschlange und stösst die Anlage an
 * (AUFTRAG-098: `POST <DEMO_ANSTOSS_URL>` mit Bearer, nur die Kennung; Frist
 * 4 s, eine Wiederholung nach 1 s). Scheitert der Anstoss (401/5xx/Timeout)
 * oder ist die Anlage belegt (409), bleibt der Auftrag «wartend» — der
 * Rückfall der Anlage (Warteschlange einmal pro Minute) holt ihn ab; der
 * Besucher bekommt trotzdem 201. Ohne DEMO_ANSTOSS_URL (lokal) wie bisher:
 * der VoIP-Orchestrator (AUFTRAG-091) holt den Auftrag über
 * /api/demo/warteschlange ab.
 *
 * AUFTRAG-103: Limits gesamt → Gerät → Adresse → Nummer (lib/demo/limits.ts); Gerätekennung aus
 * dem signierten Cookie `demo_geraet` (fehlt es, setzt diese Antwort es). Ablauf: Auftrag anlegen
 * → zählen → erst dann anstossen; scheitert das Zählen, wird der Auftrag gelöscht (500, kein
 * Anstoss). Seit der atomaren Reservierung: Platz reservieren (zählt sofort) → Auftrag anlegen → anstossen;
 * scheitert das Anlegen, bleibt der Platz belegt (500, kein Anstoss). Der Auftrag trägt `ip_hash`, `ip_art`, `geraet_hash` (nur für die Anlage mit Bearer).
 *
 * OneCall-Demo ohne Handelsregister: keine Registerprüfung, kein Nachweis, keine UID — der Auftrag trägt
 * `handelsregister: null` (Antwort an die Anlage unverändert). Stattdessen zwei Schutzschichten:
 * 1. Scan-Bindung: der Scan muss zum Browser dieser Anfrage gehören (Cookie `onecall_scan_bind`,
 *    lib/demo/scanbindung.ts), sonst 403 {fehler, code: "scan_bindung"}.
 * 2. Frische Turnstile-Prüfung mit Aktion `onecall_call` (Pflicht, fail-closed, jedes Token nur einmal;
 *    lib/demo/turnstile.ts): 403 abgelehnt/fehlt, 409 schon verwendet (Doppelklick), 503 nicht verfügbar.
 * Reihenfolge: Eingabe → Scan + Bindung → Turnstile → Limits (so verbrennt ein Fehler in der Eingabe keine
 * Prüfung, und Anfragen ohne Prüfung zählen nirgends).
 *
 * Empfänger-Härtung: Ist die Anlagen-Adresse (ONECALL_RECEIVER_IP) auf Netlify nicht oder fehlerhaft konfiguriert
 * oder ist ONECALL_DEMO_PAUSED=1, legt die Route keine Aufträge an (503, allgemeine Meldung, vor allen Nebenwirkungen).
 * Ist ONECALL_RECEIVER_IP gesetzt, entfällt der direkte Anstoss; der bestehende Poller holt die Aufträge ab.
 *
 * AUFTRAG-112: Scans mit gesperrtem Host (Sperrliste) → 404 MELDUNG.scanAbgelaufen.
 */
import { antwort, clientIp, empfaengerBereit, empfaengerIpGesetzt, fehler, leseJson, MELDUNG, scanUnvollstaendig } from '@/lib/demo/api';
import { pruefeRueckrufNummer } from '@/lib/demo/nummer';
import { anrufReservieren, pseudonyme } from '@/lib/demo/limits';
import { leseScan, scanStufe } from '@/lib/demo/scans';
import { scanFreigegeben } from '@/lib/demo/sperrliste';
import { auftraegeBereinigen, erstelleAuftrag, NEBENBEI_WARTE_MS, nimmAnrufAn } from '@/lib/demo/auftraege';
import { geraetAusAnfrage, mitGeraetCookie } from '@/lib/demo/geraet';
import { aufraeumenGelegentlich } from '@/lib/demo/speicher';
import { SPRACHEN, type Farben, type Sprache } from '@/lib/demo/typen';
import { gueltigeLogos, logoUrlFuerAuftrag } from '@/lib/demo/logo';
import { stimmeFuer } from '@/lib/demo/namen';
import { anstossUrl, stosseAn } from '@/lib/demo/anstoss';
import { bindungAbgewiesen, pruefeBindung } from '@/lib/demo/scanbindung';
import { pruefeTurnstileToken, TURNSTILE_AKTION_ANRUF, turnstileAntwort } from '@/lib/demo/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Anstoss höchstens 4 s + 1 s + 4 s; die Route bleibt damit unter 10 s
export const maxDuration = 15;

const HEX_RE = /^#[0-9A-F]{6}$/i;

export async function POST(req: Request) {
    // AUFTRAG-103: fehlt das Cookie (oder ist es ungültig), setzt diese Antwort eine neue Kennung
    const geraet = geraetAusAnfrage(req);
    return mitGeraetCookie(await anruf(req, geraet.hash), geraet);
}

async function anruf(req: Request, geraetHash: string): Promise<Response> {
    const body = await leseJson(req, 4_000);
    if (!body) return fehler(MELDUNG.allgemein, 400);

    // Honigtopf: muss leer sein (Bots füllen jedes Feld)
    if (body.honigtopf !== undefined && body.honigtopf !== '') return fehler(MELDUNG.allgemein, 400);
    if (body.einwilligung !== true) return fehler(MELDUNG.einwilligung, 400);

    const sprache = body.sprache as Sprache;
    if (!SPRACHEN.includes(sprache)) return fehler(MELDUNG.allgemein, 400);

    const nummerRoh = typeof body.nummer === 'string' ? body.nummer.slice(0, 40) : '';
    const pruefung = pruefeRueckrufNummer(nummerRoh);
    if (!pruefung.ok) {
        const text = pruefung.grund === 'land' ? MELDUNG.nummerLand : pruefung.grund === 'sonderdienst' ? MELDUNG.nummerSonderdienst : MELDUNG.nummerFormat;
        return fehler(text, 422);
    }

    // Empfänger der Anlage nicht bereit (Konfiguration fehlt/fehlerhaft auf Netlify) oder Demo pausiert:
    // keine neuen Aufträge — vor Scan, Turnstile, Limits, Speicher und Anstoss (keine Nebenwirkung, kein Versand)
    if (!empfaengerBereit()) {
        console.error('[demo/anruf] Annahme neuer Aufträge deaktiviert');
        return antwort({ fehler: MELDUNG.allgemein }, 503, { 'Retry-After': '300' });
    }

    const ip = clientIp(req);

    const scan = await leseScan(typeof body.scan_id === 'string' ? body.scan_id.slice(0, 40) : '');
    if (!scan) return fehler(MELDUNG.scanAbgelaufen, 410);
    // AUFTRAG-112: Scan einer gesperrten Website (z. B. vor dem Inhaltsfilter gespeichert) → wie abgelaufen
    if (!scanFreigegeben(scan)) return fehler(MELDUNG.scanAbgelaufen, 404);
    // Scan-Bindung: nur der Browser, der den Scan gestartet hat (vor Turnstile: eine Cookie-Sperre verbrennt keine Prüfung)
    try {
        if (!(await pruefeBindung(req, scan.id))) return bindungAbgewiesen();
    } catch (e) {
        console.error('[demo/anruf] Scan-Bindung nicht lesbar:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }
    // Scans der früheren Vorprüfung (Firma unbestätigt) gelten nie
    if (scanStufe(scan) !== 'voll') return scanUnvollstaendig();

    // Frische Turnstile-Prüfung für den Rückruf (Pflicht, fail-closed, einmalig je Token)
    const ts = await pruefeTurnstileToken({ token: body.turnstile, aktion: TURNSTILE_AKTION_ANRUF, ip });
    if (!ts.ok) return turnstileAntwort(ts);

    const p = pseudonyme({ ip, geraetHash, nummer: pruefung.e164 });

    // Endgültige Primärfarbe bestimmt der Browser aus dem Logo (optional)
    const profil = { ...(process.env.ONECALL_KOMPAKT !== '0' && typeof body.thema === 'string' && body.thema.length <= 64
        ? gespraechsProfil(scan.profil, body.thema)
        : scan.profil) };
    const f = body.farben as Partial<Farben> | undefined;
    if (f && typeof f === 'object' && HEX_RE.test(String(f.primaer)) && HEX_RE.test(String(f.sekundaer))) {
        profil.farben = { primaer: String(f.primaer).toUpperCase(), sekundaer: String(f.sekundaer).toUpperCase() };
    }
    // Logo, das im Browser tatsächlich geladen werden konnte (Index in den geprüften Scan-Kandidaten)
    // AUFTRAG-096: Der Orchestrator verlangt http(s) — Original-URL bzw. Proxy-Link nur mit öffentlichem Ursprung, sonst null
    const idx = body.logo_index;
    const gewaehlt =
        typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && scan.extrakt.logo_kandidaten[idx]?.gueltig
            ? { k: scan.extrakt.logo_kandidaten[idx], index: idx }
            : (gueltigeLogos(scan.extrakt.logo_kandidaten)[0] ?? null);
    profil.logo_url = logoUrlFuerAuftrag(gewaehlt?.k ?? null, gewaehlt?.index ?? 0, scan.id, new URL(req.url).origin);
    // Stimme passt immer zum Vornamen (AUFTRAG-095; auch für ältere Scans ohne Feld)
    profil.stimme = stimmeFuer(profil.assistent_name);

    // Limit-Platz atomar reservieren (gesamt → Gerät → Adresse → Nummer) VOR dem Anlegen des bezahlten
    // Auftrags: gleichzeitige Anfragen können keine Grenze mehr überholen. Der Platz zählt sofort und wird
    // nie zurückgegeben — auch nicht, wenn das Anlegen scheitert (ein unsicher geschriebener Auftrag könnte
    // trotzdem abgeholt werden; zu streng ist hier richtig).
    try {
        const reservierung = await anrufReservieren(p);
        if (!reservierung.ok) return fehler(reservierung.entscheid.meldung, 429);
    } catch (e) {
        console.error('[demo/anruf] Limit-Reservierung fehlgeschlagen:', e instanceof Error ? e.message : e);
        return fehler(MELDUNG.allgemein, 500);
    }

    // Auftrag anlegen → erst dann anstossen (wirft nie; ohne DEMO_ANSTOSS_URL sofort fertig). Nicht nochmals
    // zählen. Das gelegentliche Aufräumen läuft während des Anstosses, die Antwort wartet höchstens kurz darauf.
    const annahme = await nimmAnrufAn({
        erstelle: () =>
            erstelleAuftrag({
                scan_id: scan.id,
                nummer: pruefung.e164,
                sprache,
                profil,
                profil_bis: scan.ablauf,
                ip_hash: p.ip_hash,
                ip_art: p.ip_art,
                geraet_hash: p.geraet_hash,
                handelsregister: null,
            }),
        // Der direkte Anstoss übermittelt nur die Auftragskennung an die InfraOne-Instanz.
        // Ohne vertrauenswürdige HTTPS-Adresse bleibt der Auftrag für die Abholung liegen.
        stosseAn: async (id) => {
            const url = anstossUrl();
            if (empfaengerIpGesetzt() && (!(url instanceof URL) || url.protocol !== 'https:'
                || url.pathname !== '/api/demo/anstoss' || url.search || url.hash || url.port)) return;
            let token: string | undefined;
            if (getrennterEmpfang()) {
                if (!(url instanceof URL) || url.hostname !== 'hook.calloneai.com' || url.protocol !== 'https:' ||
                    url.pathname !== '/api/demo/anstoss' || url.search || url.hash || url.port || !process.env.DEMO_TOKEN) return;
                token = createHmac('sha256', process.env.DEMO_TOKEN).update('onecall/ia/dispatch/v1').digest('hex');
            }
            await stosseAn(id, { url, token });
        },
        nebenbei: async () => {
            if (await aufraeumenGelegentlich().catch(() => false)) await auftraegeBereinigen().catch(() => undefined);
        },
        nebenbeiWarteMs: NEBENBEI_WARTE_MS,
    });
    if (!annahme.ok) {
        const f = annahme.fehler instanceof Error ? annahme.fehler.message : annahme.fehler;
        console.error('[demo/anruf] Speichern fehlgeschlagen (Limit-Platz bleibt reserviert, kein Anstoss):', f);
        return fehler(MELDUNG.allgemein, 500);
    }
    return antwort({ id: annahme.auftrag.id }, 201);
}
