#!/usr/bin/env node
/**
 * central-sichtbarkeit-test.mjs: Passt die Website zum Schalter CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts)?
 *
 * [11.12.2026] Inhaberentscheid: «das infraone central soll noch nicht sichtbar sein auf der website, nicht löschen
 * aber einfach ausblenden.» Ein Schalter steuert alles. Dieser Test prüft beide Stände:
 *   Aus: InfraOne Central kommt in keiner ausgelieferten Seite vor (Text, Link, Menü, strukturierte Daten,
 *        Sitemap, llms-Dateien, Formulardefinition).
 *   Ein: alles wieder da wie in Commit c7a2010.
 *
 * Teil a) ohne Server:
 *   node scripts/central-sichtbarkeit-test.mjs
 *   Schalterstand lesen; Datenmodule (Angebot, Startseite, Firma, Navigation, Schema, KI-Prompt), Seitenliste der
 *   Sitemap, public/llms.txt, public/llms-full.txt und public/__forms.html passen zum Schalterstand; die
 *   zurückgestellten Blöcke in docs/central-zurueckgestellt.md passen wortgleich; jede Datei, deren Code Central
 *   nennt, hängt am Schalter.
 *
 * Teil b) zusätzlich gegen einen laufenden Build:
 *   node scripts/central-sichtbarkeit-test.mjs http://localhost:3030
 *   Alle Adressen der Sitemap plus Startseite, /produkte, /leistungen, /kontakt, /ai-information, /referenzen
 *   und die Maschinendateien abrufen und im ganzen HTML (Text, Meta, JSON-LD, eingebettete Daten) nach
 *   «InfraOne Central», «infraone-central», «Business OS» und dem Wort «Central» suchen.
 *   Aus: 0 Treffer ausser der begründeten AUSNAHMEN. Zeichenketten in JavaScript-Bündeln zählen nicht
 *   (die Bündel werden nicht abgerufen), das ausgelieferte HTML muss sauber sein.
 *
 * Node >= 22.18 (Type-Stripping). Ende mit Exit-Code 1, wenn eine Prüfung fehlschlägt.
 */
import { registerHooks } from 'node:module';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

process.removeAllListeners('warning');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
registerHooks({
    resolve(s, k, weiter) {
        let x = s;
        if (x.startsWith('@/')) x = pathToFileURL(path.join(ROOT, 'src', x.slice(2))).href;
        try {
            return weiter(x, k);
        } catch (e) {
            if ((x.startsWith('.') || x.startsWith('file:')) && !/\.[cm]?[jt]sx?$/.test(x)) return weiter(x + '.ts', k);
            throw e;
        }
    },
});
const lade = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const lies = (rel) => readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

let ok = 0;
let fehl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else fehl++;
    console.log(`${bedingung ? 'PASS' : 'FAIL'}  ${name}${detail ? ': ' + detail : ''}`);
}

const CENTRAL_PFAD = '/produkte/infraone-central';
/** Suchmuster (Auftrag: «InfraOne Central», «infraone-central», «Business OS» und das Wort «Central») */
const MUSTER = [
    ['InfraOne Central', /InfraOne[\s ]*(%20|\+|\\u0020)?Central/gi],
    ['infraone-central', /infraone-central/gi],
    ['Business OS', /Business[\s ]*(%20|\+|\\u0020)?OS\b/g],
    ['Central', /Central/g],
];
/** alle Treffer eines Textes: [{ muster, stelle, umfeld }] */
function treffer(text) {
    const liste = [];
    for (const [name, re] of MUSTER) {
        for (const m of text.matchAll(re)) {
            liste.push({ muster: name, stelle: m.index, umfeld: text.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60).replace(/\s+/g, ' ') });
        }
    }
    // Ein Treffer von «InfraOne Central» enthält auch «Central»: nur einmal zählen (der genauere Name gewinnt)
    const genau = liste.filter((t) => t.muster !== 'Central');
    return liste.filter((t) => t.muster !== 'Central' || !genau.some((g) => t.stelle >= g.stelle && t.stelle < g.stelle + 40));
}

