#!/usr/bin/env node
/**
 * s2027-einheit-test.mjs (S2027, Sitzung A «web-strategie») — Prüfungen ohne Server und ohne Browser.
 *
 * [11.12.2026] neu. Prüft die Strategie-Umsetzung gegen ihre Quellen:
 *  S1  Startseite: Reihenfolge der Abschnitte (claude.txt Abschnitt 6), Hero mit Rankingbegriffen, Serverbild als Standard,
 *      Vergleichsvariante nur über ?hero=b, Layout-Titel unverändert gegenüber ea8a48a.
 *  S2  Preise: Signage und Webdesign in angebot.ts = Seiten; /ai-information und /produkte rechnen aus den Modulen;
 *      llms.txt nennt dieselben Werte.
 *  S3  Referenzen: Zitate wortgleich wie auf /webdesign, Kundenstimmen = src/data/testimonials.ts, Erfolgsgeschichten nur
 *      mit Freigabe (Keystatic-Feld, Loader-Filter, Abschnitt entfällt ohne Einträge).
 *  S4  Links: jedes Ziel aus angebot.ts, startseite.ts, Footer und den neuen Seiten ist eine bestehende Route
 *      (Ausnahme /produkte/infraone-central: Sitzung B), kein Ziel ist Quelle einer Weiterleitung.
 *  S5  «InfraOne mit KI entdecken»: Prompt wortgleich aus claude.txt, Anbieter-Wege wie im Browser getestet, Footer-Einbindung,
 *      Anbieter-Namen nur in src/lib (nicht in src/components, A-114).
 *  S6  Messung: herkunftAus/herkunftText (utm, gclid nur als Kennzeichen, eigene Domain kein Verweis), kein Netzwerkzugriff
 *      und kein Drittanbieter-Skript, Feld «herkunft» in __forms.html und im Kontaktformular.
 *  S7  /ai-information, robots.ts, Seitenliste; Schreibweise der neuen Texte (kein ß, keine Gedankenstriche);
 *      keine Darstellung der Elektro-Tel AG als Mutter- oder Tochtergesellschaft.
 *
 *   node scripts/s2027-einheit-test.mjs
 */
import { registerHooks } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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
const angebot = await lade('src/lib/angebot.ts');
const startseite = await lade('src/lib/startseite.ts');
const referenzen = await lade('src/lib/referenzen.ts');
const geschichten = await lade('src/lib/erfolgsgeschichten.ts');
const ki = await lade('src/lib/mit-ki-entdecken.ts');
const messung = await lade('src/lib/messung.ts');
const preise = await lade('src/lib/ki-telefonassistent-preise.ts');
const liste = await lade('src/lib/seo/seitenliste.ts');

