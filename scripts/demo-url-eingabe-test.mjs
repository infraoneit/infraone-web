#!/usr/bin/env node
/**
 * demo-url-eingabe-test.mjs (10.12.2026) — Eingabe der Website-Adresse in der KI-Demo.
 *
 * Anlass: Inhaber «crawlt nicht, wenn man z. B. https vorne eingibt». Jede Schreibweise einer Adresse
 * mit «https» davor muss dieselbe Adresse ergeben wie ohne. Geprüft wird die ganze Kette:
 * lib/demo/eingabe.ts `bereinigeAdresse` → lib/demo/scanner.ts `normalisiereEingabe` (mit der
 * formalen Prüfung aus lib/demo/netz.ts). Kein Netz.
 *
 *   node scripts/demo-url-eingabe-test.mjs
 */
import { registerHooks } from 'node:module';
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

const { normalisiereEingabe } = await import(pathToFileURL(path.join(ROOT, 'src/lib/demo/scanner.ts')).href);
const { bereinigeAdresse } = await import(pathToFileURL(path.join(ROOT, 'src/lib/demo/eingabe.ts')).href);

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

/** Ergebnis der ganzen Kette: Adresse oder «FEHLER <code>». */
function lies(eingabe) {
    try {
        return normalisiereEingabe(eingabe).toString();
    } catch (e) {
        return `FEHLER ${e?.code ?? e?.message}`;
    }
}

/* 1. Jede Schreibweise mit http(s) davor ergibt dieselbe Adresse wie ohne */
const GLEICH = [
    ['firma.ch', 'https://firma.ch/'],
    ['www.firma.ch', 'https://www.firma.ch/'],
    // sauber getippt (ging schon vorher)
    ['https://firma.ch', 'https://firma.ch/'],
    ['https://www.firma.ch', 'https://www.firma.ch/'],
    ['https://www.firma.ch/', 'https://www.firma.ch/'],
    ['http://firma.ch', 'https://firma.ch/'],
    ['HTTPS://WWW.FIRMA.CH', 'https://www.firma.ch/'],
    ['Https://Firma.ch/Kontakt', 'https://firma.ch/Kontakt'],
    ['  https://firma.ch  ', 'https://firma.ch/'],
    ['https:// firma.ch', 'https://firma.ch/'],
    ['https://firma.ch/?x=1#a', 'https://firma.ch/?x=1'],
    ['https://firma.ch:443', 'https://firma.ch/'],
    ['//firma.ch', 'https://firma.ch/'],
    // vertippt oder halb kopiert (scheiterte bis 10.12.2026)
    ['https:/firma.ch', 'https://firma.ch/'],
    ['https:firma.ch', 'https://firma.ch/'],
    ['https//firma.ch', 'https://firma.ch/'],
    ['https:///firma.ch', 'https://firma.ch/'],
    ['https;//firma.ch', 'https://firma.ch/'],
    ['http:/www.firma.ch', 'https://www.firma.ch/'],
    ['http//www.firma.ch', 'https://www.firma.ch/'],
    ['htps://firma.ch', 'https://firma.ch/'],
    ['httpss://firma.ch', 'https://firma.ch/'],
    ['hhtps://firma.ch', 'https://firma.ch/'],
    ['httsp://www.firma.ch', 'https://www.firma.ch/'],
    ['https://https://firma.ch', 'https://firma.ch/'],
    ['https://http://www.firma.ch', 'https://www.firma.ch/'],
    ['http://https://firma.ch/kontakt', 'https://firma.ch/kontakt'],
    ['https:\\\\www.firma.ch', 'https://www.firma.ch/'],
    ['https:\\\\www.firma.ch\\kontakt', 'https://www.firma.ch/kontakt'],
    // Punkt am Ende und Zeichen aus einem kopierten Satz
    ['firma.ch.', 'https://firma.ch/'],
    ['https://firma.ch.', 'https://firma.ch/'],
    ['https://www.firma.ch./kontakt', 'https://www.firma.ch/kontakt'],
    ['https://www.firma.ch/kontakt.', 'https://www.firma.ch/kontakt'],
    ['(https://www.firma.ch)', 'https://www.firma.ch/'],
    ['<https://www.firma.ch>', 'https://www.firma.ch/'],
    ['«https://www.firma.ch»', 'https://www.firma.ch/'],
    ['"https://www.firma.ch",', 'https://www.firma.ch/'],
    ['https://www.firma.ch!', 'https://www.firma.ch/'],
    ['https://www.firma.ch\u200b', 'https://www.firma.ch/'],
    ['\ufeffhttps://www.firma.ch', 'https://www.firma.ch/'],
    // Umlaut-Domain und Unterseite
    ['https://www.müller-ag.ch', 'https://www.xn--mller-ag-65a.ch/'],
    ['https://firma.ch/it-support/winterthur', 'https://firma.ch/it-support/winterthur'],
];
for (const [eingabe, soll] of GLEICH) pruefe(`gleich: ${JSON.stringify(eingabe)}`, lies(eingabe) === soll, `${lies(eingabe)} statt ${soll}`);