/* ================================================================== */
/* a) ohne Server                                                       */
/* ================================================================== */
// [11.12.2026] S2027 gesamt: Unter Windows checkt Git die Datei mit CRLF aus (core.autocrlf), im Repository steht LF.
// Geprüft wird deshalb der Inhalt mit vereinheitlichten Zeilenenden, nicht die Arbeitskopie Byte für Byte.
const schalterQuelle = lies('src/lib/central-sichtbarkeit.ts').replace(/\r\n/g, '\n');
const { CENTRAL_SICHTBAR } = await lade('src/lib/central-sichtbarkeit.ts');
const AN = CENTRAL_SICHTBAR === true;
console.log(`INFO  Schalter CENTRAL_SICHTBAR = ${CENTRAL_SICHTBAR} (${AN ? 'Central sichtbar' : 'Central ausgeblendet'})`);
pruefe('a) Schalter-Datei: genau ein boolescher Schalter, Vorschau-Konstante, ohne BOM', /^export const CENTRAL_SICHTBAR = (true|false);$/m.test(schalterQuelle) && (schalterQuelle.match(/export const CENTRAL_SICHTBAR/g) ?? []).length === 1 && /^export const CENTRAL_SEITE_ERREICHBAR = CENTRAL_SICHTBAR \|\| process\.env\.CENTRAL_VORSCHAU === '1';$/m.test(schalterQuelle) && readFileSync(path.join(ROOT, 'src/lib/central-sichtbarkeit.ts'))[0] !== 0xef);

const angebot = await lade('src/lib/angebot.ts');
const startseite = await lade('src/lib/startseite.ts');
const firma = await lade('src/lib/firma.ts');
const ki = await lade('src/lib/mit-ki-entdecken.ts');
const nav = await lade('src/components/layout/navigation.ts');
const schema = await lade('src/lib/seo/angebot-schema.ts');
const liste = await lade('src/lib/seo/seitenliste.ts');

/** Was die Module an Seiten, Menü und Schema ausgeben (alles, was im HTML landen kann) */
const daten = {
    GESCHAEFTSFELDER: angebot.GESCHAEFTSFELDER,
    PRODUKTE: angebot.PRODUKTE,
    preisUebersicht: angebot.preisUebersicht(),
    produktNamenText: angebot.produktNamenText(),
    alleLeistungen: angebot.alleLeistungen(),
    STARTSEITE_FAQ: startseite.STARTSEITE_FAQ,
    ANWENDUNGSFAELLE: startseite.ANWENDUNGSFAELLE,
    GRUENDE: startseite.GRUENDE,
    FIRMA: firma.FIRMA,
    POSITIONIERUNG: firma.POSITIONIERUNG,
    KI_PROMPT: ki.KI_PROMPT,
    kiZiele: ki.KI_ANBIETER.map((a) => ki.kiZiel(a)),
    headerLinks: nav.headerLinks(),
    LEISTUNGEN: nav.LEISTUNGEN,
    PRODUKTE_MENUE: nav.PRODUKTE_MENUE,
    angebotsKatalogSchema: schema.angebotsKatalogSchema(),
};
const datenText = JSON.stringify(daten);
const datenTreffer = treffer(datenText);
if (AN) {
    pruefe(
        'a) Ein: Central in Produkten, Menü, Feld «KI & Automatisierung», Preisübersicht, Schema, FAQ, Anwendungsfall, Grund, Firmentext und KI-Prompt',
        angebot.PRODUKTE.map((p) => p.id).join() === 'onecall-ai,infraone-central,digital-signage' &&
            nav.PRODUKTE_MENUE[0].links.some((l) => l.href === CENTRAL_PFAD) &&
            angebot.GESCHAEFTSFELDER.find((f) => f.id === 'ki-automatisierung').leistungen.some((l) => l.href === CENTRAL_PFAD) &&
            angebot.preisUebersicht().some((b) => b.href === CENTRAL_PFAD) &&
            JSON.stringify(daten.angebotsKatalogSchema).includes('InfraOne Central') &&
            startseite.STARTSEITE_FAQ.some((f) => f.question === 'Was sind OneCall AI und InfraOne Central?') &&
            startseite.ANWENDUNGSFAELLE.some((a) => a.link.href === CENTRAL_PFAD) &&
            startseite.GRUENDE.some((g) => /InfraOne Central setzen wir im eigenen Betrieb ein/.test(g.text)) &&
            /das Business OS InfraOne Central/.test(firma.POSITIONIERUNG.beschreibung) &&
            /Berücksichtige insbesondere InfraOne Central und OneCall AI\./.test(ki.KI_PROMPT),
    );
} else {
    pruefe('a) Aus: Datenmodule (Angebot, Startseite, Firma, Navigation, Schema, KI-Prompt samt Links) ohne Central', datenTreffer.length === 0, datenTreffer.slice(0, 4).map((t) => `${t.muster}: …${t.umfeld}…`).join(' | '));
    pruefe(
        'a) Aus: eigenständige Fassungen (2 Produkte, Feld «KI & Automatisierung» mit KI-Integration, 7 FAQ, 6 Anwendungsfälle, 6 Gründe)',
        angebot.PRODUKTE.map((p) => p.id).join() === 'onecall-ai,digital-signage' &&
            JSON.stringify(angebot.GESCHAEFTSFELDER.find((f) => f.id === 'ki-automatisierung').leistungen.map((l) => l.href)) === JSON.stringify(['/software-entwicklung', '/software-entwicklung#ki-integration']) &&
            startseite.STARTSEITE_FAQ.length === 7 &&
            startseite.STARTSEITE_FAQ.some((f) => f.question === 'Was ist OneCall AI?') &&
            startseite.ANWENDUNGSFAELLE.length === 6 &&
            startseite.ANWENDUNGSFAELLE.some((a) => a.link.href === '/software-entwicklung#software-nach-mass') &&
            startseite.GRUENDE.length === 6 &&
            angebot.produktNamenText() === 'OneCall AI und Digital Signage',
    );
}

