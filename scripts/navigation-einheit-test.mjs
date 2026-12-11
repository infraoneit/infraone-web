#!/usr/bin/env node
/**
 * navigation-einheit-test.mjs — Einheitstests der Navigation, ohne Server und ohne Browser.
 *
 * [10.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 7) ersetzt die Prüfungen aus AUFTRAG-113/114 bewusst:
 * - Leiste genau «Leistungen ▾, Produkte ▾, IT-Support, Referenzen, Unternehmen ▾» (+ CTA Erstgespräch)
 * - «Leistungen» = die vier Geschäftsfelder aus src/lib/angebot.ts, in zwei Spalten zu je zwei Gruppen,
 *   Gruppenüberschrift verlinkt den Abschnitt auf /leistungen (Anker = Feld-Id)
 * - «Produkte» = eigene Produkte (OneCall AI, InfraOne Central, Digital Signage) mit Gattungsbegriff
 *   und die wichtigsten Unterseiten von OneCall AI
 * - weiter gültig aus AUFTRAG-113/114: keine Gruppe «Für wen», keine Regionen, keine KI-Detailseiten im Header,
 *   keine Beschreibungstexte (neu erlaubt: kurzer Gattungsbegriff nur bei Produkten), Icons an jedem Link
 *   ausser Übersichtslinks, CTA und Leistenknöpfen; Icons als Text, Abbildung in nav-icons.tsx
 * - jede Menü-Adresse ist eine bestehende Route; einzige Ausnahme /produkte/infraone-central (entsteht in
 *   Sitzung B, wird im Ergebnis ausgewiesen); Anker müssen auf der Zielseite existieren
 * - Texte: keine Zahlen (ausser 3CX, Microsoft 365), keine Superlative, kein ß, keine Gedankenstriche,
 *   keine Dachmarke; «Neu» nur bei OneCall AI und InfraOne Central
 * - aktiverEintrag / pfadVon (Hervorhebung), auch für alle 24 Regionsseiten
 * - eine Quelle: Startseite, Footer und /leistungen lesen dieselben Daten (src/lib/angebot.ts)
 * - toter Code: ladeNavRegionen / lib/nav-regionen.ts nirgends mehr im Quelltext
 * [11.12.2026] Inhaberentscheid: InfraOne Central hängt am Schalter CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts).
 *   Ein: Erwartungen wie bisher. Aus: kein Central-Eintrag, im Feld «KI & Automatisierung» steht «KI-Integration»
 *   (/software-entwicklung#ki-integration), «Neu» nur bei OneCall AI.
 *
 *   node scripts/navigation-einheit-test.mjs
 *
 * Node >= 22.18 (Type-Stripping).
 */
import { registerHooks } from 'node:module';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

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

const nav = await import(pathToFileURL(path.join(ROOT, 'src/components/layout/navigation.ts')).href);
const angebot = await import(pathToFileURL(path.join(ROOT, 'src/lib/angebot.ts')).href);
const { CENTRAL_SICHTBAR } = await import(pathToFileURL(path.join(ROOT, 'src/lib/central-sichtbarkeit.ts')).href);
console.log(`INFO  Schalter CENTRAL_SICHTBAR = ${CENTRAL_SICHTBAR}`);
const { KI_SEITEN, KI_BASIS, ANWENDUNG_SLUGS, BRANCHEN_SLUGS } = await import(pathToFileURL(path.join(ROOT, 'src/components/ki-telefonassistent/seiten.ts')).href);

