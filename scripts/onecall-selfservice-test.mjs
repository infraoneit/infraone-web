#!/usr/bin/env node
/**
 * Selbstbedienung OneCall (28.12.2026), ohne Netz: Aufgabenwahl, Schein fürs Browser-Gespräch, Preise monatlich und
 * jährlich, Rückruf, Abschluss und Schalter. Erwartete Werte stehen hier ausgeschrieben, so wie
 * mit dem Konto vereinbart.
 *
 *   node scripts/onecall-selfservice-test.mjs
 */
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
registerHooks({
    resolve(s, k, weiter) {
        const x = s.startsWith('@/') ? pathToFileURL(path.join(ROOT, 'src', s.slice(2))).href : s;
        try {
            return weiter(x, k);
        } catch (e) {
            if ((x.startsWith('.') || x.startsWith('file:')) && !/\.[cm]?[jt]sx?$/.test(x)) return weiter(x + '.ts', k);
            throw e;
        }
    },
});
const lade = (p, marke = '') => import(pathToFileURL(path.join(ROOT, p)).href + marke);
const lies = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const ohneKommentare = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
let ok = 0;
let rot = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) return void ok++;
    rot++;
    console.log(`ROT  ${name}${detail ? `  →  ${detail}` : ''}`);
}
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- 1) Aufgaben ---------- */
const A = await lade('src/lib/demo/aufgaben.ts');
const VERTRAG = [
    ['auskunft', 'Fragen beantworten', 'Fragen zu Angebot, Öffnungszeiten und Standort aus den Firmenangaben beantworten'],
    ['rueckruf', 'Rückruf aufnehmen', 'Rückruf: zuerst das Anliegen klären, dann Name und gewünschte Zeit aufnehmen'],
    ['termin', 'Terminwunsch aufnehmen', 'Terminwunsch: Anliegen, Tag und ungefähre Zeit aufnehmen, nichts verbindlich zusagen'],
    ['offerte', 'Offertanfrage aufnehmen', 'Offerte: Vorhaben, Ort und Zeitrahmen klären, dann Name aufnehmen, keinen Preis zusagen'],
    ['stoerung', 'Störung melden', 'Störung: fragen, was seit wann nicht geht und wie dringend es ist, dann Rückruf aufnehmen'],
    ['notfall', 'Notfall erkennen', 'Dringendes sofort erkennen, Ort und Lage kurz klären und als dringend kennzeichnen'],
    ['bestellung', 'Bestellung aufnehmen', 'Bestellung oder Reservation: Was, Menge oder Personen, Tag und Name aufnehmen'],
];
pruefe('Aufgaben: Schlüssel, Titel und Anweisungen wie im Konto', gleich(A.AUFGABEN.map((a) => [a.id, a.titel, a.anweisung]), VERTRAG));
pruefe('Aufgaben: Anweisungen höchstens 120 Zeichen', A.AUFGABEN.every((a) => a.anweisung.length <= 120));
pruefe('Aufgaben: Beschreibungen kurz, ohne Punkt, kein ß', A.AUFGABEN.every((a) => a.beschreibung.length <= 34 && !/[.ß]/.test(a.beschreibung)));
for (const [branche, dritte] of [['restaurant', 'bestellung'], ['weinhandel', 'bestellung'], ['elektro', 'stoerung'], ['sanitaer', 'stoerung'], ['it', 'stoerung'], ['maler', 'offerte'], ['treuhand', 'termin'], ['arztpraxis', 'termin'], ['', 'termin'], [null, 'termin'], ['kmu', 'termin']]) {
    const v = A.vorwahlAufgaben(branche);
    pruefe(`Vorwahl «${branche}»: genau drei, darunter ${dritte}`, v.length === 3 && v.includes('auskunft') && v.includes('rueckruf') && v.includes(dritte), v.join(','));
}
pruefe('Prüfung: fehlendes Feld ist keine Auswahl', A.pruefeAufgaben(undefined) === undefined);
pruefe('Prüfung: gültige Auswahl wird geordnet', gleich(A.pruefeAufgaben(['termin', 'auskunft']), ['auskunft', 'termin']));
for (const falsch of [null, '', 'auskunft', {}, [], ['wein'], ['auskunft', 'auskunft'], ['auskunft', '__proto__'], ['auskunft', 1], Array(8).fill('auskunft'), [['auskunft']]]) {
    pruefe(`Prüfung: ${JSON.stringify(falsch)} abgewiesen`, A.pruefeAufgaben(falsch) === null);
}

