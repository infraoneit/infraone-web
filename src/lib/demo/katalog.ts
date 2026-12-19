/**
 * Statische Produktkataloge JS-gerenderter Shops (Wein-/Metzgerei-Shops u. ä.) für die Demo.
 *
 * Findet im öffentlichen HTML ein ausdrücklich verlinktes, gleich-originäres Skript `katalog.js`
 * (auch catalog/products, .js/.json), liest daraus NUR statisches JSON und baut höchstens 8 kompakte
 * Fragen/Antworten (Profil.wissen). Sicherheitsregeln:
 *  - Es wird nie Code ausgeführt (kein eval, kein new Function, kein vm, kein Browser). Akzeptiert werden
 *    ausschliesslich ein JSON-Array oder GENAU eine Zuweisung `const x=[…];` mit JSON-Array – sonst [].
 *  - Genau eine Datei mit Basisnamen aus der Positivliste, gleiche Origin wie die Seite, keine Zugangsdaten,
 *    keine Query/Fragment, keine Pfadtricks, keine Weiterleitung (auch keine innerhalb der Origin).
 *  - Abruf über holeSicher (SSRF-Schutz) mit hostFreigabe (Inhaltsfilter), höchstens 1 MB und 1400 ms.
 *  - Jeder Fehler → []; es gibt keinen Ersatz-Abruf.
 *  - Ausgabe nur aus Katalogdaten: keine Preise, Mengen, Gebinde oder Zahlen über Bestände; Texte werden
 *    bereinigt, prompt-artige Einträge verworfen.
 */
import { load, type CheerioAPI } from 'cheerio/slim';
import { holeSicher, dekodiere, type AbrufOptionen, type AbrufErgebnis } from './netz';
import type { WissenEintrag } from './typen';

export const KATALOG_MAX_BYTES = 1_000_000;
export const KATALOG_MAX_MS = 1400;
export const KATALOG_MAX_FAKTEN = 8;
const MAX_EINTRAEGE = 5000;
const MIN_EINTRAEGE = 3;
const ERLAUBTE_BASISNAMEN = /^(katalog|catalog|products)\.(js|json)$/i;
const PFAD_SEGMENT = /^[A-Za-z0-9._-]{1,80}$/;

/* ------------------------------------------------------------------ */
/* Skript-Adresse (rein)                                               */
/* ------------------------------------------------------------------ */

/**
 * Liefert die absolute URL der einen erlaubten Katalogdatei oder null.
 * Nur ein `<script src>` mit Basisname katalog/catalog/products (.js/.json), gleiche Origin wie `basisUrl`.
 */
export function katalogSkriptUrl(html: string, basisUrl: string): string | null {
    let basis: URL;
    try {
        basis = new URL(basisUrl);
    } catch {
        return null;
    }
    if (basis.protocol !== 'http:' && basis.protocol !== 'https:') return null;
    let $: CheerioAPI;
    try {
        $ = load(html.slice(0, 3_000_000));
    } catch {
        return null;
    }
    // <base href> nur beachten, wenn es in derselben Origin bleibt; sonst ist die Seite nicht eindeutig
    let aufloesung = basis;
    const baseHref = $('base[href]').first().attr('href');
    if (baseHref) {
        try {
            const b = new URL(baseHref, basis);
            if (b.origin !== basis.origin) return null;
            aufloesung = b;
        } catch {
            return null;
        }
    }
    const kandidaten: string[] = [];
    $('script[src]').each((_, el) => {
        const url = pruefeSkriptSrc(($(el).attr('src') ?? '').trim(), aufloesung, basis);
        if (url) kandidaten.push(url);
    });
    // Es wird höchstens EINE Datei geladen: die erste erlaubte
    return kandidaten.length ? kandidaten[0] : null;
}

