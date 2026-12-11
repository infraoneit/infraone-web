#!/usr/bin/env node
/**
 * telefonie-preise-test.mjs (10.12.2026) — Rechentest für src/lib/telefonie-paket.ts.
 *
 * Anlass: Der Kostenrechner zählte eine «vPBX Grundgebühr» zusätzlich zum Benutzerpaket
 * (doppelt). Dieser Test rechnet jede Kombination gegen die offizielle Preisliste nach:
 * - peoplefone.com «Kostenübersicht peoplefone vPBX», 24 Monate, inkl. MwSt. (abgerufen 10.12.2026):
 *   BASIC 1–5 = 15, 6–10 = 25 · PLUS 1–5 = 25, 6–10 = 35, 11–20 = 55, 21–30 = 75
 * - Softphone BASIC 2 pro Benutzer · FLAT CH 19 / CH & EU 22 pro Paket, ab 2 Benutzern
 * - Rufnummern 1 = 5, 2–5 = 10, 6–10 = 15, 11–20 = 30
 * - iway (Inhaber 10.12.2026): 1 Gbit/s 45, 10 Gbit/s 49 · feste IP 10
 * Dazu: Die Zahlen in den Seitentexten müssen dem Rechner entsprechen.
 *
 *   node scripts/telefonie-preise-test.mjs
 */
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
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

const t = await import(pathToFileURL(path.join(ROOT, 'src/lib/telefonie-paket.ts')).href);
const lies = (p) => readFileSync(path.join(ROOT, p), 'utf8');

let ok = 0;
let rot = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) {
        ok++;
    } else {
        rot++;
        console.log(`ROT  ${name}${detail ? `  →  ${detail}` : ''}`);
    }
}
const summe = (e) => t.berechneInfraOnePaket(e)?.summe ?? null;

/* ---------- 1) Unabhängige Preisliste (von Hand aus den Quellen abgeschrieben) ---------- */
function listenpreisAnlage(modell, n) {
    if (modell === 'basic') return n <= 5 ? 15 : n <= 10 ? 25 : null;
    return n <= 5 ? 25 : n <= 10 ? 35 : n <= 20 ? 55 : n <= 30 ? 75 : null;
}
const DID = { 1: 5, 5: 10, 10: 15, 20: 30 };
const NETZ = { kein: 0, '1g': 45, '10g': 49 };

function erwartet({ modell, benutzer, flatrate, flatPakete = 1, softphones = 0, rufnummern = 5, internet = 'kein', festeIp = false }) {
    if (benutzer < 1 || benutzer > 30) return null;
    const anlage = listenpreisAnlage(modell, benutzer);
    if (anlage === null) return null;
    let s = anlage;
    if (modell === 'basic') s += 2 * Math.min(Math.max(softphones, 0), benutzer);
    if (flatrate !== 'keine' && benutzer >= 2) {
        s += (flatrate === 'ch' ? 19 : 22) * Math.min(Math.max(flatPakete, 1), benutzer);
    }
    s += DID[rufnummern];
    s += NETZ[internet];
    if (internet !== 'kein' && festeIp) s += 10;
    return s;
}