/* ---------- 2) Gesprächsleitfaden ---------- */
const { gespraechsProfil } = await lade('src/lib/demo/gespraech.ts');
const wissen = Array.from({ length: 8 }, (_, i) => ({ thema: 'website', frage: `Frage ${i}?`, antwort: `Antwort ${i}.` }));
const profil = {
    firma: 'Muster AG', website: 'https://muster-ag.ch', assistent_name: 'Mia', branche: 'treuhand', telefon: '+41521234567', email: 'info@muster-ag.ch',
    adresse: 'Musterweg 1, 8400 Winterthur', oeffnungszeiten_text: 'Mo bis Fr 8 bis 17 Uhr', firma_text: 'Treuhand für KMU.', faehigkeiten: ['Produkte erklären', 'Anliegen aufnehmen'],
    wissen, logo_url: null, farben: { primaer: '#112233', sekundaer: '#001122' }, stimme: 'Aoede',
};
const alleIds = A.AUFGABEN.map((a) => a.id);
for (const wahl of [['auskunft'], ['auskunft', 'rueckruf', 'termin'], alleIds]) {
    const g = gespraechsProfil(profil, wahl);
    pruefe(`Leitfaden mit ${wahl.length} Aufgaben: alle Anweisungen drin, Grenzen eingehalten`, A.anweisungenFuer(wahl).every((x) => g.faehigkeiten.includes(x)) && g.faehigkeiten.length <= 10 && g.faehigkeiten.every((x) => x.length <= 120));
    pruefe(`Leitfaden mit ${wahl.length} Aufgaben: abgewählte fehlen, Wissen unverändert`, !A.AUFGABEN.some((a) => !wahl.includes(a.id) && g.faehigkeiten.includes(a.anweisung)) && gleich(g.wissen, wissen));
}
pruefe('Karte: höchstens vier Zeilen, Rest wird gezählt', A.aufgabenZeilen(alleIds, false).length === 4 && /4 weitere/.test(A.aufgabenZeilen(alleIds, false)[3]) && A.aufgabenZeilen(['auskunft'], true)[0] === 'Answers questions');

