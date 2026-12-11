// Inhalt vorher/nachher vergleichen: Geht beim Umbau der Handy-Ansicht Text, ein Link oder ein Google-Signal verloren?
// [11.12.2026] S2027 Handy-Ansicht. Pflichtenheft Abschnitt 8: organischen Verkehr schützen. Geprüft wird das HTML,
// das der Server ausliefert (ohne JavaScript), also genau das, was Suchmaschinen und KI-Crawler zuerst lesen.
//
// Aufruf (gegen einen laufenden Server):
//   node scripts/inhalt-vergleich.mjs erfassen    <basis-url> <datei.json> [--pfade=/,/it-support]
//   node scripts/inhalt-vergleich.mjs vergleichen <basis-url> <datei.json> [--pfade=...] [--zuwachs=8]
// Ohne --pfade: alle Adressen aus der Sitemap. «vergleichen» endet mit Fehlercode, wenn etwas verloren ging.
// --zuwachs: ab wie viel Prozent mehr Wörtern eine Seite als «Verdacht auf doppelten Inhalt» gemeldet wird.
import { readFileSync, writeFileSync } from 'node:fs';

const [MODUS, BASIS, DATEI, ...rest] = process.argv.slice(2);
if (!['erfassen', 'vergleichen'].includes(MODUS) || !BASIS || !DATEI) {
    console.error('Aufruf: node scripts/inhalt-vergleich.mjs erfassen|vergleichen <basis-url> <datei.json> [--pfade=...]');
    process.exit(2);
}
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const ZUWACHS = parseFloat(opt.zuwachs ?? '8');

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', middot: '·', rarr: '→', ndash: '–', mdash: '—', hellip: '…', shy: '' };
function entitaeten(s) {
    return s
        .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
        .replace(/&([a-z]+);/gi, (m, n) => (n in ENT ? ENT[n] : m));
}
const ohneTags = (s) => entitaeten(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function zerlegen(html) {
    const attribut = (tag, name) => {
        const m = tag.match(new RegExp(`\\b${name}=("([^"]*)"|'([^']*)')`, 'i'));
        return m ? entitaeten(m[2] ?? m[3] ?? '') : null;
    };
    const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
    const meta = (name) => {
        const t = metas.find((x) => attribut(x, 'name') === name || attribut(x, 'property') === name);
        return t ? attribut(t, 'content') : null;
    };
    const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).find((x) => attribut(x, 'rel') === 'canonical');
    const jsonld = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
        .map((m) => {
            try {
                return JSON.stringify(JSON.parse(m[1]));
            } catch {
                return m[1].trim();
            }
        })
        .sort();
    const koerper = html
        .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
        .replace(/<template\b[\s\S]*?<\/template>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<head\b[\s\S]*?<\/head>/i, ' ');
    const ueberschriften = [...koerper.matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => `${m[1].toLowerCase()}: ${ohneTags(m[2])}`);
    const links = {};
    for (const m of koerper.matchAll(/<a\b[^>]*>/gi)) {
        const h = attribut(m[0], 'href');
        if (h) links[h] = (links[h] || 0) + 1;
    }
    const woerter = {};
    for (const w of ohneTags(koerper).split(' ')) {
        const k = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
        if (k) woerter[k] = (woerter[k] || 0) + 1;
    }
    const titel = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
    return {
        titel: titel ? ohneTags(titel) : null,
        beschreibung: meta('description'),
        robots: meta('robots'),
        canonical: canonicalTag ? attribut(canonicalTag, 'href') : null,
        ogTitel: meta('og:title'),
        jsonld,
        ueberschriften,
        links,
        woerter,
        wortzahl: Object.values(woerter).reduce((a, b) => a + b, 0),
    };
}

async function pfadeLaden() {
    if (typeof opt.pfade === 'string') return opt.pfade.split(',').map((p) => p.trim()).filter(Boolean);
    const xml = await (await fetch(`${BASIS}/sitemap.xml`)).text();
    return [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, '') || '/'))];
}

async function erfassen(pfade) {
    const stand = {};
    for (const pfad of pfade) {
        const antwort = await fetch(BASIS + pfad, { redirect: 'manual' });
        const html = await antwort.text();
        stand[pfad] = { status: antwort.status, ...zerlegen(html) };
    }
    return stand;
}