/* ---------- 2) Vollständiger Abgleich aller Kombinationen ---------- */
let kombis = 0;
let abweichungen = 0;
let erste = '';
for (const modell of ['basic', 'plus']) {
    for (let benutzer = 0; benutzer <= 35; benutzer++) {
        for (const flatrate of ['keine', 'ch', 'cheu']) {
            for (const flatPakete of [1, 2, 5, 99]) {
                for (const softphones of [0, 3, 99]) {
                    for (const rufnummern of [1, 5, 10, 20]) {
                        for (const internet of ['kein', '1g', '10g']) {
                            for (const festeIp of [false, true]) {
                                const e = { modell, benutzer, flatrate, flatPakete, softphones, rufnummern, internet, festeIp };
                                kombis++;
                                const ist = summe(e);
                                const soll = erwartet(e);
                                if (ist !== soll) {
                                    abweichungen++;
                                    if (!erste) erste = `${JSON.stringify(e)} ist ${ist}, soll ${soll}`;
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
pruefe(`Alle ${kombis} Kombinationen stimmen mit der Preisliste überein`, abweichungen === 0, `${abweichungen} Abweichungen, erste: ${erste}`);

/* ---------- 3) Handgerechnete Einzelfälle ---------- */
const fall = (name, eingabe, soll) => pruefe(`${name} = ${soll}`, summe(eingabe) === soll, `ist ${summe(eingabe)}`);

// Vergleichswert von cloud-telefonanlagen.ch (Vorgabe dort: PLUS, 24 Monate, 10 Benutzer, 5 Nummern, Minutentarif → CHF 45)
fall('PLUS 10 Benutzer, Minutentarif, 5 Nummern (wie cloud-telefonanlagen.ch)', { modell: 'plus', benutzer: 10, flatrate: 'keine', rufnummern: 5 }, 45);
// Der alte Fehler: 5 Benutzer kosteten 15 + 25 = 40 statt 25 (PLUS) bzw. 15 (BASIC)
fall('PLUS 5 Benutzer, nur Anlage + Nummernblock 2–5', { modell: 'plus', benutzer: 5, flatrate: 'keine', rufnummern: 5 }, 35);
fall('BASIC 5 Benutzer + 1 Rufnummer (kleinstes Setup)', { modell: 'basic', benutzer: 5, flatrate: 'keine', rufnummern: 1 }, 20);
fall('BASIC 1 Benutzer + 1 Rufnummer', { modell: 'basic', benutzer: 1, flatrate: 'keine', rufnummern: 1 }, 20);
// Beispielpaket der Website: 20 Benutzer PLUS, 10 Nummern, Flat CH+EU, 1 Gbit/s + feste IP
fall('Komplettpaket 20 Benutzer (55 + 22 + 15 + 45 + 10)', { modell: 'plus', benutzer: 20, flatrate: 'cheu', rufnummern: 10, internet: '1g', festeIp: true }, 147);
// FAQ: 5 Benutzer, Flat CH+EU, 1 Rufnummer
fall('FAQ BASIC 5 Benutzer, Flat CH+EU, 1 Nummer (15 + 22 + 5)', { modell: 'basic', benutzer: 5, flatrate: 'cheu', rufnummern: 1 }, 42);
fall('FAQ PLUS 5 Benutzer, Flat CH+EU, 1 Nummer (25 + 22 + 5)', { modell: 'plus', benutzer: 5, flatrate: 'cheu', rufnummern: 1 }, 52);
// Regionsseiten
fall('Rapperswil: PLUS 5 Benutzer, Flat CH+EU, 3 Nummern (25 + 22 + 10)', { modell: 'plus', benutzer: 5, flatrate: 'cheu', rufnummern: 5 }, 57);
fall('Regionen: BASIC 10 Benutzer, Flat CH+EU, 5 Nummern (25 + 22 + 10)', { modell: 'basic', benutzer: 10, flatrate: 'cheu', rufnummern: 5 }, 57);
fall('Regionen: PLUS 10 Benutzer, Flat CH+EU, 5 Nummern (35 + 22 + 10)', { modell: 'plus', benutzer: 10, flatrate: 'cheu', rufnummern: 5 }, 67);
fall('Kombi BASIC 10 Benutzer + 1 Gbit/s + feste IP (57 + 45 + 10)', { modell: 'basic', benutzer: 10, flatrate: 'cheu', rufnummern: 5, internet: '1g', festeIp: true }, 112);
fall('Kombi PLUS 10 Benutzer + 1 Gbit/s + feste IP (67 + 45 + 10)', { modell: 'plus', benutzer: 10, flatrate: 'cheu', rufnummern: 5, internet: '1g', festeIp: true }, 122);
// Stufen PLUS
fall('PLUS 11 Benutzer (Stufe 11–20), 1 Nummer', { modell: 'plus', benutzer: 11, flatrate: 'keine', rufnummern: 1 }, 60);
fall('PLUS 21 Benutzer (Stufe 21–30), 1 Nummer', { modell: 'plus', benutzer: 21, flatrate: 'keine', rufnummern: 1 }, 80);
fall('PLUS 30 Benutzer (Stufe 21–30), 1 Nummer', { modell: 'plus', benutzer: 30, flatrate: 'keine', rufnummern: 1 }, 80);
// iway
fall('Internet 1 Gbit/s allein zur Anlage (25 + 5 + 45)', { modell: 'plus', benutzer: 3, flatrate: 'keine', rufnummern: 1, internet: '1g' }, 75);
fall('Internet 10 Gbit/s allein zur Anlage (25 + 5 + 49)', { modell: 'plus', benutzer: 3, flatrate: 'keine', rufnummern: 1, internet: '10g' }, 79);
fall('Feste IP ohne Internet wird nicht verrechnet', { modell: 'plus', benutzer: 3, flatrate: 'keine', rufnummern: 1, internet: 'kein', festeIp: true }, 30);
// Flat-Pakete und Softphones
fall('3 Flat-Pakete CH (25 + 3 × 19 + 10)', { modell: 'plus', benutzer: 5, flatrate: 'ch', flatPakete: 3, rufnummern: 5 }, 92);
fall('Flat für 1 Benutzer ist nicht buchbar (25 + 5)', { modell: 'plus', benutzer: 1, flatrate: 'ch', rufnummern: 1 }, 30);
fall('BASIC mit 5 Softphones (15 + 5 × 2 + 5)', { modell: 'basic', benutzer: 5, flatrate: 'keine', softphones: 5, rufnummern: 1 }, 30);
fall('PLUS: Softphones inklusive, auch wenn angegeben (25 + 5)', { modell: 'plus', benutzer: 5, flatrate: 'keine', softphones: 5, rufnummern: 1 }, 30);
// Grenzen
pruefe('BASIC mit 11 Benutzern: keine Summe', summe({ modell: 'basic', benutzer: 11, flatrate: 'keine' }) === null);
pruefe('31 Benutzer: Offerte statt Summe', summe({ modell: 'plus', benutzer: 31, flatrate: 'keine' }) === null);
pruefe('0 Benutzer: keine Summe', summe({ modell: 'plus', benutzer: 0, flatrate: 'keine' }) === null);

// Keine Position «Grundgebühr» mehr, Summe = Summe der Positionen
{
    const p = t.berechneInfraOnePaket({ modell: 'plus', benutzer: 20, flatrate: 'cheu', rufnummern: 10, internet: '1g', festeIp: true });
    pruefe('Keine Position «Grundgebühr» im Paket', p.positionen.every((x) => !/Grundgeb/i.test(x.label)), p.positionen.map((x) => x.label).join(' | '));
    pruefe('Genau eine Position für die Telefonanlage', p.positionen.filter((x) => /vPBX/.test(x.label)).length === 1);
    pruefe('Summe = Summe der Positionen', p.summe === p.positionen.reduce((s, x) => s + x.preis, 0));
    pruefe('Fünf Positionen im Komplettpaket', p.positionen.length === 5, String(p.positionen.length));
}
pruefe('Konstanten iway: 45 / 49', t.PREIS_INTERNET_1GBIT === 45 && t.PREIS_INTERNET_10GBIT === 49);

/* ---------- 4) Seitentexte stimmen mit dem Rechner überein ---------- */
const hub = lies('src/app/(website)/cloud-telefonie/page.tsx');
const region = lies('src/components/pages/CloudTelefonieContent.tsx');
const daten = lies('src/data/telefonie.ts');
const rechner = lies('src/components/tools/SupportKostenRechner.tsx');
const llms = lies('public/llms.txt');
const llmsVoll = lies('public/llms-full.txt');
const blog = lies('content/blog/cloud-telefonanlage-vs-on-premise/content.mdoc');
const regionsJson = ['rapperswil', 'schaffhausen', 'st-gallen', 'thurgau', 'winterthur', 'zuerich'].map((r) => [r, lies(`content/leistungen/cloud-telefonie-regions/${r}.json`)]);

pruefe('Hub: Beispielpaket zeigt CHF 147.–', hub.includes('CHF 147.–') && !hub.includes('CHF 176'));
pruefe('Hub: Meta-Description nennt CHF 147/Monat', /description: '[^']*CHF 147\/Monat/.test(hub));
{
    const m = hub.match(/description: '([^']*)'/);
    pruefe('Hub: Meta-Description höchstens 160 Zeichen', !!m && m[1].length <= 160, m ? String(m[1].length) : 'nicht gefunden');
}
pruefe('Hub: Kombi Internet + feste IP = CHF 55', hub.includes('1 Gbit/s + feste IP = CHF 55.–/Mo') && !hub.includes('CHF 59'));
pruefe('Hub: Aufschlüsselung 55 + 22 + 15 + 45 + 10 ergibt 147', hub.includes('vPBX Plus CHF 55 · Flatrate CH+EU CHF 22 · Rufnummern CHF 15 · Internet CHF 45 · feste IP CHF 10') && 55 + 22 + 15 + 45 + 10 === 147);
pruefe('Regionsvorlage: Beispielpaket CHF 147.–', region.includes('CHF 147.–') && !region.includes('CHF 176'));
pruefe('Regionsvorlage: kleinstes Setup CHF 20', region.includes('starten bei CHF 20 pro Monat') && !region.includes('CHF 45 pro Monat'));
pruefe('Regionsvorlage: Softphone CHF 2 pro Benutzer', region.includes("'CHF 2.–/User/Monat (bei vPBX Plus inklusive)'"));
pruefe('Daten: FAQ nennt CHF 42 und CHF 52', daten.includes('vPBX Basic CHF 42 pro Monat, mit vPBX Plus CHF 52') && !daten.includes('CHF 67'));
pruefe('Daten: Internet 1 Gbit/s CHF 45.–', daten.includes("{ name: 'Internet 1 Gbit/s', price: 'CHF 45.–' }"));
pruefe('Daten: Internet 10 Gbit/s CHF 49.–', daten.includes("{ name: 'Internet 10 Gbit/s', price: 'CHF 49.–' }"));
pruefe('Daten: Preistabelle BASIC 15/25 und PLUS 25/35/55/75', ['CHF 15.–', 'CHF 25.–', 'CHF 35.–', 'CHF 55.–', 'CHF 75.–'].every((x) => daten.includes(x)));
pruefe('Rechner: keine Grundgebühr-Position, kein alter Internet-Schalter', !/Grundgeb/.test(rechner) && !rechner.includes('internetDazu'));
pruefe('llms.txt: 45 / 49 und Beispiel 147', llms.includes('1 Gbit/s CHF 45.-/Monat, 10 Gbit/s CHF 49.-/Monat') && llms.includes('CHF 147.-/Monat') && !llms.includes('151'));
pruefe('llms-full.txt: Beispiel 147', llmsVoll.includes('= CHF 147 pro Monat') && !llmsVoll.includes('CHF 151'));
pruefe('Blog: 20 Benutzer = CHF 55, Internet CHF 55, Summen neu', blog.includes('| CHF 55 | CHF 3\'300 |') && blog.includes("**CHF 10'820**") && blog.includes("**CHF 29'400**") && !blog.includes('CHF 59'));
pruefe('Blog: Summe Cloud 2000 + 3300 + 900 + 1320 + 3300 = 10820', 2000 + 3300 + 900 + 1320 + 3300 === 10820);
pruefe('Blog: Summe On-Premise 3500 + 4000 + 12000 + 3600 + 1500 + 3300 + 1500 = 29400', 3500 + 4000 + 12000 + 3600 + 1500 + 3300 + 1500 === 29400);
pruefe('Blog: Faktor 29400 / 10820 gerundet 2,7', (29400 / 10820).toFixed(1) === '2.7' && blog.includes('Faktor 2,7'));
for (const [name, inhalt] of regionsJson) {
    pruefe(`Region ${name}: keine alten Beträge (70 bis 90, 141, 72)`, !/70 bis 90|CHF 141|CHF 72/.test(inhalt));
    pruefe(`Region ${name}: gültiges JSON`, (() => { try { JSON.parse(inhalt); return true; } catch { return false; } })());
}
pruefe('Region schaffhausen/winterthur: Kombi CHF 112 bis 122', regionsJson.filter(([n]) => n === 'schaffhausen' || n === 'winterthur').every(([, i]) => i.includes('CHF 112 bis 122')));

/* ---------- 5) KI-Telefonassistent: Preise inkl. MwSt. ---------- */
const ki = await import(pathToFileURL(path.join(ROOT, 'src/lib/ki-telefonassistent-preise.ts')).href);
pruefe('KI: MWST_HINWEIS = «inkl. MwSt.»', ki.MWST_HINWEIS === 'inkl. MwSt.');
pruefe('KI: Beträge unverändert (49 / 149 / 299, Einrichtung 490, Minute 0.45)', ki.PAKETE[0].preisMonat === 49 && ki.PAKETE[1].preisMonat === 149 && ki.PAKETE[2].preisMonat === 299 && ki.EINRICHTUNG_EINMALIG === 490 && ki.PREIS_ZUSATZMINUTE === 0.45);
const kiDateien = [
    'src/lib/ki-telefonassistent-preise.ts',
    'src/components/ki-telefonassistent/Preise.tsx',
    'src/components/ki-telefonassistent/inhalte/faq.ts',
    'src/app/(website)/ki-telefonassistent/preise/page.tsx',
    'src/lib/seo/schema.ts',
    'public/llms.txt',
    'public/llms-full.txt',
];
// [11.12.2026] Inhaber: nur KI-Telefonassistent und Cloud-Telefonie sind inkl. MwSt.; IT-Support, Webdesign und Signage
// stehen in llms*.txt jetzt ausdrücklich mit «exkl. MwSt.». In diesen zwei Dateien zählen darum nur die Zeilen zum KI-Assistenten.
const nurKiZeilen = (d, t) => (/llms/.test(d) ? t.split('\n').filter((z) => /KI-Telefonassistent|OneCall|Gespraechsminute|Lite CHF 49/.test(z)).join('\n') : t);
for (const d of kiDateien) pruefe(`KI: kein «exkl. MwSt.» mehr in ${d}${/llms/.test(d) ? ' (Zeilen zum KI-Assistenten)' : ''}`, !/exkl\. MwSt/.test(nurKiZeilen(d, lies(d))));
pruefe('KI: JSON-LD valueAddedTaxIncluded true', /valueAddedTaxIncluded: true/.test(lies('src/lib/seo/schema.ts')) && !/valueAddedTaxIncluded: false/.test(lies('src/lib/seo/schema.ts')));
{
    const preise = lies('src/components/ki-telefonassistent/Preise.tsx');
    const treffer = (preise.match(/\{MWST_HINWEIS\}/g) ?? []).length;
    pruefe('KI: MwSt-Hinweis bei Paketen, Einrichtung, Zusatzminute und im Teaser (mind. 3 Stellen im Markup)', treffer >= 3, String(treffer));
}
pruefe('KI: llms.txt nennt inkl. MwSt. samt Einrichtung und Zusatzminuten', llms.includes('alle Preise inkl. MwSt. (auch Einrichtung und Zusatzminuten)'));

console.log(`\n${ok} grün, ${rot} rot`);
process.exit(rot === 0 ? 0 : 1);
