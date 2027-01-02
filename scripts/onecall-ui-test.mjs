#!/usr/bin/env node
/**
 * onecall-ui-test.mjs — Offline-Prüfung der OneCall-Demo (Website-UI), ohne Netz und ohne Build.
 *
 *   node scripts/onecall-ui-test.mjs
 *
 * Geprüft wird (1) die reine Ablauf-Logik (src/components/tools/ki-demo/ablauf.ts) und (2) per Quelltext-Prüfung,
 * dass KiDemo.tsx, die Seiten und die FAQ den vorgegebenen Ablauf einhalten: kein Handelsregister/Zefix, ein einziger
 * Scan-Aufruf mit {url, turnstile}, Profil parallel, Turnstile «onecall_scan»/«onecall_call», Anruf nur über
 * die Voraussetzungen, keine künstlichen Pausen, Link «Kostenlos registrieren» ohne Kundendaten.
 *
 * Registrierung: Alle Registrier-Stellen (Demo, Hub, Ablaufseite inkl. HowTo-Schema, FAQ inkl. FAQPage-Schema,
 * Datenschutzerklärung) hängen am einen Build-Schalter NEXT_PUBLIC_ONECALL_REGISTRATION === '1' (src/lib/onecall-registrierung.ts,
 * Standard aus). Abschnitt 1b prüft die reine Logik in beiden Modi (Modul je Modus frisch geladen), die Quelltext-Prüfungen
 * den Aus-Modus («Angebot anfragen» #anfrage als Haupthandlung, kein doppelter Knopf) und den An-Modus (Links wie entworfen).
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = (...p) => path.join(ROOT, 'src', ...p);
const lies = (...p) => readFileSync(SRC(...p), 'utf8');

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

function dateien(dir, endungen = /\.(tsx?|css)$/) {
    const aus = [];
    if (!existsSync(dir)) return aus;
    for (const e of readdirSync(dir)) {
        const p = path.join(dir, e);
        if (statSync(p).isDirectory()) aus.push(...dateien(p, endungen));
        else if (endungen.test(e)) aus.push(p);
    }
    return aus;
}
/** Kommentare entfernen, damit Hinweise in Kommentaren keine Treffer erzeugen */
const ohneKommentare = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/* ------------------------------------------------------------------ */
/* 1. Reine Logik                                                      */
/* ------------------------------------------------------------------ */
const A = await import(pathToFileURL(SRC('components/tools/ki-demo/ablauf.ts')).href);

pruefe('Aktion Scan exakt', A.TURNSTILE_AKTION.scan === 'onecall_scan');
pruefe('Aktion Anruf exakt', A.TURNSTILE_AKTION.anruf === 'onecall_call');
// Adressen des Kontos (28.12.2026): nur Paket, Abo und Hostname, nie Name, Nummer oder Gesprächsinhalt
const K = await import(pathToFileURL(SRC('lib/onecall-adressen.ts')).href);
pruefe('Konto: Registrieren ohne Angaben ohne Query', K.registrierenHref() === 'https://onecall.infraone.ch/konto/registrieren');
pruefe('Konto: Registrieren mit Paket, Abo und Website', K.registrierenHref({ paket: 'starter', abo: 'jahr', website: 'https://www.muster-ag.ch/kontakt?x=1' }) === 'https://onecall.infraone.ch/konto/registrieren?paket=starter&abo=jahr&website=muster-ag.ch');
pruefe('Konto: Enterprise und unlesbare Website fallen weg', K.registrierenHref({ paket: 'enterprise', website: 'Tel. 079 123 45 67' }) === 'https://onecall.infraone.ch/konto/registrieren');
pruefe('Konto: Anmelden und Beratung', K.ANMELDEN_HREF === 'https://onecall.infraone.ch/konto/anmelden' && K.KONTO_BERATUNG_HREF === 'https://onecall.infraone.ch/konto/beratung');
pruefe('Konto: Texte', K.KONTO_TEXT.eroeffnen === 'Konto eröffnen' && K.KONTO_TEXT.anmelden === 'Anmelden');
pruefe('Kontakt-Link ohne Kundendaten', A.KONTAKT_HREF.startsWith('/kontakt?subject=') && !/firma|nummer|mail/i.test(A.KONTAKT_HREF));

const rueck = { erfolg() {}, abgelaufen() {}, fehler() {}, interaktiv() {}, fertigInteraktiv() {} };
for (const [art, aktion] of Object.entries(A.TURNSTILE_AKTION)) {
    const o = A.turnstileOptionen('0x4AAAAAAA-test', aktion, rueck);
    pruefe(`Optionen ${art}: sitekey aus Prop`, o.sitekey === '0x4AAAAAAA-test');
    pruefe(`Optionen ${art}: action exakt`, o.action === aktion);
    pruefe(`Optionen ${art}: ohne Zusatzklick (interaction-only)`, o.appearance === 'interaction-only');
    pruefe(`Optionen ${art}: Token-Erneuerung automatisch`, o['refresh-expired'] === 'auto' && o['refresh-timeout'] === 'auto' && o.retry === 'auto');
    pruefe(`Optionen ${art}: Rückrufe für Erfolg/Ablauf/Fehler`, o.callback === rueck.erfolg && o['expired-callback'] === rueck.abgelaufen && o['error-callback'] === rueck.fehler);
    pruefe(`Optionen ${art}: Deutsch`, o.language === 'de');
}
pruefe('Optionen: Handy kompakt, Desktop flexibel', A.turnstileOptionen('k', 'onecall_scan', rueck, true).size === 'compact' && A.turnstileOptionen('k', 'onecall_scan', rueck).size === 'flexible');

const sa = A.scanAnfrage('muster-ag.ch', 'tok');
pruefe('Scan-Anfrage: genau url + turnstile', JSON.stringify(Object.keys(sa).sort()) === JSON.stringify(['turnstile', 'url']) && sa.url === 'muster-ag.ch' && sa.turnstile === 'tok');

