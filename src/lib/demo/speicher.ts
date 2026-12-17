/**
 * Speicher der KI-Demo: Netlify Blobs (Store `demo`), lokal ohne Netlify
 * ein Datei-Rückfall unter `.demo-store/` (gitignored).
 *
 * Schlüssel: `scan/{id}`, `auftrag/{id}`, `warteschlange/{ms}-{id}`,
 * `limit/{tag}/{art}-{hash}`, `meta/aufgeraeumt`,
 * `handelsregister/{scan_id}` (AUFTRAG-109: Register-Ergebnisse und Bestätigung je Scan,
 * eigener Schlüssel — der Profil-Schritt schreibt `scan/{id}` parallel neu).
 * Blobs-Stores: `auftrag/…` und `warteschlange/…` (erstes Segment) liegen ausschliesslich im eigenen
 * site-weiten Store `onecall-orders-ia-v3` (strong); alles andere im Store `demo`. Gilt für alle Operationen
 * (lesen, schreiben, löschen, auflisten, atomar, Aufräumen). Schlüsselformat unverändert. Kein Rückfall
 * auf `demo` (auch nicht bei Fehlern) und kein Umkopieren alter Aufträge. Ein Präfix beim Auflisten, das
 * beide Stores treffen könnte (leer, `a`, `warte`), wirft. Der lokale Datei-Rückfall bleibt ein Ordner.
 * Lebensdauer über das Feld `ablauf` (Epoch-ms) im gespeicherten Wert;
 * abgelaufene Einträge gelten beim Lesen als nicht vorhanden.
 *
 * `aendereAtomar` = Lesen → Ändern → bedingtes Schreiben, für die Zähler der Limits (gleichzeitige
 * Anfragen können keinen Zähler mehr überholen).
 * - Blobs: `getWithMetadata` (strong) liefert das ETag; geschrieben wird mit `onlyIfMatch: etag`
 *   bzw. `onlyIfNew` (Schlüssel neu). `modified: false` → neu lesen und wiederholen, höchstens
 *   10 Versuche mit zufälliger Wartezeit 15–60 ms, danach Fehler (mit Log).
 * - Datei-Rückfall (nur lokal/Tests): Sperrdatei `<datei>.lock` je Schlüssel (`open(…, 'wx')`); eine
 *   Sperre älter als 5 s gilt als verwaist und wird entfernt; Freigabe immer im `finally`. Im selben
 *   Prozess laufen die Zugriffe auf einen Schlüssel zusätzlich nacheinander (Warteschlange je Datei).
 * - Auf Netlify gibt es KEINEN Datei-Rückfall (fail-closed): ohne Blobs-Kontext wirft `speicher()`.
 */
import { promises as fs } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { getStore } from '@netlify/blobs';
import { aufNetlifyLaufzeit } from './laufzeit';

/**
 * Ergebnis der Änderungsfunktion von `aendereAtomar` — neuer Wert samt Rückgabe, oder `abbruch`
 * (dann wird nichts geschrieben). Die Funktion kann bei einem Konflikt mehrfach laufen und muss
 * darum ohne Nebenwirkungen sein.
 */
export type AtomarSchritt<T, R> = { wert: T; ergebnis: R } | { abbruch: R };

interface Speicher {
    art: 'blobs' | 'datei';
    lese<T>(schluessel: string): Promise<T | null>;
    schreibe(schluessel: string, wert: unknown): Promise<void>;
    loesche(schluessel: string): Promise<void>;
    liste(praefix: string): Promise<string[]>;
    /** atomares Lesen → Ändern → Schreiben eines Schlüssels (siehe Kopf) */
    aendereAtomar<T, R>(schluessel: string, f: (alt: T | null) => AtomarSchritt<T, R>): Promise<R>;
}

/** höchstens so viele Schreibversuche bei Konflikten (Blobs) */
export const ATOMAR_VERSUCHE = 10;
/** Sperrdatei älter als das gilt als verwaist */
export const SPERRE_VERWAIST_MS = 5_000;
/** so lange wartet der Datei-Rückfall höchstens auf eine Sperre */
const SPERRE_WARTEN_MAX_MS = 20_000;

const warte = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const istAbbruch = <T, R>(s: AtomarSchritt<T, R>): s is { abbruch: R } => 'abbruch' in s;

const SCHLUESSEL_RE = /^[a-z0-9][a-z0-9._:-]*(\/[a-z0-9][a-z0-9._:-]*)*$/i;

function pruefeSchluessel(s: string): void {
    if (!SCHLUESSEL_RE.test(s) || s.includes('..')) throw new Error('Ungültiger Speicherschlüssel');
}

/**
 * AUFTRAG-102: Fehler des Blobs-Speichers ins Function-Log schreiben (Art, Bereich, Fehlertext —
 * kein Token, kein vollständiger Schlüssel) und weiterwerfen. Vorher endeten sie als leere HTTP-500.
 */