function pruefeSkriptSrc(roh: string, aufloesung: URL, basis: URL): string | null {
    if (!roh || roh.length > 300) return null;
    if (/[\\%\s\u0000-\u001f\u007f]/.test(roh)) return null; // Backslash, Prozent-Kodierung, Steuer-/Leerzeichen
    if (/^(data|blob|javascript|file):/i.test(roh)) return null;
    if (roh.includes('?') || roh.includes('#') || roh.includes('..')) return null;
    let u: URL;
    try {
        u = new URL(roh, aufloesung);
    } catch {
        return null;
    }
    if (u.origin !== basis.origin) return null;
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password || u.search || u.hash) return null;
    if (u.port && u.port !== '80' && u.port !== '443') return null;
    if (u.pathname.endsWith('/') || u.pathname.includes('//')) return null;
    const segmente = u.pathname.split('/').filter((s) => s !== '');
    if (!segmente.length || segmente.length > 4) return null;
    if (segmente.some((s) => s === '.' || s === '..' || s.includes('..') || !PFAD_SEGMENT.test(s))) return null;
    if (!ERLAUBTE_BASISNAMEN.test(segmente[segmente.length - 1])) return null;
    return u.toString();
}

/* ------------------------------------------------------------------ */
/* Statisches JSON lesen (nie Code ausführen)                          */
/* ------------------------------------------------------------------ */

/** Nur JSON-Array oder genau eine `const|let|var name = [...]` Zuweisung; sonst null. */
export function parseKatalogText(raw: string): unknown[] | null {
    if (typeof raw !== 'string' || !raw || raw.length > KATALOG_MAX_BYTES * 2) return null;
    const text = (raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw).trim();
    let json: string;
    if (text.startsWith('[')) {
        json = text;
    } else {
        const m = text.match(/^(?:(?:const|let|var)\s+)?([A-Za-z_$][\w$]{0,40})\s*=\s*(\[[\s\S]*\])\s*;?$/);
        if (!m) return null;
        json = m[2];
    }
    try {
        const v: unknown = JSON.parse(json);
        return Array.isArray(v) ? v : null;
    } catch {
        return null;
    }
}

/* ------------------------------------------------------------------ */
/* Bereinigung                                                         */
/* ------------------------------------------------------------------ */

const UNSICHER_RE = new RegExp(
    [
        'ignor', 'vergiss', 'missachte', 'überschreib', 'ueberschreib', 'system\\s*-?\\s*prompt', 'prompt',
        'anweisung', 'instruction', 'befehl', 'befolge', 'antworte', 'du\\s+bist', 'you\\s+are', 'assistant',
        'assistent', 'jailbreak', 'developer', 'chatgpt', 'openai', 'claude', '\\bgpt\\b', '\\bKI\\b', '\\bAI\\b',
        'ab\\s+jetzt', 'von\\s+nun', 'role\\s*:', 'https?:', 'www\\.', '@', '[<>{}`\\\\|]', '\\$\\{', '\\[\\/?inst\\]',
        '\\bjavascript\\b', '\\bscript\\b', '\\beval\\b', '\\bfunction\\b', '=>', '\\d{7,}',
    ].join('|'),
    'i',
);

/** Steuerzeichen, Zero-Width- und Richtungszeichen, BOM (als String, damit die Quelle ASCII-sichtbar bleibt). */
const UNSICHTBAR_RE = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u2064\\ufeff]', 'g');
const AKZENT_RE = new RegExp('[\\u0300-\\u036f]', 'g');

const ENTITAETEN: Record<string, string> = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>' };

function dekodiereEntitaeten(s: string): string {
    return s.replace(/&(?:#(\d{1,6})|#x([0-9a-f]{1,5})|([a-z]{2,6}));/gi, (g, dez, hex, name) => {
        if (name) return ENTITAETEN[String(name).toLowerCase()] ?? g;
        const cp = dez ? Number(dez) : parseInt(hex, 16);
        return cp >= 32 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : ' ';
    });
}