let ok = 0;
let fehl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else fehl++;
    console.log(`${bedingung ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
const liste = (links) => links.map((l) => `${l.titel}=${l.href}`).join(' | ');
const lies = (...teile) => readFileSync(path.join(ROOT, ...teile), 'utf8');
const APP = path.join(ROOT, 'src', 'app', '(website)');

/** Gibt es zu diesem Pfad eine Seite im App-Router (statisch oder über ein [region]-Template)? */
function routeExistiert(pfad) {
    const teile = pfad.split('/').filter(Boolean);
    if (existsSync(path.join(APP, ...teile, 'page.tsx'))) return true;
    if (teile.length === 2 && existsSync(path.join(APP, teile[0], '[region]', 'page.tsx'))) {
        const ordner = { 'it-support': 'it-support-regions', 'cloud-telefonie': 'cloud-telefonie-regions', webdesign: 'webdesign-regions' }[teile[0]];
        return !!ordner && existsSync(path.join(ROOT, 'content', 'leistungen', ordner, `${teile[1]}.json`));
    }
    return false;
}

/** Regionsseiten aus den Inhaltsdateien der drei [region]-Templates */
function regionen() {
    const gruppen = { '/it-support': 'it-support-regions', '/cloud-telefonie': 'cloud-telefonie-regions', '/webdesign': 'webdesign-regions' };
    return Object.entries(gruppen).flatMap(([basis, ordner]) =>
        readdirSync(path.join(ROOT, 'content', 'leistungen', ordner))
            .filter((f) => f.endsWith('.json'))
            .map((f) => ({ basis, pfad: `${basis}/${f.replace(/\.json$/, '')}` })),
    );
}

/* ---------------- Soll S2027 ---------------- */
const SOLL = {
    leiste: ['Leistungen', 'Produkte', 'IT-Support', 'Referenzen', 'Unternehmen'],
    leistungen: {
        'IT & Infrastruktur': [
            ['IT-Support', '/it-support'],
            ['IT-Systeme & Netzwerke', '/it-netzwerke'],
            ['IT-Sicherheit', '/it-sicherheit'],
            ['Microsoft 365', '/microsoft-365'],
            ['WLAN', '/wlan'],
            ['Videoüberwachung', '/videoueberwachung'],
        ],
        'Telefonie & Kommunikation': [
            ['Cloud-Telefonie', '/cloud-telefonie'],
            ['Microsoft Teams Telefonie', '/cloud-telefonie/ms-teams'],
            ['OneCall AI', '/ki-telefonassistent'],
        ],
        'Web & Software': [
            ['Webdesign', '/webdesign'],
            ['Software nach Mass', '/software-entwicklung#software-nach-mass'],
            ['Digital Signage', '/digital-signage'],
        ],
        'KI & Automatisierung': [
            ['KI für KMU', '/software-entwicklung'],
            CENTRAL_SICHTBAR ? ['InfraOne Central', '/produkte/infraone-central'] : ['KI-Integration', '/software-entwicklung#ki-integration'],
        ],
    },
    leistungenAnker: ['/leistungen#it-infrastruktur', '/leistungen#telefonie-kommunikation', '/leistungen#web-software', '/leistungen#ki-automatisierung'],
    leistungenFuss: ['Alle Leistungen im Überblick', '/leistungen'],
    produkte: {
        'Eigene Produkte': [
            ['OneCall AI', '/ki-telefonassistent', 'KI-Telefonassistent'],
            ...(CENTRAL_SICHTBAR ? [['InfraOne Central', '/produkte/infraone-central', 'Business OS']] : []),
            ['Digital Signage', '/digital-signage', 'Eigene Signage-Software'],
        ],
        'OneCall AI': [
            ['Übersicht und Live-Test', '/ki-telefonassistent'],
            ['Funktionen', '/ki-telefonassistent/funktionen'],
            ['So funktioniert es', '/ki-telefonassistent/so-funktioniert-es'],
            ['Schweizerdeutsch', '/ki-telefonassistent/schweizerdeutsch'],
            ['Preise', '/ki-telefonassistent/preise'],
            ['Branchen', '/ki-telefonassistent/branchen'],
        ],
    },
    produkteFuss: ['Alle Produkte im Überblick', '/produkte'],
    kiKarte: ['KI-Anruf testen', '/ki-telefonassistent'],
    unternehmen: [
        ['Über uns', '/unternehmen'],
        ['Partner', '/partner'],
        ['Blog', '/blog'],
        ['Kontakt', '/kontakt'],
    ],
};
/** Seiten, die eine andere Sitzung baut: dürfen verlinkt sein, bevor sie in diesem Zweig existieren */
const AUSSTEHEND = new Map([['/produkte/infraone-central', 'Sitzung B']]);

const paare = (links) => JSON.stringify(links.map((l) => [l.titel, l.href]));
const gruppenPaare = (gruppen) => JSON.stringify(Object.fromEntries(gruppen.map((g) => [g.titel, g.links.map((l) => [l.titel, l.href])])));

/* ---------------- Struktur ---------------- */
pruefe('Leiste: genau Leistungen, Produkte, IT-Support, Referenzen, Unternehmen', JSON.stringify(nav.LEISTE.map((x) => x.titel)) === JSON.stringify(SOLL.leiste), nav.LEISTE.map((x) => x.titel).join(', '));
pruefe(
    'Leiste: Dropdowns leistungen, produkte, unternehmen; IT-Support und Referenzen als Direktlinks',
    JSON.stringify(nav.LEISTE.map((x) => x.panel ?? x.direkt)) === JSON.stringify(['leistungen', 'produkte', 'it-support', 'referenzen', 'unternehmen']) &&
        nav.IT_SUPPORT.href === '/it-support' &&
        nav.REFERENZEN.href === '/referenzen',
);
pruefe('Leistungen: vier Geschäftsfelder, Einträge und Pfade exakt', gruppenPaare(nav.LEISTUNGEN) === JSON.stringify(SOLL.leistungen), gruppenPaare(nav.LEISTUNGEN));
pruefe('Leistungen: Gruppenüberschriften verlinken /leistungen#<Feld>', JSON.stringify(nav.LEISTUNGEN.map((g) => g.href)) === JSON.stringify(SOLL.leistungenAnker), nav.LEISTUNGEN.map((g) => g.href).join(', '));
pruefe(
    'Leistungen: zwei Spalten zu je zwei Gruppen (links IT und Telefonie, rechts Web und KI)',
    nav.LEISTUNGEN_SPALTEN.length === 2 && JSON.stringify(nav.LEISTUNGEN_SPALTEN.map((s) => s.map((g) => g.id))) === JSON.stringify([['it-infrastruktur', 'telefonie-kommunikation'], ['web-software', 'ki-automatisierung']]),
);
pruefe('Leistungen: Fusszeile «Alle Leistungen im Überblick» → /leistungen', paare([nav.LEISTUNGEN_UEBERSICHT]) === JSON.stringify([SOLL.leistungenFuss]));
pruefe('Leistungen = GESCHAEFTSFELDER aus src/lib/angebot.ts (eine Quelle)', JSON.stringify(nav.LEISTUNGEN.map((g) => g.links.map((l) => l.href))) === JSON.stringify(angebot.GESCHAEFTSFELDER.map((f) => f.leistungen.map((l) => l.href))));
pruefe(
    `Produkte: «Eigene Produkte» (${SOLL.produkte['Eigene Produkte'].length}, mit Gattungsbegriff) und «OneCall AI» (6), Einträge und Pfade exakt`,
    JSON.stringify(Object.fromEntries(nav.PRODUKTE_MENUE.map((g) => [g.titel, g.links.map((l) => (l.gattung ? [l.titel, l.href, l.gattung] : [l.titel, l.href]))]))) === JSON.stringify(SOLL.produkte),
    gruppenPaare(nav.PRODUKTE_MENUE),
);
pruefe('Produkte: Gruppenüberschriften verlinken /produkte und /ki-telefonassistent', JSON.stringify(nav.PRODUKTE_MENUE.map((g) => g.href)) === JSON.stringify(['/produkte', '/ki-telefonassistent']));
pruefe('Produkte: Fusszeile «Alle Produkte im Überblick» → /produkte', paare([nav.PRODUKTE_UEBERSICHT]) === JSON.stringify([SOLL.produkteFuss]));
pruefe('Produkte = PRODUKTE aus src/lib/angebot.ts (eine Quelle)', JSON.stringify(nav.PRODUKT_LINKS.map((l) => l.href)) === JSON.stringify(angebot.PRODUKTE.map((p) => p.href)));
pruefe('KI-Anruf testen → /ki-telefonassistent (Text aus KI_KARTE)', nav.KI_KARTE.titel === SOLL.kiKarte[0] && nav.KI_KARTE.href === SOLL.kiKarte[1] && nav.KI_KARTE.icon === 'PhoneCall');
pruefe('Unternehmen: Über uns, Partner, Blog, Kontakt', paare(nav.UNTERNEHMEN) === JSON.stringify(SOLL.unternehmen), liste(nav.UNTERNEHMEN));
pruefe('Erstgespräch → /kontakt', nav.ERSTGESPRAECH.titel === 'Kostenloses Erstgespräch' && nav.ERSTGESPRAECH.href === '/kontakt');

/* ---------------- kein «Für wen», keine Regionen, keine KI-Detailseiten ---------------- */
const links = nav.headerLinks();
const exporte = Object.keys(nav);
pruefe('keine Gruppe «Für wen»: keine Exporte BRANCHEN/REGION_GRUPPEN/KEINE_REGIONEN/DIREKTLINKS/KI_BEREICH', !['BRANCHEN', 'REGION_GRUPPEN', 'KEINE_REGIONEN', 'DIREKTLINKS', 'KI_BEREICH'].some((e) => exporte.includes(e)), exporte.join(','));
pruefe('keine Gruppe «Für wen»: kein Titel «Für wen» und keine Branchen-Anker (#betriebe, #anwendungsfaelle, #branchen)', !links.some((l) => /für wen/i.test(l.titel) || /#(betriebe|anwendungsfaelle|branchen)$/.test(l.href)) && !nav.LEISTE.some((x) => /für wen/i.test(x.titel)));
const regionsPfade = new Set(regionen().map((r) => r.pfad));
pruefe(`keine der ${regionsPfade.size} Regionsseiten im Header`, regionsPfade.size === 24 && !links.some((l) => regionsPfade.has(nav.pfadVon(l.href))), `${regionsPfade.size} Regionen`);
const kiDetail = [...ANWENDUNG_SLUGS.map((s) => `${KI_BASIS}/anwendungen/${s}`), ...BRANCHEN_SLUGS.map((s) => `${KI_BASIS}/branchen/${s}`), `${KI_BASIS}/vergleich`, `${KI_BASIS}/glossar`];
pruefe('Anwendungs- (5) und Branchen-Unterseiten (6), Vergleich und Glossar nicht im Header', kiDetail.length === 13 && !links.some((l) => kiDetail.includes(nav.pfadVon(l.href))));
pruefe('…aber weiter als Seiten vorhanden (keine Route entfernt)', kiDetail.every((p) => KI_SEITEN.some((s) => s.pfad === p)) && kiDetail.filter((p) => !p.includes('/anwendungen/') && !p.includes('/branchen/')).every(routeExistiert));

/* ---------------- Adressen ---------------- */
const zielPfade = [...new Set([...links.map((l) => nav.pfadVon(l.href)), ...nav.LEISTUNGEN.map((g) => nav.pfadVon(g.href)), ...nav.PRODUKTE_MENUE.map((g) => nav.pfadVon(g.href))])];
const tot = zielPfade.filter((p) => !routeExistiert(p) && !AUSSTEHEND.has(p));
const offen = zielPfade.filter((p) => !routeExistiert(p) && AUSSTEHEND.has(p)).map((p) => `${p} (${AUSSTEHEND.get(p)})`);
pruefe(`alle ${zielPfade.length} Header-Ziele sind bestehende Routen`, tot.length === 0, tot.length ? `fehlen: ${tot.join(', ')}` : `noch ausstehend: ${offen.join(', ') || 'keine'}`);
const quellen = new Set([...lies('next.config.ts').matchAll(/source:\s*'([^']+)'/g)].map((m) => m[1]));
pruefe('keine Weiterleitungsquelle im Header (jede Adresse direkt die Zielseite)', quellen.size > 0 && !links.some((l) => quellen.has(nav.pfadVon(l.href))));
pruefe('keine externen oder relativen Adressen', links.every((l) => l.href.startsWith('/') && !l.href.startsWith('//')));
const leistungsHrefs = nav.LEISTUNGEN.flatMap((g) => g.links.map((l) => l.href));
pruefe('Leistungen: keine Adresse doppelt (14)', new Set(leistungsHrefs).size === 14 && leistungsHrefs.length === 14);
pruefe('/telefonie (nur Weiterleitung) nicht im Header', !links.some((l) => nav.pfadVon(l.href) === '/telefonie'));
// Anker: Ziel-Id muss auf der Seite stehen (statisch im Quelltext)
const anker = [...new Set([...links.map((l) => l.href), ...nav.LEISTUNGEN.map((g) => g.href)].filter((h) => h.includes('#')))];
const ankerQuelle = {
    '/software-entwicklung': () => lies('src', 'app', '(website)', 'software-entwicklung', 'page.tsx'),
    '/leistungen': () => lies('src', 'app', '(website)', 'leistungen', 'page.tsx'),
};
const ankerFehlt = anker.filter((h) => {
    const [p, id] = h.split('#');
    const quelle = ankerQuelle[p]?.() ?? '';
    if (p === '/leistungen') return !/GESCHAEFTSFELDER/.test(quelle) || !/id=\{feld\.id\}/.test(quelle) || !angebot.GESCHAEFTSFELDER.some((f) => f.id === id);
    return !quelle.includes(`'${id}'`);
});
pruefe(`Anker im Header existieren auf der Zielseite (${anker.length})`, ankerFehlt.length === 0, ankerFehlt.join(', ') || anker.join(', '));

/* ---------------- Texte ---------------- */
const texte = [
    ...links.map((l) => l.titel),
    ...links.map((l) => l.gattung),
    ...nav.LEISTE.map((x) => x.titel),
    ...nav.LEISTUNGEN.map((g) => g.titel),
    ...nav.PRODUKTE_MENUE.map((g) => g.titel),
    nav.KI_KARTE.text,
    nav.KI_KARTE.aktion,
].filter(Boolean);
const mitZahl = texte.filter((t) => /\d/.test(t.replace(/\b3CX\b/g, '').replace(/Microsoft 365/g, '')));
pruefe('Texte ohne Zahlen (ausser 3CX, Microsoft 365)', mitZahl.length === 0, mitZahl.join(' | '));
pruefe('Texte ohne Superlative', !texte.some((t) => /\b(beste[nrs]?|führend\w*|top|nr\.?\s*1|einzig\w*|unschlagbar|garantiert|perfekt\w*|weltklasse|marktführer\w*|schnellste\w*|günstigste\w*)\b/i.test(t)));
pruefe('Texte ohne ß, ohne Gedankenstriche und ohne Dachmarke Elektro-Tel', !texte.some((t) => /ß|[–—]|Elektro-Tel/i.test(t)));
const mitBadge = [...new Set(links.filter((l) => l.badge).map((l) => `${l.titel}:${l.badge}`))].sort().join();
pruefe(
    CENTRAL_SICHTBAR ? 'Badge «Neu» nur bei OneCall AI und InfraOne Central' : 'Badge «Neu» nur bei OneCall AI (InfraOne Central ausgeblendet)',
    mitBadge === (CENTRAL_SICHTBAR ? 'InfraOne Central:Neu,OneCall AI:Neu' : 'OneCall AI:Neu') && nav.NEU === 'Neu',
    mitBadge,
);
pruefe(
    'keine Beschreibungstexte in den Menüdaten (erlaubt: titel, href, badge, icon; gattung nur bei Produkten)',
    links.every((l) => Object.keys(l).every((k) => ['titel', 'href', 'badge', 'icon', 'gattung'].includes(k))) && links.filter((l) => l.gattung).every((l) => nav.PRODUKT_LINKS.includes(l)),
);

/* ---------------- Icons ---------------- */
const ICON_SOLL = {
    'IT-Support': 'Headset',
    'IT-Systeme & Netzwerke': 'Server',
    'IT-Sicherheit': 'ShieldCheck',
    'Microsoft 365': 'Cloud',
    WLAN: 'Wifi',
    Videoüberwachung: 'Video',
    'Cloud-Telefonie': 'Phone',
    'Microsoft Teams Telefonie': 'Users',
    'OneCall AI': 'AudioLines',
    'Übersicht und Live-Test': 'AudioLines',
    Webdesign: 'Palette',
    'Software nach Mass': 'Code',
    'Digital Signage': 'Tv',
    'KI für KMU': 'Sparkles',
    'InfraOne Central': 'Boxes',
    // [11.12.2026] nur ohne Central (Feld «KI & Automatisierung»), wie «So funktioniert es»
    'KI-Integration': 'Workflow',
    Funktionen: 'ListChecks',
    'So funktioniert es': 'Workflow',
    Schweizerdeutsch: 'Languages',
    Preise: 'Tag',
    Branchen: 'Building2',
    'Über uns': 'Building2',
    Partner: 'Handshake',
    Blog: 'Newspaper',
    Kontakt: 'Mail',
    'KI-Anruf testen': 'PhoneCall',
};
const OHNE_ICON = [nav.LEISTUNGEN_UEBERSICHT, nav.PRODUKTE_UEBERSICHT, nav.ERSTGESPRAECH, nav.IT_SUPPORT, nav.REFERENZEN];
const mitIconPflicht = links.filter((l) => !OHNE_ICON.includes(l));
const ohneIcon = mitIconPflicht.filter((l) => !l.icon);
pruefe(`Icons: jeder Link in headerLinks() hat ein Icon (${mitIconPflicht.length} von ${links.length}; ohne: zwei Übersichten, Erstgespräch, Leistenknöpfe)`, ohneIcon.length === 0 && OHNE_ICON.every((l) => l && links.includes(l)), ohneIcon.map((l) => l.titel).join(', '));
pruefe('Icons: Ausnahmen tragen kein Icon', OHNE_ICON.every((l) => !l.icon));
const falscheIcons = mitIconPflicht.filter((l) => ICON_SOLL[l.titel] !== l.icon).map((l) => `${l.titel}: ${l.icon} statt ${ICON_SOLL[l.titel]}`);
pruefe('Icons: Zuordnung exakt (bisherige Icons aus AUFTRAG-114 unverändert, neu Users, Code, Sparkles, Boxes)', falscheIcons.length === 0, falscheIcons.join(', '));
pruefe('Icons: alle Namen in NAV_ICON_NAMEN', mitIconPflicht.every((l) => nav.NAV_ICON_NAMEN.includes(l.icon)) && Array.isArray(nav.NAV_ICON_NAMEN), [...new Set(mitIconPflicht.map((l) => l.icon))].join(','));
const lucideTypen = lies('node_modules', 'lucide-react', 'dist', 'lucide-react.d.ts');
const fehltInLucide = nav.NAV_ICON_NAMEN.filter((n) => !new RegExp(`declare const ${n}:| as ${n}[,} ]`).test(lucideTypen));
pruefe('Icons: jeder Name existiert in lucide-react (Deklaration oder Alias)', fehltInLucide.length === 0, fehltInLucide.join(', '));
const iconQuelle = lies('src', 'components', 'layout', 'nav-icons.tsx');
const mapBlock = /export const NAV_ICONS: Record<NavIconName, LucideIcon> = \{([\s\S]*?)\};/.exec(iconQuelle)?.[1] ?? '';
const mapNamen = mapBlock.split(/[\s,]+/).filter(Boolean);
pruefe('nav-icons.tsx: explizites Objekt NAV_ICONS mit genau den Namen aus NAV_ICON_NAMEN, kein `import * as`', JSON.stringify([...mapNamen].sort()) === JSON.stringify([...nav.NAV_ICON_NAMEN].sort()) && !/^import \* as/m.test(iconQuelle), mapNamen.join(','));
pruefe('Header.tsx nutzt NAV_ICONS aus nav-icons.tsx (keine zweite Icon-Tabelle)', /from '\.\/nav-icons'/.test(lies('src', 'components', 'layout', 'Header.tsx')) && !/const NAV_ICONS/.test(lies('src', 'components', 'layout', 'Header.tsx')));
pruefe('navigation.ts bleibt frei von React- und lucide-Importen', !/from 'react'|from 'lucide-react'/.test(lies('src', 'components', 'layout', 'navigation.ts')));

/* ---------------- eine Quelle: Startseite, Footer, /leistungen ---------------- */
const nutztAngebot = (datei) => existsSync(path.join(ROOT, datei)) && /from '@\/lib\/angebot'/.test(lies(datei));
pruefe('Footer liest die Geschäftsfelder aus src/lib/angebot.ts', nutztAngebot('src/components/layout/Footer.tsx'));
pruefe('/leistungen liest die Geschäftsfelder aus src/lib/angebot.ts', nutztAngebot('src/app/(website)/leistungen/page.tsx'));
pruefe('Startseite liest Geschäftsfelder und Produkte aus src/lib/angebot.ts', nutztAngebot('src/components/sections/home/GeschaeftsfelderSection.tsx') && nutztAngebot('src/components/sections/home/ProdukteSection.tsx'));

/* ---------------- Hervorhebung ---------------- */
pruefe('pfadVon schneidet Anker und Abfrage ab', nav.pfadVon('/software-entwicklung#software-nach-mass') === '/software-entwicklung' && nav.pfadVon('/kontakt?subject=x') === '/kontakt' && nav.pfadVon('/wlan') === '/wlan');
const beispiele = [
    ['/ki-telefonassistent', 'produkte'],
    ['/ki-telefonassistent/preise', 'produkte'],
    ['/ki-telefonassistent/branchen/garage', 'produkte'],
    ['/produkte', 'produkte'],
    ['/produkte/infraone-central', 'produkte'],
    ['/digital-signage', 'produkte'],
    ['/cloud-telefonie', 'leistungen'],
    ['/cloud-telefonie/3cx', 'leistungen'],
    ['/cloud-telefonie/ms-teams', 'leistungen'],
    ['/it-support', 'it-support'],
    ['/it-support/winterthur', 'it-support'],
    ['/referenzen', 'referenzen'],
    ['/referenzen/beispiel', 'referenzen'],
    ['/webdesign', 'leistungen'],
    ['/webdesign/zug', 'leistungen'],
    ['/wlan', 'leistungen'],
    ['/software-entwicklung', 'leistungen'],
    ['/leistungen', 'leistungen'],
    ['/partner', 'unternehmen'],
    ['/blog', 'unternehmen'],
    ['/blog/ein-beitrag', 'unternehmen'],
    ['/kontakt', 'unternehmen'],
    ['/', null],
    ['/impressum', null],
    ['/ai-information', null],
];
const falsch = beispiele.filter(([p, soll]) => nav.aktiverEintrag(p) !== soll);
pruefe(`aktiverEintrag: ${beispiele.length} Beispielpfade`, falsch.length === 0, falsch.map(([p, soll]) => `${p}: ${nav.aktiverEintrag(p)} statt ${soll}`).join(', '));
const regionSoll = { '/it-support': 'it-support', '/cloud-telefonie': 'leistungen', '/webdesign': 'leistungen' };
const regionFalsch = regionen().filter((r) => nav.aktiverEintrag(r.pfad) !== regionSoll[r.basis]);
pruefe('aktiverEintrag: alle 24 Regionsseiten → Eintrag ihrer Basis (IT-Support direkt, sonst Leistungen)', regionFalsch.length === 0, regionFalsch.map((r) => r.pfad).join(', '));

/* ---------------- toter Code ---------------- */
function dateien(d) {
    return readdirSync(d).flatMap((n) => {
        const p = path.join(d, n);
        return statSync(p).isDirectory() ? dateien(p) : /\.(ts|tsx)$/.test(n) ? [p] : [];
    });
}
const reste = dateien(path.join(ROOT, 'src')).filter((p) => /ladeNavRegionen|lib\/nav-regionen|NavRegionen/.test(readFileSync(p, 'utf8')));
pruefe('toter Code entfernt: lib/nav-regionen.ts und ladeNavRegionen nirgends mehr im Quelltext', !existsSync(path.join(ROOT, 'src', 'lib', 'nav-regionen.ts')) && reste.length === 0, reste.join(', '));
const alteExporte = ['KI_MENUE', 'CLOUD_TELEFONIE', 'CLOUD_TELEFONIE_HREF', 'CLOUD_TELEFONIE_LEISTE', 'aktivePanelId'];
const alteVerweise = dateien(path.join(ROOT, 'src')).filter((p) => alteExporte.some((e) => new RegExp(`\\b${e}\\b`).test(readFileSync(p, 'utf8'))));
pruefe('alte Navigationsexporte (KI_MENUE, CLOUD_TELEFONIE*, aktivePanelId) nirgends mehr verwendet', !alteExporte.some((e) => exporte.includes(e)) && alteVerweise.length === 0, alteVerweise.join(', '));

console.log(`\n${ok}/${ok + fehl} bestanden`);
process.exit(fehl ? 1 : 0);
