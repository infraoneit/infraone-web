#!/usr/bin/env node
/**
 * onecall-zugang-test.mjs — Offline-Tests der Empfänger-Adressprüfung (ONECALL_RECEIVER_IP) für die Anlagen-Zugänge.
 *
 * Ohne Netz, ohne Netlify, ohne Next-Server (Node >= 22.18, Type-Stripping). Nur synthetische Daten,
 * Adressen aus den reservierten Dokumentationsbereichen (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, 2001:db8::/32).
 * Prüft:
 * - pruefeBearer: Adresse zuerst, dann Token (zeitkonstant); nur `x-nf-client-connection-ip`, nie Weiterleitungsköpfe
 * - strenge Adressen: kein CIDR, keine Zone, kein Port, keine Klammern, kein Hostname, keine führenden Nullen
 * - doppelte Köpfe, fehlender Kopf, fehlerhafte oder leere Konfiguration → fail-closed (eine Liste: alle gültig oder nichts)
 * - IPv6 normalisiert (Gross-/Kleinschreibung, Kurzform, IPv4-gemappt)
 * - Netlify: Variable Pflicht; ohne Netlify und ohne Variable bleibt der Testbetrieb funktionsfähig
 * - empfaengerBereit: Pause und Konfigurationsfehler; anruf-Route: 503 vor Nebenwirkungen, direkter Anstoss nur mit HTTPS
 *
 *   node scripts/onecall-zugang-test.mjs
 */
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

registerHooks({
    resolve(spezifizierer, kontext, weiter) {
        let s = spezifizierer;
        if (s.startsWith('@/')) s = pathToFileURL(path.join(ROOT, 'src', s.slice(2))).href;
        try {
            return weiter(s, kontext);
        } catch (e) {
            if ((s.startsWith('.') || s.startsWith('file:')) && !/\.[cm]?[jt]sx?$/.test(s)) {
                return weiter(s + '.ts', kontext);
            }
            throw e;
        }
    },
});

const UMGEBUNG = ['ONECALL_IA_PROOF', 'NETLIFY', 'SITE_ID', 'NETLIFY_BLOBS_CONTEXT', 'AWS_LAMBDA_FUNCTION_NAME', 'ONECALL_RECEIVER_IP', 'ONECALL_DEMO_PAUSED', 'DEMO_TOKEN'];
function zuruecksetzen() {
    for (const k of UMGEBUNG) delete process.env[k];
    delete globalThis.netlifyBlobsContext;
}
zuruecksetzen();

let ok = 0;
let fehlerAnzahl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else {
        fehlerAnzahl++;
        console.error(`FEHLER: ${name}${detail ? ' — ' + detail : ''}`);
    }
}

const api = await import('../src/lib/demo/api.ts');

const TOKEN = 'test-token-0123456789abcdef';
const A = '192.0.2.10';
const B = '198.51.100.7';
const V6 = '2001:db8::1';
const anfrage = (ip, extra = {}, token = TOKEN) => {
    const kopf = new Headers(extra);
    if (ip !== null) kopf.set('x-nf-client-connection-ip', ip);
    if (token !== null) kopf.set('authorization', `Bearer ${token}`);
    return new Request('https://example.invalid/api/demo/warteschlange', { headers: kopf });
};
const erlaubt = (ip, env) => api.empfaengerErlaubt(anfrage(ip), env);

