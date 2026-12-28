#!/usr/bin/env node
/**
 * Prüft die fertig gebauten Seiten (.next/server/app) auf den Stand der beiden Schalter:
 * ohne Schalter kein Verweis auf das Konto, das Gespräch im Browser oder den Kalender, Beratung und Rückruf aber da.
 *
 *   npm run build && node scripts/onecall-ausgabe-test.mjs aus|an
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modus = process.argv[2];
if (modus !== 'aus' && modus !== 'an') {
    console.error('Aufruf: node scripts/onecall-ausgabe-test.mjs aus|an');
    process.exit(2);
}
let ok = 0;
let rot = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) return void ok++;
    rot++;
    console.log(`ROT  ${name}${detail ? `  →  ${detail}` : ''}`);
}
const APP = path.join(ROOT, '.next/server/app');
const seiten = readdirSync(APP, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith('.html')).map((d) => path.join(d.parentPath, d.name));
const name = (f) => path.relative(APP, f).replaceAll('\\', '/');
const sichtbar = (html) => html.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/<style\b[\s\S]*?<\/style>/g, ' ');
const text = (html) => sichtbar(html).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');

const VERSPRECHEN = /onecall\.infraone\.ch|OneCall-Konto|Konto eröffnen|Ihr Konto\b|kostenloses Konto|Im Browser sprechen|(?:direkt )?im Browser mit ihm|Gespräch im Browser|Termin wählen|Jetzt starten|Beratungstermin/i;
pruefe('Seiten gefunden', seiten.length > 30, String(seiten.length));
for (const f of seiten) {
    const html = readFileSync(f, 'utf8');
    const treffer = VERSPRECHEN.exec(`${sichtbar(html)}\n${text(html)}\n${jsonLd(html)}`);
    if (modus === 'aus') pruefe(`${name(f)}: kein Versprechen zu Konto, Browser-Gespräch oder Kalender`, !treffer, treffer?.[0]);
}
const lies = (p) => readFileSync(path.join(APP, `${p}.html`), 'utf8');
for (const p of ['ki-telefonassistent', 'ki-telefonassistent/preise', 'ki-telefonassistent/so-funktioniert-es', 'ki-telefonassistent/faq']) {
    const html = lies(p);
    pruefe(`${p}: Beratung mit Bild und Rückruf`, /data-beratung=""/.test(html) && /beratung-aladdin-avci/.test(html) && /Rückruf/.test(text(html)));
    pruefe(`${p}: ${modus === 'aus' ? 'Telefon, E-Mail und Anfrage' : 'Kalender'}`, modus === 'aus' ? /data-beratung-direkt=""/.test(html) && /href="tel:\+41522221818"/.test(html) && /href="mailto:info@infraone\.ch"/.test(html) && /Beratung anfragen/.test(text(html)) : /https:\/\/onecall\.infraone\.ch\/konto\/beratung/.test(html) && /Termin wählen/.test(text(html)));
}
const preise = lies('ki-telefonassistent/preise');
pruefe('Preise: Monat und Jahr in der Ausgabe', ['CHF 49', 'CHF 41.65', 'CHF 149', 'CHF 126.65', 'CHF 299', 'CHF 254.15'].every((b) => text(preise).includes(b)));
pruefe('Preise: Knöpfe je Abo', modus === 'aus' ? /href="#anfrage-starter"/.test(preise) && /href="#anfrage-starter-jahr"/.test(preise) && /id="anfrage-starter-jahr"/.test(preise) : /konto\/registrieren\?paket=starter&amp;abo=jahr/.test(preise));

const kopf = JSON.stringify(JSON.parse(readFileSync(path.join(ROOT, '.next/routes-manifest.json'), 'utf8')).headers);
pruefe('Kopfzeilen: Mikrofon und Sprachdienst passend zum Schalter', modus === 'aus' ? /microphone=\(\)/.test(kopf) && !/wss:/.test(kopf) : /microphone=\(self\)/.test(kopf) && /wss:\/\/onecall\.infraone\.ch/.test(kopf));
for (const f of ['llms.txt', 'llms-full.txt']) pruefe(`${f}: nennt weder Konto noch Browser-Gespräch`, !VERSPRECHEN.test(readFileSync(path.join(ROOT, 'public', f), 'utf8')));

console.log(`\nonecall-ausgabe-test (${modus}): ${ok} grün, ${rot} rot`);
process.exit(rot ? 1 : 0);