const an = A.anrufNutzlast({ scanId: 's-aaaaaaaaaaaaaaaa', e164: '+41791234567', sprache: 'hochdeutsch', honigtopf: '', primaer: '#112233', sekundaer: '#001122', logoIndex: 2, token: 't1' });
pruefe('Anruf-Nutzlast: Felder unverändert', an.scan_id === 's-aaaaaaaaaaaaaaaa' && an.nummer === '+41791234567' && an.einwilligung === true && an.honigtopf === '' && an.logo_index === 2 && an.turnstile === 't1');
pruefe('Anruf-Nutzlast: Farben', an.farben.primaer === '#112233' && an.farben.sekundaer === '#001122');
pruefe('Anruf-Nutzlast: ohne Logo kein logo_index', !('logo_index' in A.anrufNutzlast({ scanId: 'x', e164: '+41', sprache: 'x', honigtopf: '', primaer: '#1', sekundaer: '#2', token: 't' })));
pruefe('Anruf-Nutzlast: kein Handelsregister-Feld', !Object.keys(an).some((k) => /hr|register|bestaet/i.test(k)));

const voll = { nummerOk: true, einwilligung: true, token: 'tok', datenBereit: true, gesperrt: false, laeuft: false };
pruefe('Anruf erlaubt, wenn alles da ist', A.anrufErlaubt(voll) === true);
for (const [k, v] of [
    ['nummerOk', false],
    ['einwilligung', false],
    ['token', null],
    ['token', ''],
    ['datenBereit', false],
    ['gesperrt', true],
    ['laeuft', true],
]) {
    pruefe(`Anruf nicht erlaubt ohne ${k}`, A.anrufErlaubt({ ...voll, [k]: v }) === false);
}
pruefe('Wächter-Zeiten sind Netz-Grenzen, keine Pausen', A.SCAN_ZEIT_MS >= 30_000 && A.PROFIL_ZEIT_MS >= 10_000);
pruefe('403 gilt als Sicherheitsfehler', A.istSicherheitsFehler(403) && !A.istSicherheitsFehler(500));
pruefe('Texte Schweizer Rechtschreibung', !/ß/.test(JSON.stringify(A.SICHERHEIT_TEXT)));

/* ------------------------------------------------------------------ */
/* 1b. Schalter «Registrierung» (NEXT_PUBLIC_ONECALL_REGISTRATION), beide Modi */
/* ------------------------------------------------------------------ */
const FLAG = 'NEXT_PUBLIC_ONECALL_REGISTRATION';
const flagAlt = process.env[FLAG];
/** Lädt ein reines Modul frisch (eigene URL pro Modus) mit gesetztem bzw. gelöschtem Schalter */
async function ladeMit(datei, wert, marke) {
    if (wert === undefined) delete process.env[FLAG];
    else process.env[FLAG] = wert;
    try {
        return await import(`${pathToFileURL(SRC(datei)).href}?modus=${marke}`);
    } finally {
        if (flagAlt === undefined) delete process.env[FLAG];
        else process.env[FLAG] = flagAlt;
    }
}
const rAus = await ladeMit('lib/onecall-registrierung.ts', undefined, 'standard');
const rAn = await ladeMit('lib/onecall-registrierung.ts', '1', 'an');
pruefe('Schalter: ohne Variable aus (Standard)', rAus.REGISTRIERUNG_AKTIV === false);
pruefe('Schalter: nur der Wert 1 schaltet ein', rAn.REGISTRIERUNG_AKTIV === true);
for (const [i, wert] of ['0', '', 'true', 'yes', ' 1', '1 '].entries()) {
    const r = await ladeMit('lib/onecall-registrierung.ts', wert, `anderer-wert-${i}`);
    pruefe(`Schalter: Wert «${wert}» bleibt aus`, r.REGISTRIERUNG_AKTIV === false);
}
pruefe('Schalter: registrierungAktivAus rein', rAus.registrierungAktivAus('1') === true && rAus.registrierungAktivAus(undefined) === false && rAus.registrierungAktivAus(null) === false && rAus.registrierungAktivAus('true') === false);
pruefe('Schalter aus: wennRegistrierung wählt «aus»', rAus.wennRegistrierung('an', 'aus') === 'aus' && rAus.wennRegistrierung('an', 'aus', true) === 'an');
pruefe('Schalter an: wennRegistrierung wählt «an»', rAn.wennRegistrierung('an', 'aus') === 'an' && rAn.wennRegistrierung('an', 'aus', false) === 'aus');
pruefe('Schalter aus: nurMitRegistrierung leer', rAus.nurMitRegistrierung([1, 2]).length === 0);
pruefe('Schalter an: nurMitRegistrierung vollständig (Kopie)', JSON.stringify(rAn.nurMitRegistrierung([1, 2])) === '[1,2]');