try {
    /* ---------------- Konfiguration ---------------- */
    {
        const k = (v, netlify = false) => api.empfaengerKonfig({ ...(v === undefined ? {} : { ONECALL_RECEIVER_IP: v }), ...(netlify ? { NETLIFY: 'true' } : {}) });
        pruefe('Ohne Variable, ohne Netlify: aus', k(undefined).art === 'aus');
        pruefe('Ohne Variable auf Netlify: fehler', k(undefined, true).art === 'fehler');
        pruefe('Einzeladresse v4 ok', JSON.stringify(k(A)) === JSON.stringify({ art: 'ok', ips: [A] }));
        pruefe('Mehrere Adressen, Leerzeichen erlaubt', JSON.stringify(k(` ${A} , ${B},${V6}`).ips) === JSON.stringify([A, B, '2001:db8:0:0:0:0:0:1']));
        pruefe('Doppelte Einträge werden zusammengefasst', k(`${A},${A}`).ips.length === 1);
        pruefe('IPv6 normalisiert (gross, Kurzform, ausgeschrieben)', k('2001:DB8::0001').ips[0] === '2001:db8:0:0:0:0:0:1' && k('2001:db8:0:0:0:0:0:1').ips[0] === k(V6).ips[0]);
        pruefe('IPv4-gemappt wird als IPv4 geführt', k('::ffff:192.0.2.10').ips[0] === A);
        const schlecht = [
            '',
            '   ',
            ',',
            `${A},`,
            `,${A}`,
            `${A},,${B}`,
            `${A},nicht-gueltig`,
            `${A},${B}/32`,
            '192.0.2.0/24',
            '2001:db8::/32',
            'example.invalid',
            'localhost',
            `${A}:443`,
            `[${V6}]`,
            `[${V6}]:443`,
            'fe80::1%eth0',
            `${V6}%1`,
            '192.0.2.010',
            '192.0.2.256',
            '192.0.2',
            '192.0.2.1.5',
            '0.0.0.0',
            '::',
            '::ffff:0.0.0.0',
            '2001:db8::1::2',
            '2001:db8:::1',
            '0x7f.0.0.1',
            '3221225994',
            `${A};${B}`,
            `${A} ${B}`,
            '*',
            Array.from({ length: 17 }, (_, i) => `192.0.2.${i + 1}`).join(','),
            'a'.repeat(2000),
        ];
        for (const s of schlecht) pruefe(`Fehlerhaft → fehler: ${s.slice(0, 40)}`, k(s).art === 'fehler');
        pruefe('Auch ausserhalb Netlify: gesetzt aber fehlerhaft → fehler', k('abc', false).art === 'fehler');
        pruefe('16 Adressen noch erlaubt', k(Array.from({ length: 16 }, (_, i) => `192.0.2.${i + 1}`).join(',')).art === 'ok');
        pruefe('empfaengerIpGesetzt', api.empfaengerIpGesetzt({}) === false && api.empfaengerIpGesetzt({ ONECALL_RECEIVER_IP: '' }) === true && api.empfaengerIpGesetzt({ ONECALL_RECEIVER_IP: A }) === true);
    }

    /* ---------------- empfaengerErlaubt ---------------- */
    {
        const env = { ONECALL_RECEIVER_IP: `${A}, ${B}, ${V6}`, NETLIFY: 'true' };
        pruefe('Treffer 1', erlaubt(A, env));
        pruefe('Treffer 2', erlaubt(B, env));
        pruefe('IPv6 Treffer, andere Schreibweise', erlaubt('2001:DB8:0:0:0:0:0:1', env) && erlaubt('2001:db8::1', env));
        pruefe('IPv4-gemappt als Treffer', erlaubt('::ffff:192.0.2.10', env));
        pruefe('Andere Adresse abgelehnt', !erlaubt('203.0.113.9', env));
        pruefe('Teilpräfix abgelehnt', !erlaubt('192.0.2.1', env) && !erlaubt('192.0.2.100', env));
        pruefe('Kein Kopf abgelehnt', !erlaubt(null, env));
        pruefe('Leerer Kopf abgelehnt', !erlaubt('', env));
        pruefe('Mit Port abgelehnt', !erlaubt(`${A}:443`, env));
        pruefe('Mit Klammern abgelehnt', !erlaubt(`[${V6}]`, env));
        pruefe('Mit Zone abgelehnt', !erlaubt(`${V6}%eth0`, env));
        pruefe('Mit CIDR abgelehnt', !erlaubt(`${A}/32`, env));
        pruefe('Hostname abgelehnt', !erlaubt('example.invalid', env));
        pruefe('Führende Nullen abgelehnt', !erlaubt('192.0.2.010', env));
        pruefe('Liste im Kopf abgelehnt', !erlaubt(`${A}, ${B}`, env) && !erlaubt(`203.0.113.9,${A}`, env));
        const doppelt = new Headers([
            ['x-nf-client-connection-ip', A],
            ['x-nf-client-connection-ip', A],
        ]);
        pruefe('Doppelter Kopf (auch gleich) abgelehnt', !api.empfaengerErlaubt(new Request('https://example.invalid/', { headers: doppelt }), env));
        const doppelt2 = new Headers([
            ['x-nf-client-connection-ip', '203.0.113.9'],
            ['x-nf-client-connection-ip', A],
        ]);
        pruefe('Doppelter Kopf, zweiter passt: abgelehnt', !api.empfaengerErlaubt(new Request('https://example.invalid/', { headers: doppelt2 }), env));
        for (const kopf of ['x-forwarded-for', 'x-real-ip', 'forwarded', 'x-client-ip', 'cf-connecting-ip', 'true-client-ip', 'x-original-forwarded-for']) {
            const r = new Request('https://example.invalid/', { headers: { [kopf]: kopf === 'forwarded' ? `for=${A}` : A } });
            pruefe(`Weiterleitungskopf ${kopf} zählt nie`, !api.empfaengerErlaubt(r, env));
            const r2 = new Request('https://example.invalid/', { headers: { [kopf]: A, 'x-nf-client-connection-ip': '203.0.113.9' } });
            pruefe(`Weiterleitungskopf ${kopf} überstimmt Netlify-Kopf nicht`, !api.empfaengerErlaubt(r2, env));
        }
        // Konfiguration kaputt → niemand kommt hinein, auch nicht die «richtige» Adresse
        pruefe('Eine ungültige Adresse in der Liste sperrt alle', !erlaubt(A, { ONECALL_RECEIVER_IP: `${A},${B}/32` }));
        pruefe('Leere Variable sperrt', !erlaubt(A, { ONECALL_RECEIVER_IP: '' }));
        pruefe('Auf Netlify ohne Variable: gesperrt', !erlaubt(A, { NETLIFY: 'true' }));
        for (const [name, e] of [
            ['SITE_ID', { SITE_ID: 'x' }],
            ['NETLIFY_BLOBS_CONTEXT', { NETLIFY_BLOBS_CONTEXT: 'x' }],
            ['AWS_LAMBDA_FUNCTION_NAME', { AWS_LAMBDA_FUNCTION_NAME: 'x' }],
        ]) pruefe(`Netlify-Erkennung über ${name}: Variable Pflicht`, !erlaubt(A, e));
        pruefe('Offline ohne Variable: erlaubt (auch ohne Kopf)', erlaubt(null, {}) && erlaubt(A, {}));
        // Auch ausserhalb von Netlify: sobald gesetzt, gilt die Prüfung
        pruefe('Offline mit Variable: nur Treffer', erlaubt(A, { ONECALL_RECEIVER_IP: A }) && !erlaubt(B, { ONECALL_RECEIVER_IP: A }) && !erlaubt(null, { ONECALL_RECEIVER_IP: A }));
    }

    /* ---------------- pruefeBearer ---------------- */
    {
        zuruecksetzen();
        process.env.DEMO_TOKEN = TOKEN;
        pruefe('Offline ohne Variable: Token genügt (Testbetrieb)', api.pruefeBearer(anfrage(null)) === true);
        pruefe('Offline ohne Variable: falsches Token abgelehnt', api.pruefeBearer(anfrage(null, {}, `${TOKEN}x`)) === false);
        pruefe('Kein Token abgelehnt', api.pruefeBearer(anfrage(null, {}, null)) === false);

        process.env.ONECALL_RECEIVER_IP = `${A},${B}`;
        pruefe('Mit Variable: richtige Adresse + Token', api.pruefeBearer(anfrage(A)) === true && api.pruefeBearer(anfrage(B)) === true);
        pruefe('Mit Variable: richtige Adresse, falsches Token', api.pruefeBearer(anfrage(A, {}, 'x'.repeat(TOKEN.length))) === false);
        pruefe('Mit Variable: falsche Adresse, richtiges Token', api.pruefeBearer(anfrage('203.0.113.9')) === false);
        pruefe('Mit Variable: fehlender Kopf', api.pruefeBearer(anfrage(null)) === false);
        pruefe('Mit Variable: nur x-forwarded-for', api.pruefeBearer(anfrage(null, { 'x-forwarded-for': A })) === false);
        pruefe('Mit Variable: x-forwarded-for + falscher Netlify-Kopf', api.pruefeBearer(anfrage('203.0.113.9', { 'x-forwarded-for': A })) === false);

        process.env.ONECALL_RECEIVER_IP = `${A},kaputt`;
        pruefe('Fehlerhafte Variable: alles gesperrt', api.pruefeBearer(anfrage(A)) === false);

        zuruecksetzen();
        process.env.DEMO_TOKEN = TOKEN;
        process.env.NETLIFY = 'true';
        pruefe('Netlify ohne Variable: gesperrt (Pflicht)', api.pruefeBearer(anfrage(A)) === false);
        process.env.ONECALL_RECEIVER_IP = A;
        pruefe('Netlify gesperrt ohne neuen Prüfwert', !api.pruefeBearer(anfrage(A)));
        const ia = 'b'.repeat(64);
        process.env.ONECALL_IA_PROOF = (await import('node:crypto')).createHash('sha256').update(ia).digest('hex');
        pruefe('Netlify verlangt die getrennte Berechtigung', api.pruefeBearer(anfrage(A, {}, ia)));
        pruefe('Alte Anlage sieht keine Daten', !api.pruefeBearer(anfrage(A)) && api.alterAbholer(anfrage(A)));
        pruefe('Prüfwert selbst genügt nicht', !api.pruefeBearer(anfrage(A, {}, process.env.ONECALL_IA_PROOF)));
        pruefe('Richtiger Empfänger, falsche IP', !api.pruefeBearer(anfrage('203.0.113.9', {}, ia)));
        pruefe('Auch die bisherige Abholung braucht die richtige IP', !api.alterAbholer(anfrage('203.0.113.9')));
        pruefe('Neuer Empfänger ist nicht der alte', !api.alterAbholer(anfrage(A, {}, ia)));
        process.env.ONECALL_IA_PROOF = 'kaputt';
        pruefe('Defekter Prüfwert sperrt auch das richtige Token', !api.pruefeBearer(anfrage(A, {}, ia)));

        // Adressprüfung kommt vor der Tokenprüfung: ohne passende Adresse kein Treffer, selbst mit zu kurzem/fehlendem Token
        delete process.env.DEMO_TOKEN;
        pruefe('Ohne DEMO_TOKEN nie freigegeben', api.pruefeBearer(anfrage(A)) === false);
        process.env.DEMO_TOKEN = 'kurz';
        pruefe('Zu kurzes DEMO_TOKEN nie freigegeben', api.pruefeBearer(anfrage(A, {}, 'kurz')) === false);
        zuruecksetzen();
    }

    /* ---------------- empfaengerBereit ---------------- */
    {
        pruefe('Offline ohne Variable: bereit', api.empfaengerBereit({}) === true);
        pruefe('Netlify ohne Variable: nicht bereit', api.empfaengerBereit({ NETLIFY: 'true' }) === false);
        pruefe('Netlify ohne IA gesperrt', api.empfaengerBereit({ NETLIFY: 'true', ONECALL_RECEIVER_IP: A }) === false);
        pruefe('Netlify mit IA bereit', api.empfaengerBereit({ NETLIFY: 'true', ONECALL_RECEIVER_IP: A, DEMO_TOKEN: TOKEN, ONECALL_IA_PROOF: 'a'.repeat(64) }) === true);
        pruefe('Netlify mit fehlerhafter Variable: nicht bereit', api.empfaengerBereit({ NETLIFY: 'true', ONECALL_RECEIVER_IP: `${A}/32` }) === false);
        pruefe('Offline mit fehlerhafter Variable: nicht bereit', api.empfaengerBereit({ ONECALL_RECEIVER_IP: 'abc' }) === false);
        pruefe('Offline mit leerer Variable: nicht bereit', api.empfaengerBereit({ ONECALL_RECEIVER_IP: '' }) === false);
        pruefe('Pause 1: nicht bereit (offline)', api.empfaengerBereit({ ONECALL_DEMO_PAUSED: '1' }) === false);
        pruefe('Pause 1: nicht bereit (Netlify, gültig)', api.empfaengerBereit({ NETLIFY: 'true', ONECALL_RECEIVER_IP: A, ONECALL_DEMO_PAUSED: '1' }) === false);
        pruefe('Pause 0 / leer: ohne Wirkung', api.empfaengerBereit({ ONECALL_DEMO_PAUSED: '0' }) === true && api.empfaengerBereit({ ONECALL_DEMO_PAUSED: '' }) === true);
        pruefe('Standard ist process.env', (() => {
            zuruecksetzen();
            const a = api.empfaengerBereit() === true;
            process.env.ONECALL_DEMO_PAUSED = '1';
            const b = api.empfaengerBereit() === false;
            zuruecksetzen();
            return a && b;
        })());
    }

    /* ---------------- anruf-Route (Quelltext: Reihenfolge und Anstoss) ---------------- */
    {
        const quelle = readFileSync(path.join(ROOT, 'src', 'app', 'api', 'demo', 'anruf', 'route.ts'), 'utf8');
        const pos = (s) => quelle.indexOf(s);
        const bereit = pos('empfaengerBereit()');
        pruefe('Route importiert empfaengerBereit und empfaengerIpGesetzt', /import \{[^}]*empfaengerBereit[^}]*\} from '@\/lib\/demo\/api'/.test(quelle) && /import \{[^}]*empfaengerIpGesetzt[^}]*\} from '@\/lib\/demo\/api'/.test(quelle));
        pruefe('Route: Bereitschaft wird geprüft', bereit > 0);
        pruefe('Route: 503 mit allgemeiner Meldung', /if \(!empfaengerBereit\(\)\)[\s\S]{0,300}503/.test(quelle) && !/if \(!empfaengerBereit\(\)\)[\s\S]{0,300}ONECALL_/.test(quelle));
        for (const spaeter of ['leseScan(', 'pruefeBindung(req', 'pruefeTurnstileToken(', 'anrufReservieren(p)', 'erstelleAuftrag(', 'nimmAnrufAn({']) {
            pruefe(`Route: 503-Prüfung vor ${spaeter}`, bereit > 0 && pos(spaeter) > bereit, spaeter);
        }
        pruefe('Route: direkter Anstoss nur mit geprüfter URL', quelle.includes("url.protocol !== 'https:'") && quelle.includes("url.pathname !== '/api/demo/anstoss'") && quelle.includes("url.hostname !== 'hook.calloneai.com'") && quelle.includes('await stosseAn(id, { url, token })') && quelle.includes('onecall/ia/dispatch/v1'));
        pruefe('Route: stosseAn nur an dieser einen Stelle aufgerufen', (quelle.match(/stosseAn\(/g) ?? []).length === 1);
    }
} finally {
    zuruecksetzen();
}

console.log(`onecall-zugang-test: ${ok} bestanden, ${fehlerAnzahl} fehlgeschlagen`);
process.exit(fehlerAnzahl ? 1 : 0);