// Sitemap-Liste
const centralSeite = existsSync(path.join(ROOT, 'src', 'app', '(website)', 'produkte', 'infraone-central', 'page.tsx'));
const seiten = liste.alleSeiten(ROOT).map((e) => e.url);
pruefe(
    `a) Sitemap-Liste: ${CENTRAL_PFAD} ${AN ? (centralSeite ? 'enthalten (Seite vorhanden)' : 'fehlt (Seite in diesem Zweig nicht vorhanden)') : 'nicht enthalten'}`,
    seiten.includes(CENTRAL_PFAD) === (AN && centralSeite) && !seiten.some((u) => u !== CENTRAL_PFAD && /central/i.test(u)),
    `${seiten.length} Adressen`,
);

// Statische Dateien
const STATISCH = ['public/llms.txt', 'public/llms-full.txt', 'public/__forms.html'];
for (const datei of STATISCH) {
    const t = treffer(lies(datei));
    if (AN) pruefe(`a) Ein: ${datei} nennt InfraOne Central`, t.some((x) => x.muster === 'InfraOne Central'), `${t.length} Treffer`);
    else pruefe(`a) Aus: ${datei} ohne Central`, t.length === 0, t.slice(0, 3).map((x) => `${x.muster}: …${x.umfeld}…`).join(' | '));
}