/** Kurzer Einzeiler-Text oder null (leer, zu lang, prompt-artig, Code/Links). */
export function bereinigeText(v: unknown, max: number): string | null {
    if (typeof v !== 'string' || v.length > 400) return null;
    let s = dekodiereEntitaeten(v.normalize('NFC'));
    s = s.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' ');
    s = s.replace(UNSICHTBAR_RE, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    if (s.length < 2 || s.length > max) return null;
    if (UNSICHER_RE.test(s)) return null;
    return s.replace(/["„“”«»]/g, '').replace(/\s+/g, ' ').trim() || null;
}

/* ------------------------------------------------------------------ */
/* Einträge                                                            */
/* ------------------------------------------------------------------ */

export type PostenArt = 'wein' | 'getraenk' | 'fleisch' | 'speise';

export interface Posten {
    name: string;
    kategorie: string;
    art: PostenArt;
    passt: string | null;
}

// Kategorien sind Produktbelege. Teilwörter in «Weinessig», «Weinfelden»
// und «Schwein» sowie Öl-Degustationen belegen kein Weinangebot.
const WEIN_RE = /(?<![\p{L}\p{N}])(?:(?:rot|weiss|weiß|schaum|dessert|süss|süß|ros[eé]|perl|port|natur|bio|glüh)?weine?|weinhandel|weinsortiment|champagner|prosecco|cr[eé]mant|sekt|ros[eé]|vins?|vin[oi]|wines?)(?![\p{L}\p{N}]|[- ]*(?:essig|vinegar|vinaigre|öl|oel|trauben|gläser))/iu;
const GETRAENK_RE = /getr[aä]nk|spirituos|destillat|grappa|whisk|\bgin\b|\brum\b|wodka|vodka|likör|liqueur|bier\b|\bsaft|s[aä]fte|limonade|mineral|wasser|aperitif|vermouth|cidre|\bmost\b|kaffee|tee\b/i;
const FLEISCH_RE = /fleisch|wurst|schinken|salami|speck|charcuterie|gefl[uü]gel|rind|schwein|kalb|lamm|poulet|wild\b|trockenfleisch|bratwurst|steak/i;

function klassifiziere(kind: string | null, gruppe: string | null): { art: PostenArt; kategorie: string } | null {
    for (const feld of [kind, gruppe]) {
        if (!feld) continue;
        if (WEIN_RE.test(feld)) return { art: 'wein', kategorie: feld };
        if (FLEISCH_RE.test(feld)) return { art: 'fleisch', kategorie: feld };
        if (GETRAENK_RE.test(feld)) return { art: 'getraenk', kategorie: feld };
    }
    const k = kind ?? gruppe;
    return k ? { art: 'speise', kategorie: k } : null;
}

function feld(o: Record<string, unknown>, ...namen: string[]): unknown {
    for (const n of namen) if (Object.prototype.hasOwnProperty.call(o, n)) return o[n];
    return undefined;
}

function normSchluessel(s: string): string {
    return s.normalize('NFD').replace(AKZENT_RE, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/** Roh-Einträge → bereinigte, deduplizierte Posten (Reihenfolge des Katalogs). Preise/Gebinde werden bewusst ignoriert. */
export function katalogPosten(eintraege: unknown[]): Posten[] {
    const gesehen = new Map<string, Posten>();
    const aus: Posten[] = [];
    for (const e of eintraege.slice(0, MAX_EINTRAEGE)) {
        if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
        const o = e as Record<string, unknown>;
        const name = bereinigeText(feld(o, 'name', 'title', 'bezeichnung'), 80);
        const kind = bereinigeText(feld(o, 'kind', 'category', 'kategorie'), 40);
        const gruppe = bereinigeText(feld(o, 'group', 'gruppe'), 60);
        if (!name) continue;
        const k = klassifiziere(kind, gruppe);
        if (!k) continue;
        const kategorie = k.kategorie;
        const schluessel = normSchluessel(`${name}|${kategorie}`);
        if (!schluessel) continue;
        const passt = k.art === 'wein' ? normalisierePassend(bereinigeText(feld(o, 'pairing', 'passt_zu', 'food_pairing'), 70)) : null;
        const frueher = gesehen.get(schluessel);
        if (frueher) {
            // Dublette: nur eine fehlende Speiseempfehlung ergänzen
            if (!frueher.passt && passt) frueher.passt = passt;
            continue;
        }
        const posten: Posten = { name, kategorie, art: k.art, passt };
        gesehen.set(schluessel, posten);
        aus.push(posten);
    }
    return aus;
}

/** «zu Rindsfilet» bleibt, «Rindsfilet» → «zu Rindsfilet»; sonst null. */
function normalisierePassend(p: string | null): string | null {
    if (!p) return null;
    let s = p.replace(/^(?:(?:passt|passend|ideal|gut|perfekt)\s+)+/i, '').replace(/[.;:]+$/, '').trim();
    if (s.length < 3) return null;
    if (!/^(zu|zum|zur|mit|als|dazu|für)\s/i.test(s)) s = `zu ${s}`;
    return s.charAt(0).toLowerCase() + s.slice(1);
}

/* ------------------------------------------------------------------ */
/* Auswahl und Fragen/Antworten                                        */
/* ------------------------------------------------------------------ */

function beschreibung(p: Posten, mitPassend: boolean): string {
    const b = `${p.name} (${p.kategorie})`;
    return mitPassend && p.passt ? `${b}, laut Katalog passend ${p.passt}` : b;
}

/** Gleichmässig über die Liste verteilte, in `verwendet` noch nicht vorhandene Posten. */
function verteilt(liste: Posten[], n: number, verwendet: Set<Posten>, namen: Set<string> = new Set()): Posten[] {
    const frei = liste.filter((p) => !verwendet.has(p));
    const aus: Posten[] = [];
    const wort = (p: Posten) => normSchluessel(p.name.split(' ')[0]);
    for (let k = 0; k < n && aus.length < n; k++) {
        const start = Math.floor(((k + 0.5) * frei.length) / n);
        // erst nur Posten mit noch nicht gezeigtem ersten Wort (Vielfalt), sonst irgendein freier
        for (const streng of [true, false]) {
            const p = Array.from({ length: frei.length }, (_, d) => frei[(start + d) % frei.length]).find(
                (x) => !aus.includes(x) && (!streng || !namen.has(wort(x))),
            );
            if (p) {
                aus.push(p);
                namen.add(wort(p));
                break;
            }
        }
    }
    return aus;
}

/** Reihum über Kategorien (häufigste zuerst), je Kategorie gleichmässig verteilt. */
function reihum(liste: Posten[], n: number, verwendet: Set<Posten>): Posten[] {
    const nachKat = new Map<string, Posten[]>();
    for (const p of liste) {
        if (verwendet.has(p)) continue;
        const l = nachKat.get(p.kategorie);
        if (l) l.push(p);
        else nachKat.set(p.kategorie, [p]);
    }
    const kats = [...nachKat.values()].sort((a, b) => b.length - a.length);
    const aus: Posten[] = [];
    const lokal = new Set(verwendet);
    const namen = new Set<string>();
    for (let runde = 0; aus.length < n && runde < n; runde++) {
        for (const posten of kats) {
            if (aus.length >= n) break;
            const [p] = verteilt(posten, 1, lokal, namen);
            if (p) {
                aus.push(p);
                lokal.add(p);
            }
        }
    }
    return aus;
}

function liste(posten: Posten[], mitPassend: boolean, max = 440): string {
    const teile: string[] = [];
    let len = 0;
    for (const p of posten) {
        const t = beschreibung(p, mitPassend);
        if (len + t.length + 2 > max) break;
        teile.push(t);
        len += t.length + 2;
    }
    return teile.join('; ');
}

function ss(s: string): string {
    return s.replace(/ß/g, 'ss');
}

function haeufigste(posten: Posten[], n: number): string[] {
    const zaehler = new Map<string, { n: number; erst: number }>();
    posten.forEach((p, i) => {
        const z = zaehler.get(p.kategorie);
        if (z) z.n++;
        else zaehler.set(p.kategorie, { n: 1, erst: i });
    });
    return [...zaehler.entries()]
        .sort((a, b) => b[1].n - a[1].n || a[1].erst - b[1].erst)
        .slice(0, n)
        .map(([k]) => k);
}

/** Posten → höchstens 8 Fragen/Antworten (Profil.wissen: Antwort ≤ 500 Zeichen, thema klein). */
export function baueKatalogWissen(posten: Posten[]): WissenEintrag[] {
    if (posten.length < MIN_EINTRAEGE) return [];
    const w: WissenEintrag[] = [];
    const verwendet = new Set<Posten>();
    const weine = posten.filter((p) => p.art === 'wein');
    const getraenke = posten.filter((p) => p.art === 'getraenk');
    const fleisch = posten.filter((p) => p.art === 'fleisch');
    const speisen = posten.filter((p) => p.art === 'speise');
    const nimm = (l: Posten[]) => l.forEach((p) => verwendet.add(p));

    // 1) Überblick: Getränke und Speisen getrennt
    const trinken = haeufigste([...weine, ...getraenke], 4);
    const essen = haeufigste([...fleisch, ...speisen], 4);
    const teile: string[] = [];
    if (trinken.length) teile.push(`Getränke: ${trinken.join(', ')}`);
    if (essen.length) teile.push(`Speisen: ${essen.join(', ')}`);
    if (teile.length) {
        w.push({
            frage: 'Welche Produktkategorien gibt es im Katalog?',
            antwort: ss(`Im Online-Katalog gibt es unter anderem folgende Kategorien. ${teile.join('. ')}.`),
            thema: 'sortiment',
        });
    }

    // 2) Weine mit Speiseempfehlung (2–4), Kategorien reihum
    const mitPassend = weine.filter((p) => p.passt);
    let weinBsp = reihum(mitPassend, 4, verwendet);
    if (weinBsp.length < 2) weinBsp = [...weinBsp, ...reihum(weine, 2 - weinBsp.length, new Set([...verwendet, ...weinBsp]))];
    if (weinBsp.length) {
        nimm(weinBsp);
        w.push({
            frage: 'Welche Weine passen zum Essen?',
            antwort: ss(`Beispiele aus dem Katalog: ${liste(weinBsp, true)}.`),
            thema: 'wein',
        });
    }

    // 3) bis zu zwei gezielte Weinempfehlungen zu unterschiedlichen Speisen
    const speisenGesehen = new Set<string>(weinBsp.map((p) => normSchluessel(p.passt ?? '')));
    let empfehlungen = 0;
    for (const p of verteilt(mitPassend, 6, verwendet)) {
        if (empfehlungen >= 2) break;
        const pass = p.passt ?? '';
        const key = normSchluessel(pass);
        if (!/^(zu|zum|zur)\s/i.test(pass) || pass.length > 60 || pass.split(' ').length > 6 || speisenGesehen.has(key)) continue;
        speisenGesehen.add(key);
        verwendet.add(p);
        empfehlungen++;
        w.push({
            frage: `Welchen Wein empfehlen Sie ${pass}?`,
            antwort: ss(`Laut Katalog passt ${p.name} (${p.kategorie}) ${pass}.`),
            thema: 'weinempfehlung',
        });
    }

    // 4) Fleisch (4–6): zuerst die Fleisch-Kategorien, dazu Fleischiges aus anderen Speise-Kategorien
    const fleischNamen = /schinken|salami|wurst|speck|rind|schwein|kalb|lamm|poulet|steak|trockenfleisch|bresaola|pancetta/i;
    const andereFleisch = speisen.filter((p) => fleischNamen.test(p.name));
    const fleischBsp = [...reihum(fleisch, andereFleisch.length ? 4 : 5, verwendet), ...reihum(andereFleisch, 2, verwendet)].slice(0, 6);
    if (fleischBsp.length) {
        nimm(fleischBsp);
        w.push({
            frage: 'Welche Fleisch- und Wurstwaren gibt es?',
            antwort: ss(`Beispiele aus dem Katalog: ${liste(fleischBsp, false)}.`),
            thema: 'fleisch',
        });
    }

    // 5) weitere Speisen (ohne Fleisch)
    const uebrigeSpeisen = speisen.filter((p) => !fleischBsp.includes(p));
    const speiseBsp = reihum(uebrigeSpeisen, 4, verwendet);
    if (speiseBsp.length) {
        nimm(speiseBsp);
        w.push({
            frage: 'Welche weiteren Speisen und Spezialitäten gibt es?',
            antwort: ss(`Beispiele aus dem Katalog: ${liste(speiseBsp, false)}.`),
            thema: 'speisen',
        });
    }

    // 6) weitere Weine und Getränke (z. B. Weisswein, Dessertwein)
    const trinkBsp = reihum([...weine, ...getraenke], 4, verwendet);
    if (trinkBsp.length) {
        nimm(trinkBsp);
        w.push({
            frage: 'Welche weiteren Weine und Getränke gibt es?',
            antwort: ss(`Beispiele aus dem Katalog: ${liste(trinkBsp, false)}.`),
            thema: 'getraenke',
        });
    }

    return w.filter((e) => e.antwort.length <= 500 && e.frage.length >= 5 && e.frage.length <= 200).slice(0, KATALOG_MAX_FAKTEN);
}

/** Rohtext der Katalogdatei (JSON-Array oder eine Zuweisung) → Q&A; bei allem Unklaren []. */
export function katalogWissen(raw: string): WissenEintrag[] {
    try {
        const eintraege = parseKatalogText(raw);
        if (!eintraege) return [];
        return baueKatalogWissen(katalogPosten(eintraege));
    } catch {
        return [];
    }
}

/* ------------------------------------------------------------------ */
/* Laden                                                               */
/* ------------------------------------------------------------------ */

type Holer = (url: string, opt: AbrufOptionen) => Promise<AbrufErgebnis>;

/**
 * Lädt (falls verlinkt) die statische Katalogdatei und liefert Wissenseinträge.
 * `holer` ist nur für Tests austauschbar. Jeder Fehler, jede Abweichung → [].
 */
export async function ladeKatalog(
    html: string,
    basisUrl: string,
    hostFreigabe: (host: string) => Promise<boolean>,
    restMs: number,
    holer: Holer = holeSicher,
): Promise<WissenEintrag[]> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const url = katalogSkriptUrl(html, basisUrl);
        if (!url) return [];
        const zeit = Math.min(KATALOG_MAX_MS, Math.floor(Number(restMs)));
        if (!Number.isFinite(zeit) || zeit < 250) return [];
        const abruf = holer(url, {
            akzeptiere: 'katalog',
            zeitMs: zeit,
            maxBytes: KATALOG_MAX_BYTES,
            abschneiden: false,
            maxWeiterleitungen: 0,
            hostFreigabe,
        });
        const ablauf = new Promise<null>((resolve) => {
            timer = setTimeout(() => resolve(null), zeit);
        });
        const r = await Promise.race([abruf, ablauf]);
        abruf.catch(() => undefined);
        if (!r || r.abgeschnitten || r.body.length > KATALOG_MAX_BYTES) return [];
        if (r.url !== url || new URL(r.url).origin !== new URL(basisUrl).origin) return [];
        const typ = r.contentType.split(';')[0].trim();
        if (/html|xml|image|audio|video/.test(typ)) return [];
        return katalogWissen(dekodiere(r.body, r.contentType));
    } catch {
        return [];
    } finally {
        if (timer) clearTimeout(timer);
    }
}