if (MODUS === 'erfassen') {
    const pfade = await pfadeLaden();
    const stand = await erfassen(pfade);
    writeFileSync(DATEI, JSON.stringify(stand));
    const summe = Object.values(stand).reduce((s, e) => s + e.wortzahl, 0);
    console.log(`${pfade.length} Seiten erfasst, ${summe} Wörter, gespeichert in ${DATEI}`);
    process.exit(0);
}

const vorher = JSON.parse(readFileSync(DATEI, 'utf8'));
const pfade = typeof opt.pfade === 'string' ? await pfadeLaden() : Object.keys(vorher);
const nachher = await erfassen(pfade);
let fehler = 0;
let hinweise = 0;
for (const pfad of pfade) {
    const a = vorher[pfad];
    const b = nachher[pfad];
    if (!a) {
        console.log(`NEU     ${pfad} (nicht im Vorher-Stand)`);
        continue;
    }
    const befunde = [];
    const warn = [];
    if (a.status !== b.status) befunde.push(`Status ${a.status} -> ${b.status}`);
    for (const feld of ['titel', 'beschreibung', 'robots', 'canonical', 'ogTitel']) {
        if (a[feld] !== b[feld]) befunde.push(`${feld}: «${a[feld]}» -> «${b[feld]}»`);
    }
    if (JSON.stringify(a.jsonld) !== JSON.stringify(b.jsonld)) befunde.push(`JSON-LD geändert (${a.jsonld.length} -> ${b.jsonld.length} Blöcke)`);
    const verloreneWoerter = Object.entries(a.woerter).filter(([w, n]) => (b.woerter[w] || 0) < n);
    if (verloreneWoerter.length) {
        const fehlt = verloreneWoerter.reduce((s, [w, n]) => s + n - (b.woerter[w] || 0), 0);
        befunde.push(`${fehlt} Wortvorkommen verloren, z. B. ${verloreneWoerter.slice(0, 12).map(([w, n]) => `${w} (${n}->${b.woerter[w] || 0})`).join(', ')}`);
    }
    const verloreneLinks = Object.entries(a.links).filter(([h]) => !(h in b.links));
    if (verloreneLinks.length) befunde.push(`${verloreneLinks.length} Linkziele verloren: ${verloreneLinks.slice(0, 8).map(([h]) => h).join(', ')}`);
    const hVorher = a.ueberschriften.filter((u) => /^h[12]:/.test(u));
    const hNachher = b.ueberschriften.filter((u) => /^h[12]:/.test(u));
    if (JSON.stringify(hVorher) !== JSON.stringify(hNachher)) {
        const weg = hVorher.filter((u) => !hNachher.includes(u));
        const neu = hNachher.filter((u) => !hVorher.includes(u));
        if (weg.length || neu.length) befunde.push(`h1/h2 geändert: weg [${weg.join(' | ')}], neu [${neu.join(' | ')}]`);
        else warn.push('Reihenfolge der h1/h2 geändert');
    }
    const h3Weg = a.ueberschriften.filter((u) => /^h3:/.test(u) && !b.ueberschriften.includes(u));
    if (h3Weg.length) warn.push(`${h3Weg.length} h3 nicht mehr als h3: ${h3Weg.slice(0, 5).join(' | ')}`);
    const zuwachs = a.wortzahl ? ((b.wortzahl - a.wortzahl) / a.wortzahl) * 100 : 0;
    if (zuwachs > ZUWACHS) warn.push(`Wortzahl +${zuwachs.toFixed(1)} % (${a.wortzahl} -> ${b.wortzahl}): Inhalt doppelt im HTML?`);
    const linkMehr = Object.entries(b.links).filter(([h, n]) => n > (a.links[h] || 0) + 1 && (a.links[h] || 0) > 0);
    if (linkMehr.length > 5) warn.push(`${linkMehr.length} Linkziele mehrfach häufiger als vorher (doppelte Blöcke?)`);
    if (befunde.length) fehler++;
    if (warn.length) hinweise++;
    const kopf = befunde.length ? 'VERLUST ' : warn.length ? 'HINWEIS ' : 'GLEICH  ';
    console.log(`${kopf}${pfad}  (${a.wortzahl} -> ${b.wortzahl} Wörter)`);
    for (const z of befunde) console.log(`          ! ${z}`);
    for (const z of warn) console.log(`          ? ${z}`);
}
console.log(`\n${pfade.length} Seiten verglichen: ${fehler} mit Verlust, ${hinweise} mit Hinweis.`);
process.exit(fehler ? 1 : 0);