// Datenschutzerklärung (Datei bleibt ohne Imports). [01.01.2027] Das OneCall-Konto ist öffentlich und verweist hierher, darum steht
// alles dazu in jeder Fassung. Am Schalter hängt nur, was die Website selbst tut: die Links zum Konto.
const dsAus = await ladeMit('lib/datenschutz.ts', undefined, 'standard');
const dsAn = await ladeMit('lib/datenschutz.ts', '1', 'an');
const dsBloecke = (ds) => ds.DS_ABSCHNITTE.flatMap((a) => a.bloecke.map((b) => JSON.stringify(b)));
const dsNurAn = dsBloecke(dsAn).filter((b) => !dsBloecke(dsAus).includes(b));
pruefe('Datenschutz: Schalter ergänzt nur den Satz zu den Links', dsBloecke(dsAus).every((b) => dsBloecke(dsAn).includes(b)) && dsNurAn.length === 1 && /Die Links zum OneCall-Konto .* nie Ihren Namen, Ihre Telefonnummer oder Inhalte aus dem Gespräch/.test(dsNurAn[0]), dsNurAn.join(' | '));
/** Lesbarer Text eines Abschnitts, mit `teil` nur ab dessen Zwischentitel bis zum nächsten */
const dsLesen = (id, teil) => {
    const { bloecke } = dsAus.DS_ABSCHNITTE.find((a) => a.id === id) ?? { bloecke: [] };
    const von = teil ? bloecke.findIndex((b) => b.art === 'h3' && b.id === teil) : 0;
    const bis = teil ? bloecke.findIndex((b, i) => i > von && b.art === 'h3') : -1;
    return von < 0 ? '' : bloecke.slice(von, bis < 0 ? undefined : bis).map((b) => b.text ?? b.punkte?.join('\n') ?? b.zeilen.map((z) => z.join(': ')).join('\n')).join('\n');
};
const DS_FAKTEN = [
    ['Zusammenfassung macht Google, OpenAI kommt im Dienst nicht vor', 'ki-telefonassistent', '', [/Hören, Sprechen und Zusammenfassen übernehmen Modelle von Google/, /nicht zum Training/, /bis zu 55 Tage/], /OpenAI/],
    ['Keine Kopie der Notiz bei uns', 'ki-telefonassistent', 'gespraech', [/Von dieser E-Mail behalten wir keine Kopie/]],
    ['Tonaufnahme durch Kunde und InfraOne, immer mit Ansage', 'ki-telefonassistent', 'tonaufnahme', [/Der Kunde schaltet sie in seinem Konto ein/, /InfraOne schaltet sie .*Qualität zu prüfen.*Störung/, /E-Mail/, /sagt der Assistent zu Beginn/, /nach 30 Tagen/, /letzten drei Ziffern/]],
    ['Kalender: nur besetzte Zeiten, Limited Use', 'ki-telefonassistent', 'kalender', [/Microsoft oder Google/, /Titel, Orte und Namen .* rufen wir nicht ab/, /verschlüsselt/, /«Trennen»/, /Google API Services User Data Policy.*Limited Use/, /nicht, um KI-Modelle zu trainieren/]],
    ['Termine: SMS, Link', 'ki-telefonassistent', 'termine', [/SMS über peoplefone/, /verschieben oder absagen/]],
    ['Ausgehende Anrufe: Verantwortung, Werbung, Sperre', 'ki-telefonassistent', 'ausgehende-anrufe', [/dafür verantwortlich, dass er diese Personen anrufen darf/, /vorab informiert und ihre Zustimmung einholt/, /sofort gesperrt/, /Prüfwert/, /nie auf/]],
    ['Pflichten des Kunden', 'ki-telefonassistent', 'pflichten', [/eigenen Datenschutzerklärung/, /Berufsgeheimnis/, /Gesundheitsdaten/]],
    ['Konto: Server, Website einlesen, Zahlung, Löschen', 'ki-telefonassistent', 'onecall-konto', [/portal\.infraone\.ch/, /Infomaniak in der Schweiz/, /Website einlesen/, /Hilfe-Chat/, /TWINT oder Kreditkarte, wickelt der Zahlungsdienst Payrexx/, /auf Rechnung, fragen wir keine Kartendaten ab/, /selbst löschen, solange kein Abo läuft/]],
    ['Beratung: Kalender und Teams', 'ki-telefonassistent', 'beratung', [/Microsoft 365/, /Microsoft Teams/]],
    ['Fristen', 'aufbewahrung', '', [/30, 90 oder 180 Tage oder ein Jahr/, /ohne eigene Wahl 90 Tage/, /Tonaufnahmen: 30 Tage/, /zwölf Monate/, /Hilfe-Chat: 30 Tage/, /180 Tage nach dem Termin/, /zehn Jahre/, /zwei Jahre/, /Sicherungen: 14 Tage/, /Zugriffsprotokolle.*: 14 Tage/, /sieben Tage/]],
    ['Cookies des Kontos', 'cookies', '', [/«onecall_konto»/, /«onecall_warten»/]],
];
for (const [titel, id, teil, muster, nie] of DS_FAKTEN) {
    const text = dsLesen(id, teil);
    pruefe(`Datenschutz: ${titel}`, muster.every((m) => m.test(text)) && !nie?.test(text), muster.filter((m) => !m.test(text)).join(' ') || (text ? 'zu viel' : 'fehlt'));
}
pruefe('Datenschutz: Stand in jeder Fassung', dsAus.DS_STAND === 'Stand: 1. Januar 2027' && dsAn.DS_STAND === dsAus.DS_STAND);
pruefe('Datenschutz: jeder Verweis «Ziffer N» führt zu einem Abschnitt', [...JSON.stringify(dsAn.DS_ABSCHNITTE).matchAll(/Ziffer (\d+)/g)].every(([, n]) => dsAn.DS_ABSCHNITTE.some((a) => a.titel.startsWith(`${n}. `))));