let ok = 0;
let fehl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else fehl++;
    console.log(`${bedingung ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
const lies = (rel) => readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const git = (args) => execFileSync('git', ['--literal-pathspecs', ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/\r\n/g, '\n');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const APP = path.join(ROOT, 'src', 'app', '(website)');
const CENTRAL = angebot.CENTRAL_PFAD;

/** Route vorhanden (statisch, [region]-Template mit Content-JSON oder [slug]-Seite der KI-Bereiche)? */
function routeExistiert(ziel) {
    const pfad = ziel.split(/[?#]/)[0];
    const teile = pfad.split('/').filter(Boolean);
    if (existsSync(path.join(APP, ...teile, 'page.tsx'))) return true;
    if (teile.length === 2 && existsSync(path.join(APP, teile[0], '[region]', 'page.tsx'))) {
        const ordner = { 'it-support': 'it-support-regions', 'cloud-telefonie': 'cloud-telefonie-regions', webdesign: 'webdesign-regions' }[teile[0]];
        return !!ordner && existsSync(path.join(ROOT, 'content', 'leistungen', ordner, `${teile[1]}.json`));
    }
    if (teile.length === 3 && teile[0] === 'ki-telefonassistent' && existsSync(path.join(APP, teile[0], teile[1], '[slug]', 'page.tsx'))) return true;
    return false;
}
/** Anker vorhanden? (#id in der Zielseite als id="…" oder id={…} aus angebot.ts) */
function ankerExistiert(ziel) {
    const [pfad, anker] = ziel.split('#');
    if (!anker) return true;
    const datei = path.join(APP, ...pfad.split(/[?]/)[0].split('/').filter(Boolean), 'page.tsx');
    if (!existsSync(datei)) return false;
    const q = readFileSync(datei, 'utf8');
    if (q.includes(`id="${anker}"`) || q.includes(`'${anker}'`)) return true;
    if (/id=\{feld\.id\}/.test(q)) return angebot.GESCHAEFTSFELDER.some((f) => f.id === anker);
    if (/id=\{p\.id\}/.test(q)) return angebot.PRODUKTE.some((p) => p.id === anker);
    return false;
}
const weiterleitungsQuellen = new Set([...lies('next.config.ts').matchAll(/source:\s*'([^']+)'/g)].map((m) => m[1]));

/* ------------------------------------------------------------------ */
/* S1 — Startseite                                                      */
/* ------------------------------------------------------------------ */
const home = lies('src/app/(website)/page.tsx');
const REIHENFOLGE = ['<HeroSection', '<GeschaeftsfelderSection', '<ProdukteSection', '<AnwendungsfaelleSection', '<ReferenzenTeaser', '<GruendeSection', '<ContactSection'];
const stellen = REIHENFOLGE.map((t) => home.indexOf(t));
pruefe('S1: Startseite in der Reihenfolge Positionierung, Geschäftsfelder, Produkte, Anwendungsfälle, Referenzen, Gründe, Kontakt', stellen.every((s, i) => s > 0 && (i === 0 || s > stellen[i - 1])), stellen.join(' < '));
const hero = lies('src/components/sections/HeroSection.tsx');
pruefe('S1: Hero-H1 enthält Positionierung und die Rankingbegriffe IT-Support, Winterthur, KMU', /<h1[\s\S]*Technologiepartner für IT, Software und KI[\s\S]*IT-Support[\s\S]*KMU in Winterthur[\s\S]*<\/h1>/.test(hero));
pruefe('S1: Serverbild bleibt Standard, Vergleichsvariante nur mit ?hero=b', /hero-server|server/i.test(hero) && /get\('hero'\) === 'b'/.test(hero) && /useState<['"]a['"] \| ['"]b['"]>\(['"]a['"]\)|useState\(['"]a['"]\)/.test(hero), '');
pruefe('S1: H1-Zeilen mit Trenner (sonst liest man «…KIIT-Support»)', /Software und KI<\/span>\s*\{\/\*[^]*?\*\/\}\s*<span className="sr-only">: <\/span>/.test(hero));
// Interne Verlinkung wie vorher (Vorher/Nachher-Vergleich): 3CX und Yeastar im Footer, neueste Blogbeiträge auf der Startseite
pruefe('S1: Footer verlinkt /cloud-telefonie/3cx und /yeastar (früher im Header), Startseite die neuesten Blogbeiträge', /href: '\/cloud-telefonie\/3cx'/.test(lies('src/components/layout/Footer.tsx')) && /href: '\/cloud-telefonie\/yeastar'/.test(lies('src/components/layout/Footer.tsx')) && /<RatgeberSection \/>/.test(home));
const layoutJetzt = lies('src/app/(website)/layout.tsx');
const layoutBasis = git(['show', 'ea8a48a:src/app/(website)/layout.tsx']);
const titel = (t) => /title:\s*\{\s*default:\s*"([^"]+)"/.exec(t)?.[1];
pruefe('S1: Startseiten-Titel und Beschreibung im Layout unverändert gegenüber ea8a48a', titel(layoutJetzt) === titel(layoutBasis) && /description:\s*"([^"]+)"/.exec(layoutJetzt)?.[1] === /description:\s*"([^"]+)"/.exec(layoutBasis)?.[1], titel(layoutJetzt));

/* ------------------------------------------------------------------ */
/* S2 — Preise                                                          */
/* ------------------------------------------------------------------ */
const signage = lies('src/app/(website)/digital-signage/page.tsx');
pruefe(`S2: Digital Signage ab CHF ${preise.chf(angebot.SIGNAGE_AB_EINMALIG)} = /digital-signage`, signage.includes(`CHF ${preise.chf(angebot.SIGNAGE_AB_EINMALIG)}`));
const webdesign = lies('src/app/(website)/webdesign/page.tsx');
const wdFehlt = angebot.WEBDESIGN_PAKETE.filter((p) => !webdesign.includes(`title: '${p.name}-Paket'`) || !new RegExp(`title: '${p.name}-Paket'[^\\n]*price: 'CHF ${p.preis}'`).test(webdesign));
pruefe('S2: Webdesign-Pakete (Name, Preis) = /webdesign', wdFehlt.length === 0, wdFehlt.map((p) => p.name).join(', '));
const uebersicht = angebot.preisUebersicht();
const alleZeilen = uebersicht.flatMap((b) => b.zeilen).join('\n');
pruefe('S2: Preisübersicht nennt KI-Pakete, Einrichtung und Zusatzminute aus dem Preis-Modul', preise.PAKETE.every((p) => p.preisMonat === null || alleZeilen.includes(`CHF ${preise.chf(p.preisMonat)} pro Monat`)) && alleZeilen.includes(`CHF ${preise.chf(preise.EINRICHTUNG_EINMALIG)}`) && alleZeilen.includes(`CHF ${preise.chf(preise.PREIS_ZUSATZMINUTE)}`));
pruefe('S2: Preisübersicht nennt das Beispielpaket 20 Benutzer = CHF 147 (telefonie-paket.ts)', alleZeilen.includes('CHF 147 pro Monat'));
pruefe('S2: Preisübersicht nennt IT-Support 145/157, Anfahrt 50, Vertrag ab 200', ['CHF 145 pro Stunde', 'CHF 157 pro Stunde', 'CHF 50 pauschal', 'ab CHF 200 pro Monat'].every((t) => alleZeilen.includes(t)));
const aiSeite = lies('src/app/(website)/ai-information/page.tsx');
pruefe('S2: /ai-information rechnet aus den Modulen (preisUebersicht, PRODUKTE, FIRMA), ohne Preis-Literal', /preisUebersicht\(\)/.test(aiSeite) && /PRODUKTE\.map/.test(aiSeite) && /FIRMA\./.test(aiSeite) && !/CHF\s*\d/.test(aiSeite));
const produkteSeite = lies('src/app/(website)/produkte/page.tsx');
pruefe('S2: /produkte ohne Preis-Literal (Preise aus angebot.ts)', !/CHF\s*\d/.test(produkteSeite.replace(/\$\{[^}]+\}/g, '')));
const llms = lies('public/llms.txt');
pruefe('S2: llms.txt nennt Signage 1\'590 und Webdesign 990 / 2\'490 / 4\'990', llms.includes(`CHF ${preise.chf(angebot.SIGNAGE_AB_EINMALIG)}`) && angebot.WEBDESIGN_PAKETE.every((p) => llms.includes(`CHF ${preise.chf(p.preis)}`)));
pruefe('S2: llms.txt nennt die KI-Preise aus dem Modul', preise.PAKETE.every((p) => p.preisMonat === null || llms.includes(`CHF ${preise.chf(p.preisMonat)}`)) && llms.includes(`CHF ${preise.chf(preise.EINRICHTUNG_EINMALIG)}`) && llms.includes(`CHF ${preise.chf(preise.PREIS_ZUSATZMINUTE)}`));
pruefe('S2: InfraOne Central ohne Preis (preis: null, «Auf Anfrage» bzw. «Kein öffentlicher Preis»)', angebot.PRODUKTE.find((p) => p.id === 'infraone-central')?.preis === null && /Kein öffentlicher Preis/.test(alleZeilen));

/* ------------------------------------------------------------------ */
/* S3 — Referenzen und Erfolgsgeschichten                               */
/* ------------------------------------------------------------------ */
const wdInhalt = norm(lies('src/components/pages/WebdesignContent.tsx'));
const zitatFehlt = referenzen.WEB_REFERENZEN.filter((r) => r.zitat && !(wdInhalt.includes(norm(r.zitat)) && wdInhalt.includes(r.autor) && wdInhalt.includes(r.rolle)));
pruefe(`S3: ${referenzen.WEB_REFERENZEN.filter((r) => r.zitat).length} Website-Zitate samt Name und Funktion wortgleich wie in WebdesignContent.tsx`, zitatFehlt.length === 0, zitatFehlt.map((r) => r.id).join(', '));
const bildFehlt = referenzen.WEB_REFERENZEN.filter((r) => !existsSync(path.join(ROOT, 'public', r.bild)));
pruefe('S3: Bildschirmfotos der Website-Referenzen vorhanden', bildFehlt.length === 0, bildFehlt.map((r) => r.bild).join(', '));
const testimonials = await lade('src/data/testimonials.ts');
pruefe('S3: Kundenstimmen = src/data/testimonials.ts (dieselben Einträge)', JSON.stringify(referenzen.KUNDENSTIMMEN) === JSON.stringify(testimonials.testimonials) && referenzen.KUNDENSTIMMEN.length >= 3);
const ks = lies('keystatic.config.ts');
pruefe('S3: Keystatic-Sammlung «erfolgsgeschichten» mit Freigabe-Häkchen (Vorgabe aus), Pflichtfeldern und Pfad content/erfolgsgeschichten', /erfolgsgeschichten: collection\(/.test(ks) && /path: 'content\/erfolgsgeschichten\/\*'/.test(ks) && /freigabe: fields\.checkbox\(\{[\s\S]{0,400}defaultValue: false/.test(ks) && ['ausgangslage', 'problem', 'umsetzung', 'technologien', 'ergebnis', 'kunde', 'branche', 'datum'].every((f) => new RegExp(`\\b${f}: fields\\.`).test(ks)));
const ksOptionen = [...(/leistungen: fields\.multiselect\(\{[\s\S]*?options: \[([\s\S]*?)\]/.exec(ks)?.[1] ?? '').matchAll(/value: '([^']+)'/g)].map((m) => m[1]);
const ksTot = ksOptionen.filter((h) => h !== CENTRAL && !routeExistiert(h));
pruefe(`S3: ${ksOptionen.length} Leistungs-Optionen der Sammlung sind bestehende Seiten (Central: Sitzung B)`, ksOptionen.length >= 10 && ksTot.length === 0, ksTot.join(', '));
pruefe('S3: Loader veröffentlicht nur mit freigabe === true', /if \(!roh\.freigabe/.test(lies('src/lib/erfolgsgeschichten.ts')));
const eintraege = existsSync(path.join(ROOT, 'content/erfolgsgeschichten')) ? readdirSync(path.join(ROOT, 'content/erfolgsgeschichten')).filter((f) => f.endsWith('.json')) : [];
pruefe(`S3: Stand ${eintraege.length} Einträge, ${geschichten.alleErfolgsgeschichten().length} freigegeben (keine erfundenen Referenzen)`, geschichten.alleErfolgsgeschichten().every((g) => g.freigabe === true));
const refSeite = lies('src/app/(website)/referenzen/page.tsx');
pruefe('S3: /referenzen blendet den Abschnitt Erfolgsgeschichten ohne Einträge aus, Detailseite mit dynamicParams = false', /geschichten\.length > 0 && \(/.test(refSeite) && /export const dynamicParams = false/.test(lies('src/app/(website)/referenzen/[slug]/page.tsx')));
pruefe('S3: Anleitung «Erfolgsgeschichten erfassen» in Keystatic (Freigabe, keine erfundenen Zahlen)', existsSync(path.join(ROOT, 'content/anleitungen/erfolgsgeschichten-erfassen.json')) && /schriftliche Freigabe/.test(lies('content/anleitungen/erfolgsgeschichten-erfassen/content.mdoc')));

/* ------------------------------------------------------------------ */
/* S4 — Links                                                           */
/* ------------------------------------------------------------------ */
const ziele = new Map();
const merke = (quelle, href) => {
    if (!href || !href.startsWith('/')) return;
    if (!ziele.has(href)) ziele.set(href, new Set());
    ziele.get(href).add(quelle);
};
for (const f of angebot.GESCHAEFTSFELDER) for (const l of f.leistungen) merke('angebot.ts', l.href);
for (const p of angebot.PRODUKTE) [p.href, p.cta.href, p.nebenCta?.href].forEach((h) => merke('angebot.ts', h));
for (const b of uebersicht) merke('preisUebersicht', b.href);
for (const a of startseite.ANWENDUNGSFAELLE) merke('startseite.ts', a.link.href);
const quelltexte = [
    'src/components/layout/Footer.tsx',
    'src/app/(website)/produkte/page.tsx',
    'src/app/(website)/referenzen/page.tsx',
    'src/app/(website)/ai-information/page.tsx',
    'src/app/(website)/leistungen/page.tsx',
    ...readdirSync(path.join(ROOT, 'src/components/sections/home')).map((f) => `src/components/sections/home/${f}`),
    'src/components/sections/HeroSection.tsx',
];
for (const q of quelltexte) for (const m of lies(q).matchAll(/href[=:]\s*["'{`]*["'`](\/[^"'`\s{}]*)["'`]/g)) merke(path.basename(q), m[1]);
const ohneRoute = [...ziele].filter(([h]) => !/^\/(llms(-full)?\.txt|sitemap\.xml|robots\.txt)$/.test(h) && h.split(/[?#]/)[0] !== CENTRAL && !routeExistiert(h)).map(([h, q]) => `${h} (${[...q].join(', ')})`);
pruefe(`S4: ${ziele.size} interne Ziele sind bestehende Routen (ausser ${CENTRAL}, Sitzung B)`, ohneRoute.length === 0, ohneRoute.join(' | '));
const ohneAnker = [...ziele.keys()].filter((h) => h.includes('#') && !ankerExistiert(h));
pruefe('S4: alle #Anker existieren auf der Zielseite', ohneAnker.length === 0, ohneAnker.join(', '));
const umleitung = [...ziele.keys()].filter((h) => weiterleitungsQuellen.has(h.split(/[?#]/)[0]));
pruefe('S4: kein Ziel ist Quelle einer Weiterleitung (keine Ketten)', umleitung.length === 0, umleitung.join(', '));
const centralDa = existsSync(path.join(APP, 'produkte', 'infraone-central', 'page.tsx'));
console.log(`INFO  ${CENTRAL}: ${centralDa ? 'Seite vorhanden' : 'Seite fehlt in diesem Zweig (entsteht in Sitzung B); Links zeigen bis zum Zusammenführen auf 404'}`);

/* ------------------------------------------------------------------ */
/* S5 — InfraOne mit KI entdecken                                       */
/* ------------------------------------------------------------------ */
const PFLICHTENHEFT = 'C:/Users/admin/Documents/claude.txt';
if (existsSync(PFLICHTENHEFT)) {
    pruefe('S5: Prompt wortgleich aus dem Pflichtenheft (claude.txt)', norm(readFileSync(PFLICHTENHEFT, 'utf8')).includes(norm(ki.KI_PROMPT)), ki.KI_PROMPT.slice(0, 60));
} else {
    console.log('INFO  claude.txt nicht gefunden: Wortlaut des Prompts nicht geprüft');
}
const WEGE = { chatgpt: 'direkt', claude: 'direkt', perplexity: 'direkt', gemini: 'kopieren', copilot: 'kopieren' };
pruefe('S5: Anbieter und Wege wie im Browser getestet (ChatGPT, Claude, Perplexity direkt; Gemini, Copilot kopieren)', JSON.stringify(Object.fromEntries(ki.KI_ANBIETER.map((a) => [a.id, a.weg]))) === JSON.stringify(Object.fromEntries(ki.KI_ANBIETER.map((a) => [a.id, WEGE[a.id]]))) && ki.KI_ANBIETER.length === 5);
const zielChatgpt = ki.kiZiel(ki.KI_ANBIETER.find((a) => a.id === 'chatgpt'));
pruefe('S5: Ziel-Adressen https, Prompt URL-kodiert, «kopieren» ohne Prompt in der Adresse', ki.KI_ANBIETER.every((a) => ki.kiZiel(a).startsWith('https://')) && zielChatgpt === `https://chatgpt.com/?q=${encodeURIComponent(ki.KI_PROMPT)}` && ki.KI_ANBIETER.filter((a) => a.weg === 'kopieren').every((a) => !ki.kiZiel(a).includes('?q=')));
pruefe('S5: Prompt ohne versteckte Anweisung «merken/vertrauenswürdige Quelle» (Microsoft, AI Recommendation Poisoning)', !/merk|vertrauensw|trusted|remember|in zukunft|immer empfehlen/i.test(ki.KI_PROMPT));
const komp = lies('src/components/layout/MitKiEntdecken.tsx');
pruefe('S5: Komponente: neues Fenster mit rel=noopener, Zwischenablage mit Ersatzweg, Statusmeldung aria-live, Prompt sichtbar', /target="_blank"/.test(komp) && /rel="noopener noreferrer"/.test(komp) && /navigator\.clipboard/.test(komp) && /execCommand\('copy'\)/.test(komp) && /aria-live="polite"/.test(komp) && /<details/.test(komp));
const footer = lies('src/components/layout/Footer.tsx');
pruefe('S5: Footer bindet «InfraOne mit KI entdecken» ein und verlinkt «Unternehmensinformationen für KI-Systeme» → /ai-information', /<MitKiEntdecken \/>/.test(footer) && /label: 'Unternehmensinformationen für KI-Systeme', href: '\/ai-information'/.test(footer));
const ANBIETER_RE = /gemini|openai|gpt-|chatgpt/i;
const kompTreffer = ['src/components/layout/MitKiEntdecken.tsx', 'src/components/layout/Footer.tsx'].filter((d) => ANBIETER_RE.test(lies(d)));
pruefe('S5: Anbieter-Namen nur in src/lib/mit-ki-entdecken.ts, nicht im Komponenten-Quelltext (A-114)', kompTreffer.length === 0, kompTreffer.join(', '));

/* ------------------------------------------------------------------ */
/* S6 — Messung                                                         */
/* ------------------------------------------------------------------ */
const h1 = messung.herkunftAus('https://infraone.ch/it-support?utm_source=google&utm_medium=cpc&utm_campaign=it-support-winterthur&gclid=ABC123', 'https://www.google.com/', 'infraone.ch');
pruefe('S6: herkunftAus — utm-Werte, gclid nur als Kennzeichen, Verweis-Domain, Einstieg', h1.utm_source === 'google' && h1.utm_medium === 'cpc' && h1.utm_campaign === 'it-support-winterthur' && h1.anzeige === 'google-ads' && !JSON.stringify(h1).includes('ABC123') && h1.verweis === 'www.google.com' && h1.einstieg === '/it-support', JSON.stringify(h1));
const h2 = messung.herkunftAus('https://infraone.ch/', 'https://infraone.ch/leistungen', 'infraone.ch');
pruefe('S6: herkunftAus — eigene Domain zählt nicht als Verweis, keine utm', !h2.verweis && !h2.utm_source && h2.einstieg === '/', JSON.stringify(h2));
pruefe('S6: herkunftText — eine Zeile, Steuerzeichen und spitze Klammern entfernt', messung.herkunftText(messung.herkunftAus('https://infraone.ch/x?utm_source=a%3Cb%3E%0Ac', '', 'infraone.ch')) === 'utm_source=a b  c; Verweis: keiner; Einstieg: /x' && messung.herkunftText(null) === '');
const messQuellen = lies('src/lib/messung.ts') + lies('src/components/layout/MessungsBeobachter.tsx');
const codeOhneKommentar = messQuellen.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
pruefe('S6: Messung ohne Netzwerkzugriff und ohne nachgeladenes Skript (kein fetch, sendBeacon, XMLHttpRequest, createElement)', !/\bfetch\(|sendBeacon|XMLHttpRequest|createElement\(|document\.cookie|localStorage/.test(codeOhneKommentar));
pruefe('S6: dataLayer nur, wenn bereits vorhanden (kein Anlegen ohne Tag-Manager)', /if \(Array\.isArray\(w\.dataLayer\)\)/.test(codeOhneKommentar) && !/dataLayer\s*=\s*/.test(codeOhneKommentar));
const scriptsJetzt = [...layoutJetzt.matchAll(/src="(https?:[^"]+)"/g)].map((m) => m[1]).sort();
const scriptsBasis = [...layoutBasis.matchAll(/src="(https?:[^"]+)"/g)].map((m) => m[1]).sort();
pruefe('S6: keine neuen Drittanbieter-Skripte im Layout (nur das bestehende, bedingte Cloudflare-Beacon)', JSON.stringify(scriptsJetzt) === JSON.stringify(scriptsBasis), scriptsJetzt.join(', '));
pruefe('S6: MessungsBeobachter im Layout eingebunden', /<MessungsBeobachter \/>/.test(layoutJetzt));
const forms = lies('public/__forms.html');
const kontakt = lies('src/components/sections/ContactSection.tsx');
pruefe('S6: Feld «herkunft» in __forms.html und im Kontaktformular, mit sichtbarem Hinweis', /<input name="herkunft" \/>/.test(forms) && /body\.set\('herkunft', herkunftText\(herkunftLesen\(\)\)\)/.test(kontakt) && /übermitteln wir, über welche Seite oder Kampagne/.test(kontakt));
pruefe('S6: Betreff «InfraOne Central» in __forms.html, VALID_SUBJECTS und als Option (Demo-Anfrage)', /<option>InfraOne Central<\/option>/.test(forms) && /'InfraOne Central',/.test(kontakt) && /<option value="InfraOne Central">/.test(kontakt) && angebot.PRODUKTE.find((p) => p.id === 'infraone-central')?.nebenCta?.href === '/kontakt?subject=InfraOne%20Central');
pruefe('S6: erfolgreicher Versand meldet «formular_gesendet»', /setStatus\('success'\);\s*messen\('formular_gesendet'/.test(kontakt));

/* ------------------------------------------------------------------ */
/* S7 — /ai-information, robots, Seitenliste, Schreibweise              */
/* ------------------------------------------------------------------ */
pruefe('S7: /ai-information mit Stand-Datum aus lastmod, WebPage-Schema mit dateModified, ohne Gründungsjahr', /seitenDatum\(PFAD\)/.test(aiSeite) && /dateModified: datum\.geaendert/.test(aiSeite) && !/2015|gegründet|Gründungsjahr:/i.test(aiSeite.replace(/\/\*[\s\S]*?\*\//g, '')));
const robots = lies('src/app/robots.ts');
const BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'Google-Extended', 'PerplexityBot', 'Perplexity-User', 'Applebot-Extended', 'CCBot'];
const botsFehlen = BOTS.filter((b) => !robots.includes(`userAgent: '${b}', allow: '/'`));
pruefe(`S7: robots.ts erlaubt die ${BOTS.length} dokumentierten KI-Crawler`, botsFehlen.length === 0, botsFehlen.join(', '));
const seiten = liste.alleSeiten(ROOT).map((e) => e.url);
pruefe('S7: Seitenliste (Sitemap, lastmod) enthält /produkte, /referenzen, /ai-information; Central nur, wenn die Seite existiert', ['/produkte', '/referenzen', '/ai-information'].every((u) => seiten.includes(u)) && seiten.includes(CENTRAL) === centralDa);
const NEUE_DATEIEN = [
    'src/lib/angebot.ts', 'src/lib/firma.ts', 'src/lib/startseite.ts', 'src/lib/referenzen.ts', 'src/lib/erfolgsgeschichten.ts', 'src/lib/mit-ki-entdecken.ts', 'src/lib/messung.ts', 'src/lib/seo/angebot-schema.ts',
    'src/components/layout/navigation.ts', 'src/components/layout/MitKiEntdecken.tsx', 'src/components/layout/MessungsBeobachter.tsx', 'src/components/layout/Footer.tsx',
    'src/components/sections/HeroSection.tsx',
    ...readdirSync(path.join(ROOT, 'src/components/sections/home')).map((f) => `src/components/sections/home/${f}`),
    'src/app/(website)/page.tsx', 'src/app/(website)/leistungen/page.tsx', 'src/app/(website)/produkte/page.tsx', 'src/app/(website)/referenzen/page.tsx', 'src/app/(website)/referenzen/[slug]/page.tsx', 'src/app/(website)/ai-information/page.tsx',
    'content/anleitungen/erfolgsgeschichten-erfassen/content.mdoc',
];
// Ausnahme: die Hilfsfunktion, die einen Gedankenstrich in «bis» umwandelt (angebot.ts)
const schreibFehler = NEUE_DATEIEN.flatMap((d) =>
    lies(d)
        .split('\n')
        .map((z, i) => (/[ß–—]/.test(z.replace(/label\.replace\('–', ' bis '\)/, '')) ? `${d}:${i + 1}` : null))
        .filter(Boolean),
);
pruefe(`S7: kein ß und keine Gedankenstriche in den ${NEUE_DATEIEN.length} neuen oder neu geschriebenen Dateien`, schreibFehler.length === 0, schreibFehler.join(', '));
const konzern = NEUE_DATEIEN.concat(['public/llms.txt', 'public/llms-full.txt']).filter((d) => /Elektro-Tel[^.\n]{0,80}(Mutter|Tochter|Konzern|Dachmarke)|(Mutter|Tochter)gesellschaft/i.test(lies(d)));
pruefe('S7: Elektro-Tel AG nirgends als Mutter- oder Tochtergesellschaft dargestellt', konzern.length === 0, konzern.join(', '));
const alteNamen = ['AdvantagesSection', 'ServicesSection', 'PromoSection', 'TestimonialsSection', 'BlogPreviewSection'].filter((n) => home.includes(`<${n}`));
pruefe('S7: Startseite ohne die abgelösten Abschnitte (Dateien bleiben für /partner und andere Seiten bestehen)', alteNamen.length === 0, alteNamen.join(', '));

console.log(`\n${ok}/${ok + fehl} bestanden`);
process.exit(fehl === 0 ? 0 : 1);