/* 2. Hosts, die mit «http» beginnen, bleiben Hosts (kein Schema ohne Trenner) */
const HOSTS = [
    ['httpbin.org', 'https://httpbin.org/'],
    ['https-beratung.ch', 'https://https-beratung.ch/'],
    ['http.firma.ch', 'https://http.firma.ch/'],
    ['https://httpbin.org/get', 'https://httpbin.org/get'],
    ['hts.ch', 'https://hts.ch/'],
];
for (const [eingabe, soll] of HOSTS) pruefe(`host bleibt: ${eingabe}`, lies(eingabe) === soll, `${lies(eingabe)} statt ${soll}`);

/* 3. Weiterhin abgelehnt: keine Web-Adresse */
const UNGUELTIG = ['', '   ', 'https://', 'https:', 'http//', 'https://https://', 'ftp://firma.ch', 'mailto:info@firma.ch', 'javascript:alert(1)', 'file:///c:/x', 'tel:+41522221818', 'https://ftp://firma.ch', 'https://user:geheim@firma.ch', `https://firma.ch/${'a'.repeat(300)}`];
for (const eingabe of UNGUELTIG) pruefe(`ungültig: ${JSON.stringify(eingabe).slice(0, 40)}`, lies(eingabe) === 'FEHLER eingabe', lies(eingabe));

/* 4. Weiterhin gesperrt: nicht öffentliche Ziele — auch in den neu verstandenen Schreibweisen */
const GESPERRT = [
    'localhost', 'https://localhost', 'https:/localhost', 'https//localhost', 'https://https://localhost', 'localhost.', 'https://localhost.',
    '127.0.0.1', 'https://127.0.0.1', 'https:/127.0.0.1', 'https://127.0.0.1.', '192.168.1.1', 'https//192.168.1.1', '10.0.0.5', 'https://169.254.169.254',
    'server.local', 'https://server.local', 'https://server.local.', 'https:/server.local./x', 'intranet.firma.internal.', 'https://nas.lan', 'https://test.invalid/',
    'firma.ch:8080', 'https://firma.ch:8443', 'https:/firma.ch:3000',
    // Host ohne Punkt (wie bisher: «nicht öffentlich»)
    'firma', 'https://firma', 'https:/firma', 'https',
];
for (const eingabe of GESPERRT) {
    const r = lies(eingabe);
    pruefe(`gesperrt: ${eingabe}`, r === 'FEHLER gesperrt' || r === 'FEHLER eingabe', r);
}
// die wichtigsten davon ausdrücklich als «gesperrt» (eigene Meldung in der Oberfläche)
for (const eingabe of ['https://localhost', 'https:/localhost', 'https://192.168.1.1', 'https//192.168.1.1', 'https://server.local.', 'https:/firma.ch:3000']) {
    pruefe(`Code gesperrt: ${eingabe}`, lies(eingabe) === 'FEHLER gesperrt', lies(eingabe));
}

/* 5. bereinigeAdresse (Browser-Seite): gleiche Adresse, nie eine Ausnahme */
for (const [eingabe, soll] of GLEICH) {
    let host = null;
    try {
        const s = bereinigeAdresse(eingabe);
        host = s ? new URL(s).hostname : null;
    } catch (e) {
        host = `AUSNAHME ${e.message}`;
    }
    pruefe(`Browser-Host: ${JSON.stringify(eingabe)}`, host === new URL(soll).hostname, `${host} statt ${new URL(soll).hostname}`);
}
for (const eingabe of [null, undefined, 42, {}, '', 'javascript:alert(1)']) {
    let r;
    try {
        r = bereinigeAdresse(eingabe);
    } catch (e) {
        r = `AUSNAHME ${e.message}`;
    }
    pruefe(`bereinigeAdresse wirft nicht: ${String(eingabe)}`, r === null || (typeof r === 'string' && !r.startsWith('AUSNAHME')), String(r));
}

console.log(`${ok} grün, ${rot} rot`);
process.exit(rot ? 1 : 0);