// Der Schalter wird nur an den vorgesehenen Stellen gelesen, immer als exakter statischer Ausdruck (Next ersetzt ihn beim Bauen)
const SCHALTER_AUSDRUCK = "process.env.NEXT_PUBLIC_ONECALL_REGISTRATION === '1'";
const mitSchalter = dateien(SRC(), /\.(tsx?|mjs)$/).filter((f) => /NEXT_PUBLIC_ONECALL_REGISTRATION/.test(ohneKommentare(readFileSync(f, 'utf8'))));
const mitSchalterRel = mitSchalter.map((f) => path.relative(SRC(), f).replaceAll('\\', '/')).sort();
pruefe('Schalter: nur lib/onecall-registrierung.ts und lib/datenschutz.ts lesen die Variable', JSON.stringify(mitSchalterRel) === JSON.stringify(['lib/datenschutz.ts', 'lib/onecall-registrierung.ts']), mitSchalterRel.join(','));
for (const f of mitSchalter) {
    const code = ohneKommentare(readFileSync(f, 'utf8'));
    pruefe(`Schalter: ${path.basename(f)} nutzt den statischen Ausdruck`, code.includes(SCHALTER_AUSDRUCK) && !/process\.env\[/.test(code) && (code.match(/NEXT_PUBLIC_ONECALL_REGISTRATION/g) ?? []).length === 1);
}
const reinLib = ohneKommentare(lies('lib/onecall-registrierung.ts'));
pruefe('Schalter-Modul ist rein (keine Imports, kein React)', !/^\s*import\s/m.test(reinLib) && !/from\s+['"]react|next\//.test(reinLib));
pruefe('Ablauf-Modul bleibt rein (keine Imports)', !/^\s*import\s/m.test(ohneKommentare(lies('components/tools/ki-demo/ablauf.ts'))));

/* ------------------------------------------------------------------ */
/* 2. Quelltext KiDemo.tsx                                             */
/* ------------------------------------------------------------------ */
const demoRoh = lies('components/tools/KiDemo.tsx');
const demo = ohneKommentare(demoRoh);

pruefe('KiDemo: Props unverändert', /export function KiDemo\(\{ children, turnstileSiteKey, begruessungNachStimme = false \}: \{ children: ReactNode; turnstileSiteKey\?: string; begruessungNachStimme\?: boolean \}\)/.test(demoRoh));
pruefe('KiDemo: rendert children im Intro', /<div className=\{styles\.intro\}>\{children\}<\/div>/.test(demoRoh));
pruefe('KiDemo: kein Handelsregister/Zefix', !/handelsregister|zefix/i.test(demoRoh));
pruefe('KiDemo: kein Aufruf /handelsregister', !/\/api\/demo\/handelsregister/.test(demoRoh));
pruefe('KiDemo: keine Handelsregister-Importe', !/handelsregister-texte|ki-demo\/Handelsregister|lib\/demo\/bindung/.test(demoRoh));
pruefe('KiDemo: Scan nur mit {url, turnstile}', (demo.match(/'\/api\/demo\/scan'/g) ?? []).length === 1 && /scanAnfrage\(wert, token\)/.test(demo));
pruefe('KiDemo: Scan-Aufruf ohne scan_id (kein zweiter Scan-Schritt)', !/scan_id/.test(demo.slice(demo.indexOf("'/api/demo/scan'"), demo.indexOf("'/api/demo/scan'") + 260)) && !/vorpruefung/i.test(demo));
pruefe('KiDemo: Profil nach dem Scan', /'\/api\/demo\/profil'/.test(demo) && demo.indexOf("'/api/demo/profil'") > demo.indexOf("'/api/demo/scan'"));
pruefe('KiDemo: Profil und Logo parallel gestartet (void, kein await dazwischen)', /void holeMitZeit\(\s*'\/api\/demo\/profil'/.test(demo) && /void ladeLogo\(/.test(demo));
pruefe('KiDemo: ladeLogo nicht awaited', !/await ladeLogo\(/.test(demo));
pruefe('KiDemo: keine künstlichen Pausen', !/\bpause\(|takt\(/.test(demo));
const zeitLiterale = demoRoh.split('\n').filter((z) => /setTimeout\(/.test(z) && /,\s*[1-9]\d*\s*\)\s*[;,]?\s*$/.test(z) && !/^\s*(\/\/|\*)/.test(z));
pruefe('KiDemo: kein setTimeout mit festem Warten', zeitLiterale.length === 0, zeitLiterale.join(' | '));
pruefe('KiDemo: keine 380/700-ms-Staffelung', !/\b(380|700|360)\)/.test(demo));
pruefe('KiDemo: Anruf-Endpunkt genau einmal', (demo.match(/'\/api\/demo\/anruf'/g) ?? []).length === 1);
const sendeIdx = demo.indexOf('const sendeAnruf');
pruefe('KiDemo: Anruf-Endpunkt nur in sendeAnruf', sendeIdx > 0 && demo.indexOf("'/api/demo/anruf'") > sendeIdx);
pruefe('KiDemo: sendeAnruf genau einmal aufgerufen', (demo.match(/sendeAnruf\(/g) ?? []).length === 2 /* Definition useCallback + 1 Aufruf: "const sendeAnruf = useCallback(" zählt nicht */ || (demo.match(/void sendeAnruf\(/g) ?? []).length === 1);
pruefe('KiDemo: Aufruf nur nach anrufErlaubt', /const ok = anrufErlaubt\(\{[\s\S]*?\}\);\s*if \(!ok\) return;\s*anrufInFlug\.current = true;\s*if \(wunsch\.weg === 'browser'\) void sendeStimme\(karte\);\s*else void sendeAnruf\(/.test(demo));
pruefe('KiDemo: Schein-Endpunkt genau einmal, nur in sendeStimme', (demo.match(/'\/api\/demo\/stimme'/g) ?? []).length === 1 && demo.indexOf("'/api/demo/stimme'") > demo.indexOf('const sendeStimme') && (demo.match(/sendeStimme\(/g) ?? []).length === 1);
pruefe('KiDemo: anrufErlaubt prüft Einwilligung, Token und Daten', /einwilligung,\s*token: anrufSicherheit\.token,\s*datenBereit: zustand === 'bereit'/.test(demo));
pruefe('KiDemo: Nummer und Einwilligung werden vor dem Wunsch geprüft', /pruefeRueckrufNummer\(nummer, vorwahl\)[\s\S]*?if \(!einwilligung\)[\s\S]*?setWunsch\(/.test(demo));
pruefe('KiDemo: Scan löst nie einen Anruf aus', !/loslegen[\s\S]{0,4000}?sendeAnruf\(/.test(demo.slice(demo.indexOf('const loslegen'), demo.indexOf('const starteScan'))));
pruefe('KiDemo: Einwilligung wird serverseitig als true gesendet', /einwilligung: true/.test(lies('components/tools/ki-demo/ablauf.ts')));

// Turnstile
pruefe('KiDemo: Scan-Widget mit Aktion scan, Anruf-Widget mit Aktion anruf', /useTurnstile\(turnstileSiteKey, TURNSTILE_AKTION\.scan,/.test(demo) && /useTurnstile\(turnstileSiteKey, TURNSTILE_AKTION\.anruf,/.test(demo));
pruefe('KiDemo: Scan-Token einmal verbraucht, Anruf-Token einmal verbraucht', /scanSicherheit\.verbrauche\(\)/.test(demo) && /anrufSicherheit\.verbrauche\(\)/.test(demo));
pruefe('KiDemo: ohne Site-Key kein Scan (kein Bypass)', /if \(!turnstileSiteKey\) \{[\s\S]*?SICHERHEIT_TEXT\.nichtVerfuegbar[\s\S]*?return;/.test(demo) && /gesperrt=\{zustand === 'eingabe' && \(scanGesperrt \|\| !turnstileSiteKey\)\}/.test(demo));
pruefe('KiDemo: ohne Site-Key kein Anruf-Wunsch', /if \(!turnstileSiteKey\) \{\s*setFormFehler\(SICHERHEIT_TEXT\.nichtVerfuegbar\);\s*return;/.test(demo));
pruefe('KiDemo: Fehler der Prüfung beendet das Warten (Wunsch zurück) und bietet «Erneut prüfen»', /anrufSicherheit\.status === 'fehler'\)\s*\{\s*setWunsch\(null\)/.test(demo) && /scanSicherheit\.neu/.test(demo) && /anrufSicherheit\.neu/.test(demo));
pruefe('KiDemo: Token fehlt beim Scan → wartet statt zu umgehen', /setScanAusstehend\(true\)/.test(demo) && /if \(!scanSicherheit\.token\) return;/.test(demo));
pruefe('KiDemo: kein serverseitiges Umgehen (turnstile immer im Anruf)', !/turnstileSiteKey \? \{ turnstile/.test(demo));
pruefe('KiDemo: Reset räumt Wunsch, Token-Wartezustand, Anruf-Flag', /const andereWebsite = \(\) => \{[\s\S]*?setWunsch\(null\);[\s\S]*?setScanAusstehend\(false\);[\s\S]*?anrufInFlug\.current = false;/.test(demo));
pruefe('KiDemo: «Nochmals» setzt Flag zurück', /const nochmals = \(\) => \{[\s\S]*?setWunsch\(null\);\s*anrufInFlug\.current = false;/.test(demo));
pruefe('KiDemo: 429 sperrt weiter', /setScanGesperrt\(true\)/.test(demo) && /setAnrufSperre\(text\)/.test(demo));

// Erhaltene Funktionen
pruefe('KiDemo: Status-Polling erhalten', /STATUS_TAKT_MS/.test(demo) && /\/api\/demo\/auftraege\/\$\{auftragId\}/.test(demo) && /visibilitychange/.test(demo) && /STATUS_MAX_MS/.test(demo));
pruefe('KiDemo: Einwilligungs-Checkbox mit Datenschutzlink erhalten', /id="ki-demo-einwilligung"/.test(demo) && /datenschutz#testanruf-ki-telefonassistent/.test(demo));
pruefe('KiDemo: Sprachwahl und Logos erhalten', /SPRACH_WAHL\.map/.test(demo) && /logosDesScans/.test(demo));
pruefe('KiDemo: Aufgabenwahl am Desktop und am Handy, gemeinsam mit dem Auftrag gesendet', /<AufgabenWahl art="karten"/.test(demo) && /<AufgabenWahl art="zeile"/.test(demo) && /aufgaben: wahl\.ids/.test(demo));
pruefe('KiDemo: Weg «Im Browser sprechen» nur mit Schalter', /const wegWahl = \(\) =>\s*BROWSER_STIMME_AKTIV \?/.test(demo) && /useState<Weg>\('telefon'\)/.test(demo));
pruefe('KiDemo: Kontakt-CTA erhalten', /KONTAKT_HREF/.test(demo) && /ANFRAGE_ID/.test(demo));
pruefe('KiDemo: Honigtopf erhalten', /id="ki-demo-web"/.test(demo));

// Zusammenfassung nach dem Ende und Formular am Handy während des Scans
const Zu = await import(pathToFileURL(SRC('lib/demo/zustand.ts')).href);
pruefe('Abfrage: läuft weiter, solange der Anruf nicht beendet ist', ['wartend', 'angenommen', 'waehlt', 'verbunden'].every((s) => !Zu.abfrageFertig(s, null, 0)));
pruefe('Abfrage: Ende mit Zusammenfassung bzw. bei Fehler sofort', Zu.abfrageFertig('beendet', 'Text', 0) && Zu.abfrageFertig('fehler', null, 0));
pruefe('Abfrage: fehlende Zusammenfassung begrenzt weiter abfragen', !Zu.abfrageFertig('beendet', null, 0) && !Zu.abfrageFertig('beendet', '', Zu.NACHREICHEN_MAX_MS - 1) && Zu.abfrageFertig('beendet', null, Zu.NACHREICHEN_MAX_MS) && Zu.NACHREICHEN_MAX_MS <= 120_000);
pruefe('KiDemo: Handy-Formular schon während des Scans', /const karteDa = zustand !== 'eingabe' && !\(kompakt && imAnruf && !imBrowser\);/.test(demo) && /vorAnruf \? \(\s*kompakt \? kompaktFormular\(\) : anrufFormular\(\)/.test(demo));
pruefe('KiDemo: Formular zeigt den Scan-Stand am Platz von «Wissen prüfen»', /karte \? \(\s*<Wissensblick profil=\{karte\.profil\} \/>\s*\) : \(\s*<div data-ki-demo-scanstand=""/.test(demo));

// Abschluss und Konto (28.12.2026): drei Wege in einem Baustein, für Testanruf und Browser-Gespräch gleich
const abschlussRoh = lies('components/tools/ki-demo/Abschluss.tsx');
const abschluss = ohneKommentare(abschlussRoh);
pruefe('KiDemo: Abschluss genau einmal, nach «beendet»', (demo.match(/<Abschluss\b/g) ?? []).length === 1 && /zustand === 'beendet' \? \(\s*<Abschluss/.test(demo));
pruefe('Abschluss: drei Blöcke in der Reihenfolge Beratung, selbst einrichten, später', JSON.stringify([...abschluss.matchAll(/data-abschluss-block="([a-z]+)"/g)].map((m) => m[1])) === JSON.stringify(['beratung', 'selbst', 'spaeter']));
pruefe('Abschluss: genau ein gefüllter Knopf je Schalterstellung', (abschluss.match(/\$\{GRUEN\}/g) ?? []).length === 2 && /REGISTRIERUNG_AKTIV \? \(\s*<a href=\{registrierenHref\(\{ website \}\)\}[\s\S]*?\) : \([\s\S]*?<a href=\{`#\$\{ANFRAGE_ID\}`\}/.test(abschluss));
pruefe('Abschluss: Rückruf, Zusammenfassung, nochmals testen und andere Website erreichbar', /<RueckrufFormular\b/.test(abschluss) && /data-ki-demo-zusammenfassung/.test(abschluss) && /id="ki-demo-nochmals-testen"/.test(abschluss) && /id="ki-demo-andere-website"/.test(abschluss));
pruefe('Abschluss: ins Konto geht nur die Website, nie Nummer oder Gespräch', !/registrierenHref\(\{[^}]*(?:telefon|name|zusammenfassung)/.test(abschluss));
pruefe('KiDemo: Kein Aktivierungsversprechen', !/\b(?:aktiviert|sofort\s+aktiv|freigeschaltet)\b/i.test(demo + abschluss));
pruefe('KiDemo: Schalter aus lib/onecall-registrierung importiert', /import \{ REGISTRIERUNG_AKTIV \} from '@\/lib\/onecall-registrierung';/.test(demoRoh) && !/process\.env/.test(demo));
pruefe('KiDemo: «Schon überzeugt?» mit Konto eröffnen und Anmelden nur mit Schalter', /REGISTRIERUNG_AKTIV && \(\s*<p[^>]*>\s*<span>\s*Schon überzeugt\?[\s\S]*?href=\{registrierenHref\(\)\}[\s\S]*?href=\{ANMELDEN_HREF\}/.test(demo) && (demo.match(/registrierenHref\(|ANMELDEN_HREF\}/g) ?? []).length === 2);
pruefe('KiDemo: Handy-Fehlerfall mit einem Hauptknopf und Anfrage als Textlink', (demo.slice(demo.indexOf('const kompaktFehler')).match(/data-blatt-haupt=""/g) ?? []).length === 1 && /data-ki-demo-anfrage="" data-blatt-link=""/.test(demo));

// Zustandsübergänge
pruefe('KiDemo: Scan-Fehler → zurück zur Eingabe (kein totes Ende)', /const zurueckZurEingabe = \(text: string\) => \{[\s\S]*?setZustand\('eingabe'\)/.test(demo));
pruefe('KiDemo: Profil-Ausfall fällt auf Scan-Profil zurück', /\.catch\(\(\) => \(\{ profil: scan\.profil \}\)\)/.test(demo));
pruefe('KiDemo: bereit ohne Timer (setKarte + setZustand direkt)', /setKarte\(k\);\s*setZustand\('bereit'\);/.test(demo));

/* ------------------------------------------------------------------ */
/* 3. Hook                                                             */
/* ------------------------------------------------------------------ */
const hook = lies('components/tools/ki-demo/useTurnstile.ts');
pruefe('Hook: explizites Rendern (render=explicit) über gemeinsame Konstante', /TURNSTILE_SCRIPT_SRC/.test(hook) && /render=explicit/.test(A.TURNSTILE_SCRIPT_SRC));
pruefe('Hook: ohne Site-Key nie ein Token', /if \(!siteKey \|\| !aktiv\) \{\s*setToken\(null\);\s*setStatus\('aus'\)/.test(hook));
pruefe('Hook: Skriptfehler → Status fehler, Skript entfernt', /beiSkriptFehler/.test(hook) && /\.remove\(\)/.test(hook));
pruefe('Hook: Ablauf erneuert (Status laedt, Token weg)', /abgelaufen: \(\) => \{[\s\S]*?setToken\(null\);[\s\S]*?setStatus\('laedt'\)/.test(hook));
pruefe('Hook: verbrauche setzt Widget zurück', /window\.turnstile\.reset\(id\)/.test(hook));
pruefe('Hook: Widget wird beim Verlassen entfernt', /window\.turnstile\.remove\(id\)/.test(hook));

/* ------------------------------------------------------------------ */
/* 4. Öffentliche Texte (Seite, SEO, FAQ)                              */
/* ------------------------------------------------------------------ */
const eigene = [
    ...dateien(SRC('app/(website)/ki-telefonassistent')),
    ...dateien(SRC('components/ki-telefonassistent')),
    ...dateien(SRC('components/tools')),
].filter((f) => !f.endsWith('Handelsregister.tsx'));
for (const f of eigene) {
    const t = readFileSync(f, 'utf8');
    const rel = path.relative(ROOT, f).replaceAll('\\', '/');
    pruefe(`${rel}: kein Zefix`, !/zefix/i.test(t));
    pruefe(`${rel}: kein Handelsregister`, !/handelsregister/i.test(t));
    pruefe(`${rel}: kein «Firma bestätigen»`, !/Firma bestätigen|das ist meine Firma/i.test(t));
    pruefe(`${rel}: Schweizer Rechtschreibung (kein ß)`, !/ß/.test(t));
    // Keine absoluten Zeitversprechen zum Scan/Testassistenten (Dauer hängt von der Website und vom Netz ab)
    pruefe(`${rel}: kein Zeitversprechen «in einer Minute»`, !/in (?:einer|1) Minute|innert (?:einer )?Minute|in 60 Sekunden|in Sekunden bereit/i.test(t));
    // Ohne Schalter nie ein fest verdrahteter Registrier-Link: jede Nennung steht im Schalter-Zweig (Link in Datei ⇒ Schalter in Datei)
    if (/onecall\.infraone\.ch|registrierenHref\(|ANMELDEN_HREF/.test(ohneKommentare(t))) {
        pruefe(`${rel}: Registrier-Link nur zusammen mit dem Schalter`, /REGISTRIERUNG_AKTIV|nurMitRegistrierung/.test(t));
    }
}
const hubDatei = lies('app/(website)/ki-telefonassistent/page.tsx');
pruefe('Öffentliche Texte: Hub enthält keine Minutenangabe zur Dauer', !/Minute/.test(hubDatei));
pruefe('Öffentliche Texte: Datenschutz-Quelle kennt den Schalter statisch', /process\.env\.NEXT_PUBLIC_ONECALL_REGISTRATION === '1'/.test(lies('lib/datenschutz.ts')));
const faq = lies('components/ki-telefonassistent/inhalte/faq.ts');
pruefe('FAQ: Eintrag «handelsregister» entfernt', !/id: 'handelsregister'/.test(faq));
pruefe('FAQ: wer-testanruf bleibt (Hub-Auszug)', /id: 'wer-testanruf'/.test(faq) && /'wer-testanruf'/.test(faq.slice(faq.indexOf('HUB_FAQ_IDS'))));
pruefe('FAQ: Konto kostenlos, Rechnung, Rufnummer schaltet InfraOne frei', /id: 'registrieren'[\s\S]*?kostenlos[\s\S]*?auf Rechnung[\s\S]*?InfraOne schaltet danach die Rufnummer frei/.test(faq) && /href: registrierenHref\(\)/.test(faq));
// Schalter: Eintrag «registrieren» nur mit Schalter (Seite und FAQPage-Schema nutzen dieselben Einträge); Hub-Auszug braucht ihn nicht
pruefe('FAQ: Eintrag «registrieren» steht hinter nurMitRegistrierung', /\.\.\.nurMitRegistrierung<FaqEintrag>\(\[\s*\{\s*id: 'registrieren'/.test(faq) && (faq.match(/id: 'registrieren'/g) ?? []).length === 1);
pruefe('FAQ: Konto-Link nur innerhalb dieses Eintrags', (faq.match(/registrierenHref\(/g) ?? []).length === 1 && faq.indexOf('registrierenHref(') > faq.indexOf("id: 'registrieren'") && !/onecall\.infraone\.ch/.test(faq));
pruefe('FAQ: faqNachIds überspringt «registrieren» ohne Schalter, wirft sonst bei fehlenden IDs', /!REGISTRIERUNG_AKTIV && NUR_MIT_REGISTRIERUNG\.includes\(id\)\) return \[\]/.test(faq) && /throw new Error\(`FAQ fehlt: \$\{id\}`\)/.test(faq) && /NUR_MIT_REGISTRIERUNG = \['registrieren'\]/.test(faq));
pruefe('FAQ: Hub-Auszug enthält «registrieren» nicht', !hubIdsRoh().includes('registrieren'));
function hubIdsRoh() {
    return [...(faq.match(/HUB_FAQ_IDS = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
}
const sicherheit = lies('app/(website)/ki-telefonassistent/sicherheit-datenschutz/page.tsx');
pruefe('Sicherheit: FAQ-Auswahl ohne handelsregister', !/'handelsregister'/.test(sicherheit));
const faqIds = [...faq.matchAll(/id: '([a-z0-9-]+)'/g)].map((m) => m[1]);
const benutzt = [...sicherheit.matchAll(/faqNachIds\(\[([^\]]*)\]\)/g)].flatMap((m) => [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]));
pruefe('Sicherheit: alle FAQ-IDs existieren', benutzt.every((id) => faqIds.includes(id)), benutzt.filter((id) => !faqIds.includes(id)).join(','));
const hubIds = [...(faq.match(/HUB_FAQ_IDS = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
pruefe('Hub: alle FAQ-IDs existieren', hubIds.length > 0 && hubIds.every((id) => faqIds.includes(id)));

const hub = lies('app/(website)/ki-telefonassistent/page.tsx');
pruefe('Hub: KiDemo mit Prop turnstileSiteKey und Kindern', /<KiDemo turnstileSiteKey=\{turnstileSiteKey\} begruessungNachStimme=\{begruessungNachStimme\}>[\s\S]*?<\/KiDemo>/.test(hub));
pruefe('Hub: Site-Key nur mit Secret (keine Umgehung durch Konfiguration)', /TURNSTILE_SITE_KEY && process\.env\.TURNSTILE_SECRET/.test(hub));
pruefe('Hub: Schritt «Konto eröffnen» statt Firmenprüfung', /titel: 'Konto eröffnen'/.test(hub) && !/BadgeCheck/.test(hub));
const hubSchritte = hub.slice(hub.indexOf('const schritte = ['), hub.indexOf('const ohneMit'));
// sechs Schritte je Modus (Raster 3 Spalten): fünf feste plus der Zweig Registrieren | Angebot anfragen = sieben Titel im Quelltext
pruefe('Hub: sechs Schritte je Modus (fünf feste + ein Zweig je Modus)', (hubSchritte.match(/titel: '/g) ?? []).length === 7);
pruefe('Hub: Schritt «Konto eröffnen» nur mit Schalter, sonst «Angebot anfragen»', /REGISTRIERUNG_AKTIV\s*\?\s*\{[^}]*titel: 'Konto eröffnen'[^}]*\}\s*:\s*\{[^}]*titel: 'Angebot anfragen'[^}]*\}/.test(hubSchritte));
pruefe('Hub: Einleitung «Vom Testanruf zum eigenen Assistenten» je Modus (an: Konto, aus: Angebot anfragen)', /REGISTRIERUNG_AKTIV \? \(\s*<p>[^<]*eröffnen Sie ein kostenloses Konto[^<]*<\/p>\s*\) : \(\s*<p>[^<]*fragen Sie ein Angebot an[^<]*<\/p>\s*\)/.test(hub));
// ausserhalb der beiden Schalter-Zweige (Schritt, Einleitung) darf auf der Hub-Seite kein Registrier-/Konto-Claim stehen
const hubOhneZweige = hub
    .replace(hubSchritte, '')
    .replace(/REGISTRIERUNG_AKTIV \? \(\s*<p>[\s\S]*?<\/p>\s*\) : \(/, '')
    .replace(/^import .*onecall-registrierung.*$/m, '');
pruefe('Hub: Registrier-/Konto-Claims nur in den Schalter-Zweigen', !/registrier|\bKonto\b|Portal/i.test(ohneKommentare(hubOhneZweige).replace(/REGISTRIERUNG_AKTIV/g, '')), (ohneKommentare(hubOhneZweige).match(/.{0,30}(registrier|\bKonto\b|Portal).{0,30}/i) ?? [''])[0]);
pruefe('Hub: Schalter importiert, kein process.env.NEXT_PUBLIC dort', /import \{ REGISTRIERUNG_AKTIV, wennRegistrierung \} from '@\/lib\/onecall-registrierung';/.test(hub) && !/NEXT_PUBLIC_ONECALL/.test(ohneKommentare(hub)));
pruefe('Hub: Anfrage bleibt Hauptweg im Aus-Modus (#anfrage, AbschlussCta, AnfrageFormular)', /anfrageHref="#anfrage"/.test(hub) && /<AnfrageFormular/.test(hub) && /href="#anfrage" data-anfrage-knopf=""/.test(hub));
const so = lies('app/(website)/ki-telefonassistent/so-funktioniert-es/page.tsx');
pruefe('So-funktioniert-es: Konto-Link vorhanden', /href=\{registrierenHref\(\)\}/.test(so) && /Konto eröffnen/.test(so));
pruefe('So-funktioniert-es: HowTo ohne Firmenprüfung', !/Firma bestätigen/.test(so));
pruefe('So-funktioniert-es: Konto-Link ohne Angaben und nur im Schalter-Zweig', (so.match(/registrierenHref\(/g) ?? []).length === 1 && /REGISTRIERUNG_AKTIV\s*\?\s*\{\s*icon: UserPlus[\s\S]*?registrierenHref\(\)[\s\S]*?\}\s*:\s*\{\s*icon: Mail,\s*titel: 'Angebot anfragen'/.test(so));
pruefe('So-funktioniert-es: Aus-Modus verweist auf #anfrage der Hub-Seite', /href=\{`\$\{KI_BASIS\}#anfrage`\}/.test(so));
pruefe('So-funktioniert-es: HowTo-Schritt «Konto eröffnen» nur mit Schalter (sonst «Angebot anfragen»)', /REGISTRIERUNG_AKTIV\s*\?\s*\{ name: 'Konto eröffnen'[^}]*\}\s*:\s*\{ name: 'Angebot anfragen'/.test(so));
pruefe('So-funktioniert-es: HowTo und Metadaten ohne Registrierung ausserhalb des Schalter-Zweigs', !/BESCHREIBUNG =\s*'[^']*registrier/i.test(so) && !/TITEL = '[^']*registrier/i.test(so));
const glossar = lies('app/(website)/ki-telefonassistent/glossar/page.tsx');
pruefe('Glossar: Eintrag entfernt', !/id: 'handelsregister'/.test(glossar));

/* ------------------------------------------------------------------ */
/* 5. Telefon                                                          */
/* ------------------------------------------------------------------ */
for (const datei of ['KiDemo.tsx', 'ki-demo/Sprechprobe.tsx', 'ki-demo/Wissensblick.tsx']) {
    const ansicht = ohneKommentare(lies('components/tools/' + datei));
    pruefe(datei + ': keine Themenwahl', !/Thema übernehmen|Im Test ansprechen|onThema|setThema|themen\(|name="thema"/i.test(ansicht));
    if (datei.endsWith('Wissensblick.tsx')) {
        pruefe('Wissen: Suche, Antworten und Schliessen bleiben erhalten', ['type="search"', '<details', 'Wissensübersicht schliessen'].every(s => ansicht.includes(s)));
    } else {
        pruefe(datei + ': Scanwissen ohne Auswahl anzeigen', /<Wissensblick\b/.test(ansicht) && !/\bthema\s*:/.test(ansicht));
    }
}
const tel = lies('components/tools/ki-demo/Telefon.tsx');
pruefe('Telefon: Schritt-IDs ohne Registerschritt', /id: 'website' \| 'logo'/.test(tel));

console.log(`\nonecall-ui-test: ${ok} grün, ${rot} rot`);
process.exit(rot ? 1 : 0);
