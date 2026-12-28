/**
 * Aufträge (Rückruf-Warteschlange) der KI-Demo (AUFTRAG-092 / 091).
 *
 * - `auftrag/{id}` lebt 24 h; Id `d-YYYYMMDD-` + 16 Zufallszeichen.
 * - `warteschlange/{erstellt_ms}-{id}` ist ein Marker, solange der Auftrag
 *   `wartend` ist — der Abruf der Anlage liest damit im Normalfall nur eine
 *   leere Liste. Seit AUFTRAG-098 stösst die Website die Anlage an
 *   (lib/demo/anstoss.ts); die Warteschlange ist nur noch der Rückfall
 *   (die Anlage fragt einmal pro Minute ohne Warten, A-097).
 * - Wartet ein Auftrag länger als 10 Minuten, wird er mit `fehler`
 *   (grund `zeitueberschreitung`) geschlossen: niemand soll Stunden später
 *   überraschend angerufen werden.
 * - Nach `beendet`/`fehler` werden Nummer und Profil aus dem Auftrag
 *   entfernt; das Profil spätestens zum Ablauf des Scans (2 h), wie in der
 *   Datenschutzerklärung zugesagt. Im Auftrag bleiben danach nur Status,
 *   Zeit, Dauer und Zusammenfassung (für die Statusanzeige).
 */
import { leseGueltig, speicher } from './speicher';
import { isoZuerich, tagZuerich, zufall } from './api';
import type { AuftragFuerOrchestrator, AuftragGespeichert, AuftragStatus, HandelsregisterAuftrag, IpArt, Profil, Sprache } from './typen';

export const AUFTRAG_TTL_MS = 24 * 60 * 60 * 1000;
export const WARTEN_MAX_MS = 10 * 60 * 1000;
export const AUFTRAG_ID_RE = /^d-\d{8}-[a-z0-9]{16}$/;

const RANG: Record<AuftragStatus, number> = {
    wartend: 0,
    angenommen: 1,
    waehlt: 2,
    verbunden: 3,
    beendet: 4,
    fehler: 4,
};

const ENDZUSTAND = (s: AuftragStatus) => s === 'beendet' || s === 'fehler';

const markerSchluessel = (a: Pick<AuftragGespeichert, 'erstellt_ms' | 'id'>) =>
    `warteschlange/${String(a.erstellt_ms).padStart(14, '0')}-${a.id}`;

export async function erstelleAuftrag(daten: {
    scan_id: string;
    nummer: string;
    sprache: Sprache;
    profil: Profil;
    profil_bis: number;
    /** AUFTRAG-103: Diagnose ohne Klartext (siehe AuftragGespeichert) */
    ip_hash?: string | null;
    ip_art?: IpArt | null;
    geraet_hash?: string | null;
    /** AUFTRAG-109: bestätigter Handelsregister-Eintrag (null bei abgeschalteter Prüfung) */
    handelsregister?: HandelsregisterAuftrag | null;
}): Promise<AuftragGespeichert> {
    const jetzt = new Date();
    const auftrag: AuftragGespeichert = {
        id: `d-${tagZuerich(jetzt)}-${zufall(16)}`,
        scan_id: daten.scan_id,
        erstellt: isoZuerich(jetzt),
        erstellt_ms: jetzt.getTime(),
        nummer: daten.nummer,
        sprache: daten.sprache,
        profil: daten.profil,
        profil_bis: daten.profil_bis,
        status: 'wartend',
        zeit: isoZuerich(jetzt),
        dauer_s: null,
        zusammenfassung: null,
        grund: null,
        ablauf: jetzt.getTime() + AUFTRAG_TTL_MS,
        ip_hash: daten.ip_hash ?? null,
        ip_art: daten.ip_art ?? null,
        geraet_hash: daten.geraet_hash ?? null,
        handelsregister: daten.handelsregister ?? null,
    };
    await speicher().schreibe(`auftrag/${auftrag.id}`, auftrag);
    await speicher().schreibe(markerSchluessel(auftrag), { id: auftrag.id, ablauf: auftrag.ablauf });
    return auftrag;
}