/* ---------- 3) Schein ---------- */
const S = await lade('src/lib/demo/schein.ts');
const schluessel = 'nur-fuer-den-test-1234';
const jetzt = new Date('2026-12-28T10:00:00Z');
const schein = S.stelleScheinAus({ profil: gespraechsProfil(profil, ['auskunft', 'termin']), sprache: 'dialekt_auto', schluessel, jetzt });
const inhalt = JSON.parse(Buffer.from(schein.daten, 'base64url').toString('utf8'));
pruefe('Schein: base64url ohne «=»', /^[A-Za-z0-9_-]+$/.test(schein.daten));
pruefe('Schein: Signatur HMAC-SHA256 hex', schein.sig === createHmac('sha256', schluessel).update(schein.daten).digest('hex') && /^[0-9a-f]{64}$/.test(schein.sig));
pruefe('Schein: genau die vereinbarten Felder', gleich(Object.keys(inhalt), ['v', 'id', 'quelle', 'bis', 'sprache', 'max_s', 'profil']) && inhalt.v === 1 && inhalt.quelle === 'website' && inhalt.sprache === 'dialekt_auto');
pruefe('Schein: Kennung b-JJJJMMTT-16', /^b-20261228-[a-z0-9]{16}$/.test(inhalt.id), inhalt.id);
pruefe('Schein: höchstens 180 s gültig, Dauer 60 bis 300', inhalt.bis - jetzt.getTime() / 1000 > 0 && inhalt.bis - jetzt.getTime() / 1000 <= 180 && inhalt.max_s >= 60 && inhalt.max_s <= 300);
pruefe('Schein: Profil in den Grenzen von DemoProfil', inhalt.profil.wissen.length >= 5 && inhalt.profil.wissen.length <= 30 && inhalt.profil.faehigkeiten.length <= 10);
const zweiter = JSON.parse(Buffer.from(S.stelleScheinAus({ profil, sprache: 'englisch', schluessel, jetzt }).daten, 'base64url').toString('utf8'));
pruefe('Schein: jede Kennung nur einmal', zweiter.id !== inhalt.id);
pruefe('Schein: zu wenig Wissen ergibt keinen Schein', S.stelleScheinAus({ profil: { ...profil, wissen: wissen.slice(0, 4) }, sprache: 'englisch', schluessel }) === null);
pruefe('Schein: ohne oder mit kurzem Schlüssel gesperrt', S.scheinSchluessel({}) === null && S.scheinSchluessel({ DEMO_TOKEN: 'kurz' }) === null && S.scheinSchluessel({ DEMO_TOKEN: schluessel }) === schluessel);
const route = ohneKommentare(lies('src/app/api/demo/stimme/route.ts'));
const pos = (muster) => route.search(muster);
const kette = [/BROWSER_STIMME_AKTIV\) return/, /body\.honigtopf/, /body\.einwilligung !== true/, /pruefeAufgaben\(/, /scheinSchluessel\(\)/, /leseScan\(/, /pruefeBindung\(/, /pruefeTurnstileToken\(/, /anrufReservieren\(/].map(pos);
pruefe('Route: Schutzprüfungen vollständig und in der Reihenfolge des Testanrufs', kette.every((p, i) => p > 0 && (i === 0 || p > kette[i - 1])), kette.join(','));
pruefe('Route: gleiche Turnstile-Aktion wie der Testanruf, Schlüssel nie in der Antwort', /TURNSTILE_AKTION_ANRUF/.test(route) && !/antwort\([^)]*schluessel/.test(route));

/* ---------- 4) Preise ---------- */
const P = await lade('src/lib/ki-telefonassistent-preise.ts');
for (const [id, monat, proMonat, jahr, minuten] of [['lite', 'CHF 49', 'CHF 41.65', '499.80', 100], ['starter', 'CHF 149', 'CHF 126.65', "1'519.80", 500], ['business', 'CHF 299', 'CHF 254.15', "3'049.80", 1500]]) {
    const p = P.PAKETE.find((x) => x.id === id);
    pruefe(`Preis ${id}: Monat, Jahr je Monat, Jahresbetrag, Minuten`, P.paketPreisText(p) === monat && P.paketJahrText(p) === proMonat && P.chf(P.jahresPreis(p.preisMonat).jahr) === jahr && p.minuten === minuten, `${P.paketPreisText(p)} ${P.paketJahrText(p)} ${P.chf(P.jahresPreis(p.preisMonat).jahr)}`);
}
pruefe('Preis Enterprise auf Anfrage', P.paketJahrText(P.PAKETE.find((x) => x.id === 'enterprise')) === 'auf Anfrage');
pruefe('Preis: Rabatt 15, Einrichtung 490, Zusatzminute 0.45', P.JAHR_RABATT_PROZENT === 15 && P.EINRICHTUNG_EINMALIG === 490 && P.PREIS_ZUSATZMINUTE === 0.45);
const preise = ohneKommentare(lies('src/components/ki-telefonassistent/Preise.tsx'));
pruefe('Preise: keine Beträge im Bauteil abgetippt', !/\b(?:49|149|299|490|41\.65|126\.65|254\.15|499\.80)\b/.test(preise));
pruefe('Preise: Umschalter als native Optionsfelder, Monat vorgewählt, ohne JavaScript', /value="monat" defaultChecked/.test(preise) && !/'use client'|onChange/.test(preise) && /name="abo-pakete"/.test(preise) && /name="abo-teaser"/.test(preise));
const css = lies('src/components/ki-telefonassistent/preise.module.css').replace(/\/\*[\s\S]*?\*\//g, '');
pruefe('Preise: Jahr ist ohne Wahl verborgen, beide in derselben Rasterzelle', /\.variante > \[data-abo='jahr'\] \{\s*visibility: hidden;/.test(css) && /grid-area: 1 \/ 1/.test(css));
for (const datei of ['public/llms.txt', 'public/llms-full.txt']) {
    const t = lies(datei);
    pruefe(`${datei}: Jahrespreise wie berechnet`, P.PAKETE.filter((p) => p.preisMonat).every((p) => t.includes(P.chf(P.jahresPreis(p.preisMonat).jahr)) && t.includes(P.chf(P.jahresPreis(p.preisMonat).proMonat))));
    pruefe(`${datei}: kein überholter Handelsregister-Zwang`, !/Zefix|Ohne aktiven Eintrag/.test(t));
}

/* ---------- 5) Rückruf, Beratung ---------- */
const R = await lade('src/lib/rueckruf.ts');
const felder = Object.fromEntries(R.rueckrufFelder({ name: ' Muster ', telefon: '079 123 45 67', honigtopf: '', anlass: 'nach dem Test auf der Website', website: 'muster-ag.ch' }));
pruefe('Rückruf: bestehendes Netlify-Formular mit Honigtopf', felder['form-name'] === 'contact' && 'bot-field' in felder && felder.name === 'Muster' && felder.subject === 'KI-Telefonassistent' && /muster-ag\.ch/.test(felder.message));
const formular = lies('public/__forms.html');
pruefe('Rückruf: alle Felder im Netlify-Formular bekannt', Object.keys(felder).filter((f) => f !== 'form-name').every((f) => new RegExp(`name="${f}"`).test(formular)), Object.keys(felder).filter((f) => !new RegExp(`name="${f}"`).test(formular)).join(','));
pruefe('Rückruf: Telefonprüfung', R.telefonBrauchbar('+41 79 123 45 67') && !R.telefonBrauchbar('123') && !R.telefonBrauchbar('ruf mich an 0791234567'));
const formRoh = lies('src/components/ki-telefonassistent/RueckrufFormular.tsx');
pruefe('Rückruf: Fehlerfall nennt die Büronummer, Eingaben bleiben', /data-rueckruf-fehler/.test(formRoh) && /BUERO_NUMMER\.href/.test(formRoh) && !/setName\(''\)|setTelefon\(''\)/.test(formRoh));
delete process.env.NEXT_PUBLIC_ONECALL_REGISTRATION;
const B = await lade('src/lib/ki-beratung.ts');
const F = await lade('src/lib/ki-anfrage.ts');
pruefe('Beratung: ohne Schalter aufs Kontaktformular, Foto vorhanden', B.BERATUNG_HREF.startsWith('/kontakt?subject=') && existsSync(path.join(ROOT, 'public', B.BERATUNG_FOTO)));
pruefe('Beratung: ohne Schalter kein Terminversprechen', B.BERATUNG_KNOPF === 'Beratung anfragen');
const beratungRoh = lies('src/components/ki-telefonassistent/Beratung.tsx');
pruefe('Beratung: ohne Schalter Telefon und E-Mail im Baustein', /!REGISTRIERUNG_AKTIV && \([\s\S]{0,900}BUERO_NUMMER\.href[\s\S]{0,900}mailto:\$\{BUERO_MAIL\}/.test(beratungRoh) && B.BUERO_MAIL === 'info@infraone.ch');
pruefe('Anfrage: Jahresabo aus dem Hash', F.jahrAusHash('#anfrage-starter-jahr') && !F.jahrAusHash('#anfrage-starter') && !F.jahrAusHash('#anfrage-xyz-jahr') && !F.jahrAusHash('#anfrage-jahr'));
pruefe('Anfrage: Jahresabo nur für Pakete mit Preis', gleich(F.ANFRAGE_PAKETE.filter(F.hatJahresabo), P.PAKETE.filter((p) => p.preisMonat !== null).map((p) => p.name)));
for (const seite of ['page.tsx', 'preise/page.tsx', 'so-funktioniert-es/page.tsx', 'faq/page.tsx']) {
    pruefe(`Beratung: genau einmal auf ${seite}`, (lies(`src/app/(website)/ki-telefonassistent/${seite}`).match(/<Beratung\b/g) ?? []).length === 1);
}

/* ---------- 6) Schalter und Freigaben im Browser ---------- */
process.env.NEXT_PUBLIC_ONECALL_BROWSER_STIMME = '1';
const an = await lade('src/lib/onecall-stimme.ts', '?an');
process.env.NEXT_PUBLIC_ONECALL_BROWSER_STIMME = 'true';
const falsch = await lade('src/lib/onecall-stimme.ts', '?falsch');
delete process.env.NEXT_PUBLIC_ONECALL_BROWSER_STIMME;
const aus = await lade('src/lib/onecall-stimme.ts', '?aus');
pruefe('Schalter Stimme: nur der Wert 1 schaltet ein', an.BROWSER_STIMME_AKTIV === true && falsch.BROWSER_STIMME_AKTIV === false && aus.BROWSER_STIMME_AKTIV === false);
pruefe('Dienstadresse', an.STIMME_URL === 'wss://onecall.infraone.ch/konto/stimme');
const conf = ohneKommentare(lies('next.config.ts'));
pruefe('CSP und Mikrofon nur mit Schalter geöffnet', /NEXT_PUBLIC_ONECALL_BROWSER_STIMME === "1"/.test(conf) && /BROWSER_STIMME \? ` wss:\/\/\$\{ONECALL_HOST\}` : ""/.test(conf) && /microphone=\$\{BROWSER_STIMME \? "\(self\)" : "\(\)"\}/.test(conf));
const { ONECALL_HOST } = await lade('src/lib/onecall-adressen.ts');
pruefe('Host: eigene Adresse, im Code an einer Stelle', ONECALL_HOST === 'onecall.infraone.ch');
const client = ohneKommentare(lies('src/lib/stimme/gespraech-client.ts'));
const worklet = lies('public/stimme/stimme-worklet.js');
pruefe('Baustein: Tonformate und Nachrichten', /art: 'start'/.test(client) && /"art":"ende"/.test(client) && /AUS_HZ = 24000/.test(worklet) && /EIN_HZ = 16000/.test(worklet));
pruefe('Baustein: Abschied des Dienstes schliesst das Mikrofon sofort', /n\.art === 'schluss'\) \{\s*if \(!schluss\) auflegen/.test(client));
const haken = ohneKommentare(lies('src/components/tools/ki-demo/useBrowserGespraech.ts'));
pruefe('Haken: eigener Pfad zum Worklet, Notiz folgt nach dem Auflegen', /WORKLET_URL = '\/stimme\/stimme-worklet\.js'/.test(haken) && /workletUrl: WORKLET_URL/.test(haken) && /z === 'beendet'\) \{\s*rufe\.current\.beendet\(\{ dauer_s: null, zusammenfassung: null, folgt: true \}\)/.test(haken));
pruefe('Abschluss: «Notiz wird geschrieben» bis die Zusammenfassung da ist', /Notiz wird geschrieben/.test(lies('src/components/tools/ki-demo/Telefon.tsx')) && /schreibt = zusammenfassungFolgt && !zusammenfassung/.test(lies('src/components/tools/ki-demo/Abschluss.tsx')));
const demo = ohneKommentare(lies('src/components/tools/KiDemo.tsx'));
pruefe('Demo: Mikrofon wird vor dem Schein und nur aus dem Klick angefragt', demo.indexOf('await stimme.mikrofon()') > demo.indexOf('const starteAnruf') && demo.indexOf('await stimme.mikrofon()') < demo.indexOf('setWunsch({ weg, e164 })'));

// Farben: nur Markenvariablen aus globals.css (Entscheid 28.12.2026), Knöpfe nie in dunklerem Grün (Entscheid 11.08.2026)
const FREMD = /#(?:cbf581|006454|004c43|00503f|00453e|102d35|188571|d3e2de|eef7f4|dfece8|c9d8d4|c4ddd9|f3f6f5|46605f|37585b|4b6268|56706e|446362|3d5a61|38535a|375853|6b8288|bff9c8|9af4ac|a1c8ab|e2f3e5|c3efd0|4d6654|45614f|185f40|146733|143c28|0e3528)/i;
const dateien = readdirSync(path.join(ROOT, 'src'), { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && /\.(?:tsx?|css)$/.test(d.name)).map((d) => path.join(d.parentPath, d.name));
const mitHost = dateien.filter((d) => /onecall\.infraone\.ch/.test(readFileSync(d, 'utf8'))).map((d) => path.basename(d)).sort();
// [02.01.2027] Die Datenschutzerklärung nennt schon portal.infraone.ch, wo das Konto öffentlich läuft. Die Konstante steckt hinter dem
// ausgeschalteten Schalter und zieht mit der neuen Website nach.
pruefe('Host: nur in der Konstante', gleich(mitHost, ['onecall-adressen.ts']), mitHost.join(','));
const subdomains = new Set([conf, ...dateien.map((d) => readFileSync(d, 'utf8'))].flatMap((t) => t.match(/\b[a-z0-9-]+\.infraone\.ch/g) ?? []));
pruefe('Host: keine weiteren Subdomains im Code', gleich([...subdomains].sort(), ['onecall.infraone.ch', 'portal.infraone.ch', 'www.infraone.ch']), [...subdomains].join(', '));
const fremd = dateien.filter((d) => FREMD.test(readFileSync(d, 'utf8')));
pruefe('Farben: keine fremden Töne in src', dateien.length > 100 && fremd.length === 0, fremd.join(', '));
const dunkel = dateien.filter((d) => /hover:bg-\[#1a6a2e\]|bg-\[#1f7a35\][^'"`]*hover:/.test(readFileSync(d, 'utf8')));
pruefe('Farben: Knöpfe im Markengrün', dunkel.length === 0, dunkel.join(', '));

console.log(`\nonecall-selfservice-test: ${ok} grün, ${rot} rot`);
process.exit(rot ? 1 : 0);