async function mitLog<T>(art: string, schluessel: string, f: () => Promise<T>): Promise<T> {
    try {
        return await f();
    } catch (e) {
        console.error(`[demo/speicher] Blobs ${art} ${schluessel.split('/')[0]}/…: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
        throw e;
    }
}

/** Name des eigenen Netlify-Blobs-Stores (site-weit, strong) für Aufträge und Warteschlange. */
export const AUFTRAG_STORE_NAME = 'onecall-orders-ia-v3';
/** Name des bisherigen Demo-Stores (Scans, Limits, Meta, Handelsregister). */
export const DEMO_STORE_NAME = 'demo';

/** Erste Schlüsselsegmente, die ausschliesslich im Auftrags-Store liegen. */
const AUFTRAG_SEGMENTE = ['auftrag', 'warteschlange'];

/** Welcher Blobs-Store gehört zu diesem Schlüssel? Reines Routing nach erstem Segment (ohne Beachtung der Gross-/Kleinschreibung). */
export function blobStoreFuerSchluessel(schluessel: string): string {
    return AUFTRAG_SEGMENTE.includes(schluessel.split('/')[0].toLowerCase()) ? AUFTRAG_STORE_NAME : DEMO_STORE_NAME;
}

/**
 * Store für ein Präfix beim Auflisten. Ein Präfix mit `/` oder ein ganzes Auftrags-Segment ist eindeutig.
 * Ein unvollständiges Segment, das beide Stores treffen könnte (z. B. leer, `a`, `warte`), wird abgelehnt —
 * kein stilles Auflisten im falschen Store.
 */
export function blobStoreFuerPraefix(praefix: string): string {
    if (praefix.includes('/')) return blobStoreFuerSchluessel(praefix);
    const p = praefix.toLowerCase();
    if (AUFTRAG_SEGMENTE.includes(p)) return AUFTRAG_STORE_NAME;
    if (AUFTRAG_SEGMENTE.some((seg) => seg.startsWith(p))) throw new Error('Mehrdeutiges Speicherpräfix');
    return DEMO_STORE_NAME;
}

type StoreFabrik = typeof getStore;

/**
 * Blobs-Speicher mit zwei Stores, gewählt je Schlüssel: `auftrag/…` und `warteschlange/…` → `onecall-orders-ia-v3`,
 * alles andere → `demo`. Beide strong, beide bei jedem Aufruf neu gebaut (kein Singleton). Wirft einer der beiden
 * `getStore`, gibt es keinen Blobs-Speicher (→ `speicher()` ist auf Netlify fail-closed); Aufträge fallen nie auf `demo` zurück.
 * `fabrik` nur für Tests.
 */
function blobSpeicher(fabrik: StoreFabrik = getStore): Speicher | null {
    try {
        const stores = {
            [DEMO_STORE_NAME]: fabrik({ name: DEMO_STORE_NAME, consistency: 'strong' }),
            [AUFTRAG_STORE_NAME]: fabrik({ name: AUFTRAG_STORE_NAME, consistency: 'strong' }),
        };
        const storeFuer = (s: string) => stores[blobStoreFuerSchluessel(s) as keyof typeof stores];
        return {
            art: 'blobs',
            async lese<T>(s: string) {
                pruefeSchluessel(s);
                const store = storeFuer(s);
                return mitLog('lesen', s, async () => ((await store.get(s, { type: 'json' })) as T | null) ?? null);
            },
            async schreibe(s, wert) {
                pruefeSchluessel(s);
                const store = storeFuer(s);
                await mitLog('schreiben', s, () => store.setJSON(s, wert));
            },
            async loesche(s) {
                pruefeSchluessel(s);
                const store = storeFuer(s);
                await mitLog('löschen', s, () => store.delete(s));
            },
            async liste(praefix) {
                const store = stores[blobStoreFuerPraefix(praefix) as keyof typeof stores];
                const { blobs } = await mitLog('auflisten', praefix, () => store.list({ prefix: praefix }));
                return blobs.map((b) => b.key);
            },
            // bedingtes Schreiben über das ETag (onlyIfMatch/onlyIfNew), siehe Kopf
            async aendereAtomar<T, R>(s: string, f: (alt: T | null) => AtomarSchritt<T, R>): Promise<R> {
                pruefeSchluessel(s);
                const store = storeFuer(s);
                for (let versuch = 1; versuch <= ATOMAR_VERSUCHE; versuch++) {
                    const alt = await mitLog('lesen', s, () => store.getWithMetadata(s, { type: 'json', consistency: 'strong' }));
                    const schritt = f((alt?.data ?? null) as T | null);
                    if (istAbbruch(schritt)) return schritt.abbruch;
                    if (alt && !alt.etag) {
                        // ohne ETag wäre das Schreiben unbedingt — lieber Fehler als ein überholter Zähler
                        await mitLog('atomar', s, async () => {
                            throw new Error('Eintrag ohne ETag');
                        });
                    }
                    const res = await mitLog('schreiben', s, () =>
                        store.setJSON(s, schritt.wert, alt ? { onlyIfMatch: alt.etag as string } : { onlyIfNew: true }),
                    );
                    if (res.modified) return schritt.ergebnis;
                    if (versuch < ATOMAR_VERSUCHE) await warte(15 + Math.random() * 45);
                }
                return mitLog('atomar', s, async (): Promise<R> => {
                    throw new Error(`Konflikt nach ${ATOMAR_VERSUCHE} Versuchen`);
                });
            },
        };
    } catch {
        // MissingBlobsEnvironmentError: lokal ohne Netlify → Datei-Rückfall (auf Netlify: siehe speicher())
        return null;
    }
}

/** Datei schreiben über eine Zwischendatei (eindeutiger Name); unter Windows bei EPERM/EBUSY/EACCES kurz wiederholen. */
async function schreibeDatei(ziel: string, wert: unknown): Promise<void> {
    await fs.mkdir(path.dirname(ziel), { recursive: true });
    const tmp = `${ziel}.${process.pid}.${Date.now()}.${randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(wert), 'utf8');
    for (let i = 0; ; i++) {
        try {
            await fs.rename(tmp, ziel);
            return;
        } catch (e) {
            const code = (e as NodeJS.ErrnoException).code;
            if (i >= 20 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) {
                await fs.rm(tmp, { force: true }).catch(() => undefined);
                throw e;
            }
            await warte(5 + i * 5);
        }
    }
}

/** Sperrdatei `<ziel>.lock` (exklusiv mit 'wx'); verwaiste Sperren (> SPERRE_VERWAIST_MS) werden entfernt; Freigabe im `finally`. */
async function mitSperrdatei<R>(ziel: string, f: () => Promise<R>): Promise<R> {
    const sperre = `${ziel}.lock`;
    await fs.mkdir(path.dirname(ziel), { recursive: true });
    const start = Date.now();
    for (;;) {
        try {
            const h = await fs.open(sperre, 'wx');
            await h.close();
            break;
        } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
            try {
                const st = await fs.stat(sperre);
                if (Date.now() - st.mtimeMs > SPERRE_VERWAIST_MS) {
                    await fs.rm(sperre, { force: true });
                    continue;
                }
            } catch {
                // Sperre inzwischen freigegeben → sofort erneut versuchen
                continue;
            }
            if (Date.now() - start > SPERRE_WARTEN_MAX_MS) throw new Error('Sperre des Datei-Speichers nicht erhalten');
            await warte(5 + Math.random() * 20);
        }
    }
    try {
        return await f();
    } finally {
        await fs.rm(sperre, { force: true }).catch(() => undefined);
    }
}

/** Warteschlange je Datei im selben Prozess (vor der Sperrdatei). */
const reihen = new Map<string, Promise<unknown>>();

function inReihe<R>(ziel: string, f: () => Promise<R>): Promise<R> {
    const vorher = reihen.get(ziel) ?? Promise.resolve();
    const lauf = vorher.then(f, f);
    const ende = lauf.then(
        () => undefined,
        () => undefined,
    );
    reihen.set(ziel, ende);
    void ende.then(() => {
        if (reihen.get(ziel) === ende) reihen.delete(ziel);
    });
    return lauf;
}

function dateiSpeicher(): Speicher {
    // DEMO_STORE_DIR: eigener Ordner (z. B. für isolierte Tests neben einem laufenden Dev-Server)
    const basis = process.env.DEMO_STORE_DIR ? path.resolve(process.env.DEMO_STORE_DIR) : path.join(process.cwd(), '.demo-store');
    const datei = (s: string) => path.join(basis, ...s.split('/')) + '.json';
    return {
        art: 'datei',
        async lese<T>(s: string) {
            pruefeSchluessel(s);
            try {
                return JSON.parse(await fs.readFile(datei(s), 'utf8')) as T;
            } catch {
                return null;
            }
        },
        async schreibe(s, wert) {
            pruefeSchluessel(s);
            await schreibeDatei(datei(s), wert);
        },
        // Sperrdatei je Schlüssel + Warteschlange im Prozess, siehe Kopf
        async aendereAtomar<T, R>(s: string, f: (alt: T | null) => AtomarSchritt<T, R>): Promise<R> {
            pruefeSchluessel(s);
            const ziel = datei(s);
            return inReihe(ziel, () =>
                mitSperrdatei(ziel, async () => {
                    let alt: T | null = null;
                    try {
                        alt = JSON.parse(await fs.readFile(ziel, 'utf8')) as T;
                    } catch {
                        alt = null;
                    }
                    const schritt = f(alt);
                    if (istAbbruch(schritt)) return schritt.abbruch;
                    await schreibeDatei(ziel, schritt.wert);
                    return schritt.ergebnis;
                }),
            );
        },
        async loesche(s) {
            pruefeSchluessel(s);
            await fs.rm(datei(s), { force: true });
        },
        async liste(praefix) {
            const aus: string[] = [];
            const start = path.join(basis, ...praefix.split('/').filter(Boolean));
            const lauf = async (ordner: string) => {
                let eintraege: import('node:fs').Dirent[];
                try {
                    eintraege = await fs.readdir(ordner, { withFileTypes: true });
                } catch {
                    return;
                }
                for (const e of eintraege) {
                    const voll = path.join(ordner, e.name);
                    if (e.isDirectory()) await lauf(voll);
                    else if (e.name.endsWith('.json')) {
                        aus.push(path.relative(basis, voll).split(path.sep).join('/').replace(/\.json$/, ''));
                    }
                }
            };
            await lauf(start);
            return aus.filter((k) => k.startsWith(praefix)).sort();
        },
    };
}

let dateiInstanz: Speicher | null = null;

/**
 * Speicher für DIESE Anfrage.
 *
 * AUFTRAG-102: Der Blobs-Store wird bei jedem Zugriff neu aus dem Kontext der
 * laufenden Anfrage gebaut und NICHT über Anfragen hinweg zwischengespeichert:
 * `getStore()` übernimmt Token und Edge-Adressen aus `globalThis.netlifyBlobsContext`,
 * den die Netlify-Laufzeit je Aufruf setzt. Ein Modul-Singleton behält in einer
 * warmen Function den Kontext eines früheren Aufrufs; auf dem Branch-Deploy lieferten
 * die Routen mit Speicherzugriff (Scan, Profil, Auftrag, Logo aus dem Scan) zeitweise
 * HTTP 500 ohne Text, im Wechsel mit Erfolgen (gemessen 26.10.2026,
 * auftraege/ergebnisse/A102-messung.md).
 * Nur der lokale Datei-Rückfall bleibt ein Singleton. Das gilt für beide Blobs-Stores (`demo` und
 * `onecall-orders-ia-v3`): beide werden je Aufruf neu gebaut; scheitert einer, gibt es keinen Blobs-Speicher.
 *
 * Fail-closed: Auf Netlify (auch im Zweifel, siehe laufzeit.ts) gibt es keinen Datei-Rückfall — ein
 * Dateisystem pro Function-Instanz würde Limits und Aufträge still je Instanz zählen. Ohne Blobs
 * wirft der Aufruf; die Routen antworten dann mit 500 statt ungeschützt weiterzulaufen.
 */
export function speicher(): Speicher {
    const blobs = blobSpeicher();
    if (blobs) return blobs;
    if (aufNetlifyLaufzeit()) {
        console.error('[demo/speicher] Blobs auf Netlify nicht verfügbar – kein Datei-Rückfall');
        throw new Error('Speicher nicht verfügbar');
    }
    if (!dateiInstanz) dateiInstanz = dateiSpeicher();
    return dateiInstanz;
}

/** Liest einen Eintrag und behandelt abgelaufene als nicht vorhanden (und löscht sie). */
export async function leseGueltig<T extends { ablauf: number }>(schluessel: string): Promise<T | null> {
    const wert = await speicher().lese<T>(schluessel);
    if (!wert) return null;
    if (typeof wert.ablauf === 'number' && wert.ablauf < Date.now()) {
        await speicher().loesche(schluessel).catch(() => undefined);
        return null;
    }
    return wert;
}

const AUFRAEUMEN_ALLE_MS = 30 * 60 * 1000;

/** Löscht abgelaufene Scans/Aufträge/Zähler — höchstens alle 30 Minuten. Liefert true, wenn aufgeräumt wurde. */
export async function aufraeumenGelegentlich(): Promise<boolean> {
    const s = speicher();
    const meta = await s.lese<{ zeit: number }>('meta/aufgeraeumt');
    if (meta && Date.now() - meta.zeit < AUFRAEUMEN_ALLE_MS) return false;
    await s.schreibe('meta/aufgeraeumt', { zeit: Date.now() });
    const jetzt = Date.now();
    for (const praefix of ['scan/', 'auftrag/', 'limit/', 'handelsregister/']) {
        const schluessel = await s.liste(praefix);
        for (const k of schluessel.slice(0, 500)) {
            const wert = await s.lese<{ ablauf?: number }>(k);
            if (!wert || (typeof wert.ablauf === 'number' && wert.ablauf < jetzt)) await s.loesche(k).catch(() => undefined);
        }
    }
    return true;
}