/**
 * AUFTRAG-103: Auftrag zurücknehmen (Zählen gescheitert): zuerst den Warteschlangen-Marker, dann
 * den Auftrag — ohne Marker holt der Rückfall der Anlage ihn nie ab, ohne Auftrag findet sie nichts.
 */
export async function loescheAuftrag(a: Pick<AuftragGespeichert, 'erstellt_ms' | 'id'>): Promise<void> {
    await speicher().loesche(markerSchluessel(a));
    await speicher().loesche(`auftrag/${a.id}`);
}

export interface AnnahmeSchritte {
    /** Auftrag samt Warteschlangen-Marker anlegen */
    erstelle: () => Promise<AuftragGespeichert>;
    /**
     * Limits zählen (wirft bei Speicherfehlern). Alter Ablauf «anlegen → zählen»; entfällt, wenn der Platz
     * schon VOR dem Anlegen reserviert wurde (`anrufReservieren`) — dann nicht nochmals zählen.
     */
    zaehle?: () => Promise<void>;
    /** Auftrag zurücknehmen (nur nötig mit `zaehle`) */
    loesche?: (a: AuftragGespeichert) => Promise<void>;
    /** Anlage anstossen (wirft nie) */
    stosseAn: (id: string) => Promise<unknown>;
    /** läuft während des Anstosses (gelegentliches Aufräumen); Fehler zählen nicht */
    nebenbei?: () => Promise<unknown>;
    /**
     * Höchstwartezeit auf `nebenbei` in ms (begrenzt auf 100–200). Ohne Angabe wie bisher: ganz abwarten.
     * Danach läuft das Aufräumen im Hintergrund weiter; Fehler bleiben folgenlos und unbehandelt nie.
     */
    nebenbeiWarteMs?: number;
}

/** Höchstwartezeit auf das Aufräumen im Anfragepfad (Vorgabe der Route) */
export const NEBENBEI_WARTE_MS = 150;

export type Annahme =
    | { ok: true; auftrag: AuftragGespeichert }
    | { ok: false; schritt: 'erstellen' | 'zaehlen'; fehler: unknown; zurueckgenommen: boolean };

/**
 * AUFTRAG-103: Ablauf eines angenommenen Anrufs — Auftrag anlegen → zählen → erst dann anstossen.
 * Vorher lief das Zählen parallel zum Anstoss: scheiterte es, kam 500, der Anruf fand trotzdem
 * statt und der Zähler blieb stehen. Jetzt: Scheitert das Zählen, wird der Auftrag gelöscht und
 * die Anlage NICHT angestossen (die Route antwortet 500).
 */
export async function nimmAnrufAn(s: AnnahmeSchritte): Promise<Annahme> {
    let auftrag: AuftragGespeichert;
    try {
        auftrag = await s.erstelle();
    } catch (e) {
        return { ok: false, schritt: 'erstellen', fehler: e, zurueckgenommen: false };
    }
    if (s.zaehle) {
        try {
            await s.zaehle();
        } catch (e) {
            const zurueckgenommen = s.loesche
                ? await s.loesche(auftrag).then(
                      () => true,
                      () => false,
                  )
                : false;
            return { ok: false, schritt: 'zaehlen', fehler: e, zurueckgenommen };
        }
    }
    const anstoss = s.stosseAn(auftrag.id);
    if (s.nebenbei) {
        let lauf: Promise<unknown>;
        try {
            lauf = Promise.resolve(s.nebenbei());
        } catch (e) {
            lauf = Promise.reject(e);
        }
        const sicher = lauf.then(
            () => undefined,
            () => undefined,
        );
        if (s.nebenbeiWarteMs === undefined) await sicher;
        else await wartehoechstens(sicher, Math.min(200, Math.max(100, s.nebenbeiWarteMs)));
    }
    await anstoss;
    return { ok: true, auftrag };
}