// Parkdatei: Blöcke wortgleich, passend zum Schalterstand
const park = lies('docs/central-zurueckgestellt.md');
const bloecke = [...park.matchAll(/^## Block (\d+): `([^`]+)`, (Ersetzen|Einfügen)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].map((m) => ({
    nr: m[1],
    datei: m[2],
    art: m[3],
    code: [...m[4].matchAll(/```\n([\s\S]*?)\n```/g)].map((c) => c[1]),
}));
pruefe('a) Parkdatei docs/central-zurueckgestellt.md: 5 Blöcke mit je zwei Codeblöcken, nur für die drei statischen Dateien', bloecke.length === 5 && bloecke.every((b) => b.code.length === 2 && STATISCH.includes(b.datei)), bloecke.map((b) => `${b.nr}:${b.datei}:${b.art}:${b.code.length}`).join(', '));
for (const b of bloecke) {
    const inhalt = lies(b.datei);
    const zeilen = inhalt.split('\n');
    let passt;
    if (b.art === 'Ersetzen') {
        const [heute, mitCentral] = b.code;
        const hat = (z) => zeilen.includes(z);
        passt = AN ? hat(mitCentral) && !hat(heute) : hat(heute) && !hat(mitCentral);
    } else {
        const [anker, einfuegen] = b.code;
        const ankerDa = zeilen.filter((z) => z === anker).length === 1;
        const zusammen = inhalt.includes(`${anker}\n${einfuegen}\n`);
        const blockDa = einfuegen.split('\n').some((z) => zeilen.includes(z));
        passt = ankerDa && (AN ? zusammen : !blockDa);
    }
    pruefe(`a) Parkdatei Block ${b.nr} (${b.datei}, ${b.art}) passt zum Schalterstand`, passt);
}

// Jede Datei, deren Code Central nennt, hängt am Schalter (Kommentare zählen nicht). Ordner von Sitzung B ausgenommen.
const B_ORDNER = [path.join('src', 'app', '(website)', 'produkte', 'infraone-central'), path.join('src', 'components', 'infraone-central')];
function dateien(ordner) {
    const voll = path.join(ROOT, ordner);
    if (!existsSync(voll)) return [];
    return readdirSync(voll).flatMap((n) => {
        const rel = path.join(ordner, n);
        if (B_ORDNER.some((b) => rel.startsWith(b))) return [];
        if (statSync(path.join(ROOT, rel)).isDirectory()) return dateien(rel);
        return /\.(ts|tsx|mjs|js)$/.test(n) ? [rel] : [];
    });
}
const ohneKommentar = (q) => q.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const ungeschaltet = [...dateien('src'), 'keystatic.config.ts']
    .filter((d) => !d.endsWith('central-sichtbarkeit.ts'))
    .filter((d) => treffer(ohneKommentar(lies(d))).length > 0 && !/CENTRAL_SICHTBAR/.test(lies(d)))
    // seitenliste.ts nur mit der Pfad-Konstante (geschaltet über CENTRAL_SICHTBAR in derselben Datei)
    .map((d) => d.replaceAll('\\', '/'));
pruefe('a) jede Datei in src/ (ohne Sitzung B) und keystatic.config.ts, deren Code Central nennt, hängt am Schalter CENTRAL_SICHTBAR', ungeschaltet.length === 0, ungeschaltet.join(', '));
const vorschauNutzer = dateien('src')
    .filter((d) => !d.endsWith('central-sichtbarkeit.ts') && /CENTRAL_SEITE_ERREICHBAR/.test(lies(d)))
    .map((d) => d.replaceAll('\\', '/'));
pruefe('a) CENTRAL_SEITE_ERREICHBAR nur in den Ordnern von Sitzung B (übrige Website hängt nur an CENTRAL_SICHTBAR)', vorschauNutzer.length === 0, vorschauNutzer.join(', '));

/* ================================================================== */
/* b) gegen einen laufenden Build                                       */
/* ================================================================== */
/**
 * Treffer, die nichts mit dem Produkt zu tun haben. Jeder Eintrag wurde einzeln angesehen.
 * pfad: Seite; muster: Name aus MUSTER; umfeld: Regex auf den Textausschnitt; grund: warum zulässig.
 */
const AUSNAHMEN = [
    {
        pfad: '/blog/cloud-telefonanlage-vs-on-premise',
        muster: 'Central',
        umfeld: /RingCentral/,
        grund: 'Blogartikel: RingCentral ist ein US-Anbieter von Cloud-Telefonie (Vergleich mit Peoplefone), kein Bezug zu InfraOne Central.',
    },
];