/** Wartet auf `p`, aber nie länger als `ms` (Zeitgeber wird freigegeben; `p` wirft nie). */
async function wartehoechstens(p: Promise<void>, ms: number): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frist = new Promise<void>((r) => {
        timer = setTimeout(r, ms);
    });
    try {
        await Promise.race([p, frist]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

async function speichere(a: AuftragGespeichert): Promise<void> {
    await speicher().schreibe(`auftrag/${a.id}`, a);
}

/**
 * Fristen anwenden: zu lange wartende Aufträge schliessen (10 min) bzw.
 * schliessen, wenn das Profil abgelaufen ist; Nummer und Profil entfernen,
 * sobald der Auftrag abgeschlossen oder das Profil fällig ist.
 */
async function pruefeFristen(a: AuftragGespeichert): Promise<AuftragGespeichert> {
    const jetzt = Date.now();
    let geaendert = false;
    if (a.status === 'wartend' && (jetzt - a.erstellt_ms > WARTEN_MAX_MS || jetzt > a.profil_bis)) {
        a.status = 'fehler';
        a.grund = 'zeitueberschreitung';
        a.zeit = isoZuerich();
        geaendert = true;
        await speicher().loesche(markerSchluessel(a)).catch(() => undefined);
    }
    if (ENDZUSTAND(a.status) && a.nummer !== null) {
        a.nummer = null;
        geaendert = true;
    }
    if (a.profil !== null && (ENDZUSTAND(a.status) || jetzt > a.profil_bis)) {
        a.profil = null;
        geaendert = true;
    }
    if (geaendert) await speichere(a);
    return a;
}

export async function leseAuftrag(id: string): Promise<AuftragGespeichert | null> {
    if (!AUFTRAG_ID_RE.test(id)) return null;
    const a = await leseGueltig<AuftragGespeichert>(`auftrag/${id}`);
    return a ? pruefeFristen(a) : null;
}

/**
 * Öffentliche Statusansicht: nur Status, keine Nummer, kein Profil.
 * AUFTRAG-095: bei «fehler» zusätzlich der Grund (z. B. limit, besetzt), damit
 * die Seite eine zutreffende Meldung zeigt statt immer «nicht erreicht».
 * AUFTRAG-109: `handelsregister` nur mit name, sitz, uid (öffentliche Registerdaten; null bei
 * älteren Aufträgen bzw. abgeschalteter Prüfung).
 */
export function oeffentlich(a: AuftragGespeichert) {
    const hr = a.handelsregister ?? null;
    return {
        id: a.id,
        status: a.status,
        zeit: a.zeit,
        dauer_s: a.dauer_s,
        zusammenfassung: a.zusammenfassung,
        grund: a.status === 'fehler' ? a.grund : null,
        handelsregister: hr ? { name: hr.name, sitz: hr.sitz, uid: hr.uid } : null,
    };
}

export function fuerOrchestrator(a: AuftragGespeichert): AuftragFuerOrchestrator {
    return { id: a.id, erstellt: a.erstellt, nummer: a.nummer as string, sprache: a.sprache, profil: a.profil as Profil };
}

/**
 * Ansicht für die Anlage (AUFTRAG-098, nur mit Bearer DEMO_TOKEN): Nach dem
 * Anstoss holt die Anlage Nummer und Profil über GET /api/demo/auftraege/{id}
 * (A-097: der Anstoss trägt nur die Kennung). Status wie öffentlich, dazu die
 * Felder des Warteschlangen-Eintrags; nach dem Abschluss sind Nummer und
 * Profil null (gelöscht). AUFTRAG-103: dazu `ip_hash`, `ip_art`, `geraet_hash`
 * (Diagnose der Limits, nur Hashes; bei älteren Aufträgen null).
 */
export function fuerAnlage(a: AuftragGespeichert) {
    return {
        ...oeffentlich(a),
        erstellt: a.erstellt,
        nummer: a.nummer,
        sprache: a.sprache,
        profil: a.profil,
        // AUFTRAG-103: Diagnose ohne Klartext (Hashes), nur in dieser Ansicht und im Function-Log
        ip_hash: a.ip_hash ?? null,
        ip_art: a.ip_art ?? null,
        geraet_hash: a.geraet_hash ?? null,
    };
}

/**
 * Long-Polling der Warteschlange: höchstens 8 s (AUFTRAG-098) — sie ist nur
 * noch der Rückfall zum Anstoss, keine Function soll lange offen bleiben.
 */
export const WARTE_MAX_S = 8;

/** Parameter `warte` lesen: ganze Sekunden 0–8, Ungültiges → 0, Grösseres → 8. */
export function warteSekunden(roh: string | null): number {
    const n = Math.floor(Number(roh ?? 0));
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.min(WARTE_MAX_S, n);
}

/** Wartende Aufträge, älteste zuerst, höchstens 5. */
export async function warteschlange(max = 5): Promise<AuftragFuerOrchestrator[]> {
    const marker = (await speicher().liste('warteschlange/')).sort();
    const aus: AuftragFuerOrchestrator[] = [];
    for (const m of marker) {
        if (aus.length >= max) break;
        const id = m.split('-').slice(1).join('-');
        const a = AUFTRAG_ID_RE.test(id) ? await leseAuftrag(id) : null;
        if (!a || a.status !== 'wartend' || !a.nummer || !a.profil) {
            await speicher().loesche(m).catch(() => undefined);
            continue;
        }
        aus.push(fuerOrchestrator(a));
    }
    return aus;
}

export interface StatusMeldung {
    status: AuftragStatus;
    grund: string | null;
    dauer_s: number | null;
    zusammenfassung: string | null;
    zeit: string | null;
}

/**
 * Statusmeldung des Orchestrators übernehmen (nur vorwärts, Endzustände bleiben).
 * Einzige Ausnahme: Nach «beendet» ohne Zusammenfassung darf eine weitere «beendet»-Meldung genau diese
 * einmal nachreichen (die Nachbereitung dauert manchmal länger als das Gesprächsende). Alles andere bleibt stehen.
 */
export async function setzeStatus(id: string, m: StatusMeldung): Promise<{ auftrag: AuftragGespeichert; uebernommen: boolean } | null> {
    const a = await leseAuftrag(id);
    if (!a) return null;
    if (a.status === 'beendet' && m.status === 'beendet' && !a.zusammenfassung && m.zusammenfassung) {
        a.zusammenfassung = m.zusammenfassung;
        await speichere(a);
        return { auftrag: a, uebernommen: true };
    }
    if (ENDZUSTAND(a.status) || RANG[m.status] < RANG[a.status]) return { auftrag: a, uebernommen: false };
    a.status = m.status;
    a.zeit = m.zeit ?? isoZuerich();
    if (m.grund !== null) a.grund = m.grund;
    if (m.dauer_s !== null) a.dauer_s = m.dauer_s;
    if (m.zusammenfassung !== null) a.zusammenfassung = m.zusammenfassung;
    if (ENDZUSTAND(a.status)) {
        a.nummer = null;
        a.profil = null;
    }
    await speichere(a);
    if (a.status !== 'wartend') await speicher().loesche(markerSchluessel(a)).catch(() => undefined);
    return { auftrag: a, uebernommen: true };
}

/** Wendet die Fristen auf alle gespeicherten Aufträge an (Teil des gelegentlichen Aufräumens). */
export async function auftraegeBereinigen(): Promise<void> {
    for (const k of (await speicher().liste('auftrag/')).slice(0, 500)) {
        await leseAuftrag(k.slice('auftrag/'.length)).catch(() => null);
    }
}