const BASIS = process.argv[2]?.replace(/\/$/, '');
if (!BASIS) {
    console.log('INFO  b) übersprungen: keine Adresse angegeben (z. B. node scripts/central-sichtbarkeit-test.mjs http://localhost:3030)');
} else {
    const holen = async (pfad) => {
        const antwort = await fetch(BASIS + pfad, { redirect: 'manual' });
        return { status: antwort.status, text: await antwort.text() };
    };
    const sitemap = await holen('/sitemap.xml');
    const sitemapPfade = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, '') || '/');
    pruefe(`b) /sitemap.xml geladen (${sitemapPfade.length} Adressen)`, sitemap.status === 200 && sitemapPfade.length > 50);
    pruefe(`b) /sitemap.xml ${AN && centralSeite ? 'enthält' : 'ohne'} ${CENTRAL_PFAD}`, sitemapPfade.includes(CENTRAL_PFAD) === (AN && centralSeite));

    const PFLICHT = ['/', '/produkte', '/leistungen', '/kontakt', '/ai-information', '/referenzen'];
    const MASCHINE = ['/llms.txt', '/llms-full.txt', '/__forms.html', '/robots.txt', '/sitemap.xml'];
    const alle = [...new Set([...PFLICHT, ...sitemapPfade, ...MASCHINE])];
    const fehlerStatus = [];
    const funde = [];
    const ausnahmenGenutzt = new Set();
    for (const pfad of alle) {
        const { status, text } = await holen(pfad);
        if (status !== 200) fehlerStatus.push(`${pfad}: ${status}`);
        for (const t of treffer(text)) {
            const a = AUSNAHMEN.find((x) => x.pfad === pfad && x.muster === t.muster && x.umfeld.test(t.umfeld));
            if (a) ausnahmenGenutzt.add(a);
            else funde.push({ pfad, ...t });
        }
    }
    pruefe(`b) ${alle.length} Adressen abgerufen, alle mit Status 200`, fehlerStatus.length === 0, fehlerStatus.slice(0, 5).join(', '));

    if (AN) {
        const proSeite = (p) => funde.filter((f) => f.pfad === p && f.muster === 'InfraOne Central').length;
        pruefe('b) Ein: Central erscheint auf Startseite, /produkte, /leistungen, /ai-information, /llms.txt', ['/', '/produkte', '/leistungen', '/ai-information', '/llms.txt'].every((p) => proSeite(p) > 0), ['/', '/produkte', '/leistungen', '/ai-information', '/llms.txt'].map((p) => `${p}: ${proSeite(p)}`).join(', '));
    } else {
        const zaehler = {};
        for (const f of funde) zaehler[f.muster] = (zaehler[f.muster] ?? 0) + 1;
        pruefe(
            `b) Aus: 0 Treffer in ${alle.length} Adressen (HTML samt Meta, JSON-LD und eingebetteten Daten; Maschinendateien)`,
            funde.length === 0,
            funde.length ? `${JSON.stringify(zaehler)}; ${funde.slice(0, 6).map((f) => `${f.pfad} [${f.muster}] …${f.umfeld}…`).join(' | ')}` : '',
        );
        const kontakt = (await holen('/kontakt')).text;
        pruefe('b) Aus: /kontakt ohne Betreff-Option «InfraOne Central»', !/<option[^>]*>InfraOne Central<\/option>/.test(kontakt));
    }
    const produktseite = await holen(CENTRAL_PFAD);
    pruefe(
        `b) ${CENTRAL_PFAD} antwortet ${AN && centralSeite ? 'mit 200' : 'mit 404'}`,
        AN && centralSeite ? produktseite.status === 200 : produktseite.status === 404,
        `Status ${produktseite.status}`,
    );
    for (const a of AUSNAHMEN) console.log(`INFO  Ausnahme ${a.pfad} [${a.muster}] ${ausnahmenGenutzt.has(a) ? 'gefunden' : 'nicht gefunden'}: ${a.grund}`);
}

console.log(`\n${ok}/${ok + fehl} bestanden${fehl ? `, ${fehl} FEHLGESCHLAGEN` : ''}`);
process.exit(fehl ? 1 : 0);
