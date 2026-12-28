#!/usr/bin/env node
/**
 * onecall-backend-test.mjs — Offline-Tests der OneCall-Demo ohne Handelsregister (Backend).
 *
 * Prüft ohne Netz, ohne Netlify und ohne Next-Server (Node >= 22.18, Type-Stripping):
 * - Turnstile: Pflicht, fail-closed, Aktion + Hostname, Einmal-Einlösung (auch bei Doppelklick; dauerhaft
 *   nur für von Cloudflare bestätigte Tokens, atomar vor der Aktion)
 * - Aufräumen der Sicherheitsdaten: begrenzt, parallel, mit Warte-Obergrenze im kritischen Pfad
 * - Profil-Route: Team-Nachladen ≤ 600 ms, KI-Frist ≤ 7,5 s
 * - Scan-Bindung (Cookie, Hash, Ablauf, fremde Scans)
 * - clientIp vertraut weitergeleiteten Köpfen nicht auf Netlify
 * - Reihenfolge und Aufbau der Routen (Quelltext-Prüfung), Handelsregister-Route 410
 *
 *   node scripts/onecall-backend-test.mjs
 */
import { registerHooks } from 'node:module';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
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

// Umgebung deterministisch: kein Netlify, keine Schlüssel
for (const k of ['NETLIFY', 'SITE_ID', 'NETLIFY_BLOBS_CONTEXT', 'AWS_LAMBDA_FUNCTION_NAME', 'TURNSTILE_SECRET', 'TURNSTILE_SITE_KEY', 'ONECALL_TURNSTILE_HOSTS']) {
    delete process.env[k];
}
delete globalThis.netlifyBlobsContext;

let ok = 0;
let fehlerAnzahl = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) {
        ok++;
    } else {
        fehlerAnzahl++;
        console.error(`FEHLER: ${name}${detail ? ' — ' + detail : ''}`);
    }
}

const api = await import('../src/lib/demo/api.ts');
const ts = await import('../src/lib/demo/turnstile.ts');
const bind = await import('../src/lib/demo/scanbindung.ts');
const lz = await import('../src/lib/demo/laufzeit.ts');

const gutesToken = (n = 'a') => `0.${n.repeat(40)}-_x`;
const SECRET = 'test-secret-nicht-echt';
const jetzt = Date.parse('2026-12-17T10:00:00Z');
const frischTs = new Date(jetzt - 5_000).toISOString();

function siteverify(felder = {}) {
    return { success: true, action: 'onecall_scan', hostname: 'infraone.ch', challenge_ts: frischTs, 'error-codes': [], ...felder };
}
function mockFetch(antwort, { status = 200, wirf = null } = {}) {
    const aufrufe = [];
    const f = async (url, init) => {
        aufrufe.push({ url, methode: init?.method, body: init?.body, signal: init?.signal });
        if (wirf) throw wirf;
        return { ok: status >= 200 && status < 300, status, json: async () => antwort };
    };
    f.aufrufe = aufrufe;
    return f;
}
function mockSpeicher() {
    const menge = new Set();
    return {
        menge,
        async beanspruche(hash) {
            // asynchron wie ein echter Speicher; atomar (Set.has + add ohne Unterbrechung)
            await Promise.resolve();
            if (menge.has(hash)) return false;
            menge.add(hash);
            return true;
        },
    };
}
function opt(zusatz = {}) {
    return { token: gutesToken(), aktion: 'onecall_scan', ip: '203.0.113.7', secret: SECRET, jetzt, fetchFn: mockFetch(siteverify()), speicher: mockSpeicher(), ...zusatz };
}

/* ---------------- Konstanten ---------------- */
pruefe('Aktion scan', ts.TURNSTILE_AKTION_SCAN === 'onecall_scan');
pruefe('Aktion anruf', ts.TURNSTILE_AKTION_ANRUF === 'onecall_call');

/* ---------------- Hostliste ---------------- */
pruefe('Hosts: Vorgabe', JSON.stringify(ts.erlaubteHosts(undefined)) === JSON.stringify(['infraone.ch', 'www.infraone.ch']));
pruefe('Hosts: leer → Vorgabe', ts.erlaubteHosts('  ').length === 2);
pruefe('Hosts: Liste, Gross/Klein, Punkt am Ende', JSON.stringify(ts.erlaubteHosts('Preview.Example.net., infraone.ch')) === JSON.stringify(['preview.example.net', 'infraone.ch']));
pruefe('Hosts: Platzhalter/URL werden nicht übernommen → leer (fail-closed)', ts.erlaubteHosts('*.ch, https://x.ch').length === 0);

/* ---------------- Bewertung der siteverify-Antwort ---------------- */
const H = ['infraone.ch', 'www.infraone.ch'];
pruefe('Bewertung: gültig', ts.bewerteSiteverify(siteverify(), 'onecall_scan', H, jetzt).ok === true);
pruefe('Bewertung: www-Host gültig', ts.bewerteSiteverify(siteverify({ hostname: 'WWW.infraone.ch' }), 'onecall_scan', H, jetzt).ok === true);
pruefe('Bewertung: falsche Aktion', ts.bewerteSiteverify(siteverify({ action: 'onecall_call' }), 'onecall_scan', H, jetzt).grund === 'aktion');
pruefe('Bewertung: Aktion fehlt', ts.bewerteSiteverify(siteverify({ action: undefined }), 'onecall_scan', H, jetzt).grund === 'aktion');
pruefe('Bewertung: falscher Host', ts.bewerteSiteverify(siteverify({ hostname: 'evil.example' }), 'onecall_scan', H, jetzt).grund === 'host');
pruefe('Bewertung: Host mit Suffix-Trick', ts.bewerteSiteverify(siteverify({ hostname: 'infraone.ch.evil.example' }), 'onecall_scan', H, jetzt).grund === 'host');
pruefe('Bewertung: Host fehlt', ts.bewerteSiteverify(siteverify({ hostname: undefined }), 'onecall_scan', H, jetzt).grund === 'host');
pruefe('Bewertung: success false', ts.bewerteSiteverify({ success: false, 'error-codes': ['invalid-input-response'] }, 'onecall_scan', H, jetzt).grund === 'abgelehnt');
pruefe('Bewertung: Duplikat', ts.bewerteSiteverify({ success: false, 'error-codes': ['timeout-or-duplicate'] }, 'onecall_scan', H, jetzt).grund === 'abgelehnt');
pruefe('Bewertung: ungültiges Secret = Konfiguration', ts.bewerteSiteverify({ success: false, 'error-codes': ['invalid-input-secret'] }, 'onecall_scan', H, jetzt).grund === 'konfiguration');
pruefe('Bewertung: zu altes Token', ts.bewerteSiteverify(siteverify({ challenge_ts: new Date(jetzt - 10 * 60_000).toISOString() }), 'onecall_scan', H, jetzt).grund === 'alt');
pruefe('Bewertung: Müll', ts.bewerteSiteverify('x', 'onecall_scan', H, jetzt).grund === 'format' && ts.bewerteSiteverify(null, 'onecall_scan', H, jetzt).ok === false);

/* ---------------- Prüfung: fail-closed ---------------- */
{
    const f = mockFetch(siteverify());
    ts.lokaleClaimsLeeren();
    const r = await ts.pruefeTurnstileToken(opt({ secret: '', fetchFn: f }));
    pruefe('Secret fehlt → 503, kein Abruf', r.ok === false && r.status === 503 && r.code === 'turnstile_nicht_konfiguriert' && f.aufrufe.length === 0);
    pruefe('Secret fehlt: verständliche Meldung (Telefonnummer, kein ß)', /052 222 18 18/.test(r.meldung) && !r.meldung.includes('ß'));
    const r2 = await ts.pruefeTurnstileToken({ token: gutesToken('b'), aktion: 'onecall_scan', fetchFn: f, speicher: mockSpeicher() });
    pruefe('Secret aus Umgebung fehlt → 503 (kein Testumgehung)', r2.ok === false && r2.status === 503 && f.aufrufe.length === 0);
    const r3 = await ts.pruefeTurnstileToken(opt({ hosts: [], fetchFn: f, token: gutesToken('c') }));
    pruefe('Hostliste leer → 503', r3.ok === false && r3.status === 503 && f.aufrufe.length === 0);
}
{
    ts.lokaleClaimsLeeren();
    const f = mockFetch(siteverify());
    for (const t of [undefined, null, '', 42, {}]) {
        const r = await ts.pruefeTurnstileToken(opt({ token: t, fetchFn: f }));
        pruefe(`Token ${JSON.stringify(t)} → 403 fehlt`, r.ok === false && r.status === 403 && r.code === 'turnstile_fehlt');
    }
    for (const t of ['kurz', 'a'.repeat(2049), 'mit leerzeichen ' + 'a'.repeat(30), 'x'.repeat(30) + '\n']) {
        const r = await ts.pruefeTurnstileToken(opt({ token: t, fetchFn: f }));
        pruefe(`Token ungültig (${String(t).slice(0, 8)}…) → 403`, r.ok === false && r.status === 403);
    }
    pruefe('Fehlende/ungültige Token lösen keinen Abruf aus', f.aufrufe.length === 0);
}

/* ---------------- Prüfung: Erfolg und Abweisungen ---------------- */
{
    ts.lokaleClaimsLeeren();
    const f = mockFetch(siteverify());
    const r = await ts.pruefeTurnstileToken(opt({ fetchFn: f }));
    const a = f.aufrufe[0];
    pruefe('Gültig → ok', r.ok === true);
    pruefe('siteverify: URL, POST, Secret, Token, remoteip', a?.url === ts.SITEVERIFY_URL && a.methode === 'POST' && a.body.get('secret') === SECRET && a.body.get('response') === gutesToken() && a.body.get('remoteip') === '203.0.113.7');
    pruefe('siteverify: Frist gesetzt', a?.signal instanceof AbortSignal);
}
{
    ts.lokaleClaimsLeeren();
    const f = mockFetch(siteverify());
    await ts.pruefeTurnstileToken(opt({ fetchFn: f, ip: 'lokal', token: gutesToken('d') }));
    pruefe('remoteip nur bei gültiger IP', !f.aufrufe[0].body.has('remoteip'));
}
{
    ts.lokaleClaimsLeeren();
    const r = await ts.pruefeTurnstileToken(opt({ aktion: 'onecall_call', fetchFn: mockFetch(siteverify({ action: 'onecall_scan' })) }));
    pruefe('Scan-Token für den Anruf → 403', r.ok === false && r.status === 403);
    ts.lokaleClaimsLeeren();
    const r2 = await ts.pruefeTurnstileToken(opt({ aktion: 'onecall_call', fetchFn: mockFetch(siteverify({ action: 'onecall_call' })) }));
    pruefe('Anruf-Token für den Anruf → ok', r2.ok === true);
    ts.lokaleClaimsLeeren();
    const r3 = await ts.pruefeTurnstileToken(opt({ fetchFn: mockFetch(siteverify({ hostname: 'evil.example' })) }));
    pruefe('Fremder Hostname → 403', r3.ok === false && r3.status === 403);
    ts.lokaleClaimsLeeren();
    const r4 = await ts.pruefeTurnstileToken(opt({ hosts: ['preview.example.net'], fetchFn: mockFetch(siteverify({ hostname: 'preview.example.net' })) }));
    pruefe('Konfigurierter Hostname → ok', r4.ok === true);
    ts.lokaleClaimsLeeren();
    const r5 = await ts.pruefeTurnstileToken(opt({ fetchFn: mockFetch({ success: false, 'error-codes': ['invalid-input-response'] }) }));
    pruefe('Cloudflare lehnt ab → 403', r5.ok === false && r5.status === 403 && r5.code === 'turnstile_abgelehnt');
    ts.lokaleClaimsLeeren();
    const r6 = await ts.pruefeTurnstileToken(opt({ fetchFn: mockFetch({ success: false, 'error-codes': ['invalid-input-secret'] }) }));
    pruefe('Ungültiges Secret → 503', r6.ok === false && r6.status === 503);
}
{
    ts.lokaleClaimsLeeren();
    const r = await ts.pruefeTurnstileToken(opt({ fetchFn: mockFetch(null, { wirf: new Error('netz') }) }));
    pruefe('Netzfehler → 503 (fail-closed)', r.ok === false && r.status === 503 && r.code === 'turnstile_netz');
    ts.lokaleClaimsLeeren();
    const r2 = await ts.pruefeTurnstileToken(opt({ fetchFn: mockFetch({}, { status: 500 }) }));
    pruefe('HTTP 500 → 503', r2.ok === false && r2.status === 503);
    ts.lokaleClaimsLeeren();
    const kaputt = async () => ({ ok: true, status: 200, json: async () => { throw new Error('kein json'); } });
    const r3 = await ts.pruefeTurnstileToken(opt({ fetchFn: kaputt }));
    pruefe('Kein JSON → 503', r3.ok === false && r3.status === 503);
    ts.lokaleClaimsLeeren();
    const f = mockFetch(siteverify());
    const r4 = await ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher: { beanspruche: async () => { throw new Error('speicher'); } } }));
    pruefe('Speicherfehler nach gültiger Prüfung → 503 (fail-closed, keine Aktion)', r4.ok === false && r4.status === 503 && r4.code === 'turnstile_speicher' && f.aufrufe.length === 1);
}

/* ---------------- Nur bestätigte Tokens werden dauerhaft beansprucht ---------------- */
{
    const faelle = [
        ['Cloudflare lehnt ab', mockFetch({ success: false, 'error-codes': ['invalid-input-response'] })],
        ['falsche Aktion', mockFetch(siteverify({ action: 'onecall_call' }))],
        ['fremder Host', mockFetch(siteverify({ hostname: 'evil.example' }))],
        ['zu altes Token', mockFetch(siteverify({ challenge_ts: new Date(jetzt - 10 * 60_000).toISOString() }))],
        ['Netzfehler', mockFetch(null, { wirf: new Error('netz') })],
        ['HTTP 500', mockFetch({}, { status: 500 })],
    ];
    for (const [name, f] of faelle) {
        ts.lokaleClaimsLeeren();
        const speicher = mockSpeicher();
        const r = await ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('h') }));
        pruefe(`Unbestätigtes Token (${name}) → abgewiesen, nichts dauerhaft gespeichert`, r.ok === false && speicher.menge.size === 0 && f.aufrufe.length === 1);
    }
    // Reihenfolge: erst siteverify, dann dauerhafte Beanspruchung
    ts.lokaleClaimsLeeren();
    const ereignisse = [];
    const f = mockFetch(siteverify());
    const wrapFetch = async (...a) => {
        ereignisse.push('siteverify');
        return f(...a);
    };
    const sp = { async beanspruche() { ereignisse.push('claim'); return true; } };
    const r = await ts.pruefeTurnstileToken(opt({ fetchFn: wrapFetch, speicher: sp, token: gutesToken('i') }));
    pruefe('Reihenfolge: siteverify vor dauerhafter Beanspruchung, vor der Aktion', r.ok === true && ereignisse.join(',') === 'siteverify,claim');
    // lokal beanspruchtes, aber unbestätigtes Token: Wiederholung wird ohne Netz und ohne Speicher abgewiesen
    ts.lokaleClaimsLeeren();
    const f2 = mockFetch({ success: false, 'error-codes': ['invalid-input-response'] });
    const sp2 = mockSpeicher();
    await ts.pruefeTurnstileToken(opt({ fetchFn: f2, speicher: sp2, token: gutesToken('j') }));
    const w = await ts.pruefeTurnstileToken(opt({ fetchFn: f2, speicher: sp2, token: gutesToken('j') }));
    pruefe('Wiederholung eines abgelehnten Tokens → 409 ohne zweiten Abruf', w.ok === false && w.status === 409 && f2.aufrufe.length === 1 && sp2.menge.size === 0);
}

/* ---------------- Einmal-Einlösung ---------------- */
{
    ts.lokaleClaimsLeeren();
    const speicher = mockSpeicher();
    const f = mockFetch(siteverify());
    const a = await ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('e') }));
    const b = await ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('e') }));
    pruefe('Wiederholung (gleiche Instanz) → 409', a.ok === true && b.ok === false && b.status === 409 && b.code === 'turnstile_verwendet');
    pruefe('Wiederholung ruft Cloudflare nicht nochmals', f.aufrufe.length === 1);
    ts.lokaleClaimsLeeren(); // andere Instanz: nur der verteilte Speicher kennt das Token
    const c = await ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('e') }));
    pruefe('Wiederholung (andere Instanz) → 409 über verteilten Speicher', c.ok === false && c.status === 409 && c.code === 'turnstile_verwendet');
    pruefe('Wiederholung (andere Instanz): Cloudflare bestätigt zuerst, dann scheitert die atomare Beanspruchung', f.aufrufe.length === 2);
    pruefe('Beanspruchung speichert nur den Hash', [...speicher.menge].every((h) => /^[a-f0-9]{64}$/.test(h) && !h.includes(gutesToken('e'))) && speicher.menge.size === 1);
}
{
    ts.lokaleClaimsLeeren();
    const speicher = mockSpeicher();
    const f = mockFetch(siteverify());
    const erg = await Promise.all([1, 2, 3, 4, 5].map(() => ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('f') }))));
    pruefe('Doppelklick (5 gleichzeitig): genau eine Prüfung ok', erg.filter((r) => r.ok).length === 1 && erg.filter((r) => !r.ok && r.status === 409).length === 4);
    pruefe('Doppelklick: genau ein Abruf bei Cloudflare', f.aufrufe.length === 1);
}
{
    // verteilter Wettlauf: zwei Instanzen (lokale Caches getrennt simuliert über gemeinsamen Speicher + Leeren zwischen den Starts)
    const speicher = mockSpeicher();
    const f = mockFetch(siteverify());
    ts.lokaleClaimsLeeren();
    const p1 = ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('g') }));
    ts.lokaleClaimsLeeren();
    const p2 = ts.pruefeTurnstileToken(opt({ fetchFn: f, speicher, token: gutesToken('g') }));
    const [r1, r2] = await Promise.all([p1, p2]);
    pruefe('Verteilter Wettlauf: genau eine Prüfung ok, die andere 409', [r1, r2].filter((r) => r.ok).length === 1 && [r1, r2].filter((r) => !r.ok && r.status === 409).length === 1);
    pruefe('Verteilter Wettlauf: beide Instanzen fragen Cloudflare, nur ein dauerhafter Claim', f.aufrufe.length === 2 && speicher.menge.size === 1);
}
pruefe('Antwort-Helfer: {fehler, code}', await (async () => {
    const res = ts.turnstileAntwort({ ok: false, status: 409, code: 'turnstile_verwendet', meldung: 'x' });
    const j = await res.json();
    return res.status === 409 && j.fehler === 'x' && j.code === 'turnstile_verwendet';
})());

/* ---------------- Scan-Bindung ---------------- */
function mockBindungsSpeicher() {
    const m = new Map();
    return {
        m,
        async lese(k) {
            return m.has(k) ? structuredClone(m.get(k)) : null;
        },
        async schreibe(k, v) {
            m.set(k, structuredClone(v));
        },
    };
}
function reqMitCookie(cookie) {
    return new Request('https://infraone.ch/api/demo/anruf', { method: 'POST', headers: cookie ? { cookie } : {} });
}
{
    const t = bind.neuesBindungsToken();
    pruefe('Bindungs-Token: 43 Zeichen base64url', /^[A-Za-z0-9_-]{43}$/.test(t) && t !== bind.neuesBindungsToken());
    const k = bind.bindungCookieKopf(t, true);
    pruefe('Cookie: HttpOnly, SameSite=Strict, Path=/api/demo, Secure, Max-Age', /HttpOnly/.test(k) && /SameSite=Strict/.test(k) && /Path=\/api\/demo(;|$)/.test(k) && /Secure/.test(k) && /Max-Age=7200/.test(k) && k.startsWith(`onecall_scan_bind=${t};`));
    pruefe('Cookie lokal ohne Secure', !/Secure/.test(bind.bindungCookieKopf(t, false)));
    pruefe('bindungAusAnfrage: vorhandenes Token', bind.bindungAusAnfrage(reqMitCookie(`x=1; onecall_scan_bind=${t}`)).token === t && bind.bindungAusAnfrage(reqMitCookie(`onecall_scan_bind=${t}`)).neu === false);
    pruefe('bindungAusAnfrage: ungültiges Cookie → neues Token', bind.bindungAusAnfrage(reqMitCookie('onecall_scan_bind=kurz')).neu === true && bind.bindungAusAnfrage(reqMitCookie(null)).neu === true);

    const s = mockBindungsSpeicher();
    const scanId = 's-abcdefghij123456';
    await bind.speichereBindung(scanId, t, jetzt + 3_600_000, s);
    const roh = JSON.stringify([...s.m.values()]);
    pruefe('Speicher enthält nur den Hash, nie das Token', !roh.includes(t) && /"hash":"[a-f0-9]{64}"/.test(roh));
    pruefe('Gleicher Browser → ok', (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${t}`), scanId, s, jetzt)) === true);
    const fremd = bind.neuesBindungsToken();
    pruefe('Anderer Browser → abgelehnt', (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${fremd}`), scanId, s, jetzt)) === false);
    pruefe('Kein Cookie → abgelehnt', (await bind.pruefeBindung(reqMitCookie(null), scanId, s, jetzt)) === false);
    pruefe('Ungültiges Cookie → abgelehnt', (await bind.pruefeBindung(reqMitCookie('onecall_scan_bind=zu-kurz'), scanId, s, jetzt)) === false);
    pruefe('Anderer Scan ohne Bindung → abgelehnt', (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${t}`), 's-' + 'z'.repeat(16), s, jetzt)) === false);
    pruefe('Ungültige scan_id → abgelehnt', (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${t}`), '../scan/x', s, jetzt)) === false);
    pruefe('Abgelaufene Bindung → abgelehnt', (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${t}`), scanId, s, jetzt + 7_200_000)) === false);
    // ein Browser, mehrere Scans
    const zweiterScan = 's-' + 'b'.repeat(16);
    await bind.speichereBindung(zweiterScan, t, jetzt + 3_600_000, s);
    pruefe('Ein Browser, zwei Scans → beide ok', (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${t}`), zweiterScan, s, jetzt)) === true && (await bind.pruefeBindung(reqMitCookie(`onecall_scan_bind=${t}`), scanId, s, jetzt)) === true);
    let geworfen = false;
    try {
        await bind.speichereBindung('kaputt', t, jetzt, s);
    } catch {
        geworfen = true;
    }
    pruefe('speichereBindung: ungültige scan_id wirft', geworfen);
    const res = bind.bindungAbgewiesen();
    const j = await res.json();
    pruefe('Bindung abgewiesen: 403 {fehler, code}', res.status === 403 && j.code === 'scan_bindung' && typeof j.fehler === 'string' && !j.fehler.includes('ß'));
}

/* ---------------- Aufräumen: begrenzt, parallel, nie im kritischen Pfad ---------------- */
function mockAufraeumSpeicher(anzahl, { verzoegerungMs = 0 } = {}) {
    const m = new Map();
    for (let i = 0; i < anzahl; i++) {
        m.set(`scanbindung/s-${String(i).padStart(16, '0')}`, { hash: 'x', ablauf: jetzt - 1000 });
        m.set(`turnstile/${String(i).padStart(64, '0')}`, { ablauf: jetzt - 1000 });
    }
    let laufend = 0;
    const s = {
        m,
        maxParallel: 0,
        gelesen: 0,
        async lese(k) {
            laufend++;
            s.maxParallel = Math.max(s.maxParallel, laufend);
            s.gelesen++;
            if (verzoegerungMs) await new Promise((r) => setTimeout(r, verzoegerungMs));
            else await Promise.resolve();
            laufend--;
            return m.has(k) ? structuredClone(m.get(k)) : null;
        },
        async schreibe(k, v) {
            m.set(k, structuredClone(v));
        },
        async loesche(k) {
            m.delete(k);
        },
        async liste(p) {
            return [...m.keys()].filter((k) => k.startsWith(p));
        },
    };
    return s;
}
{
    const s = mockAufraeumSpeicher(200);
    const lief = await bind.bereinigeSicherheitsdaten(jetzt, s);
    const rest = [...s.m.keys()].filter((k) => !k.startsWith('meta/')).length;
    pruefe('Aufräumen: läuft, löscht höchstens AUFRAEUMEN_MAX je Präfix', lief === true && rest === 2 * (200 - bind.AUFRAEUMEN_MAX));
    pruefe('Aufräumen: Lesezugriffe parallel, aber begrenzt', s.maxParallel > 1 && s.maxParallel <= bind.AUFRAEUMEN_PARALLEL);
    pruefe('Aufräumen: zweiter Lauf innerhalb von 30 min übersprungen', (await bind.bereinigeSicherheitsdaten(jetzt + 60_000, s)) === false);
    const s2 = mockAufraeumSpeicher(3);
    s2.m.set('scanbindung/s-lebendig00000000', { hash: 'x', ablauf: jetzt + 3_600_000 });
    await bind.bereinigeSicherheitsdaten(jetzt, s2);
    pruefe('Aufräumen: unabgelaufene Einträge bleiben', s2.m.has('scanbindung/s-lebendig00000000') && !s2.m.has(`turnstile/${'0'.padStart(64, '0')}`));
}
{
    // Warte-Obergrenze: ein langsamer Lauf verlängert den kritischen Pfad nur um ~warteMs
    let abgeschlossen = false;
    const t0 = Date.now();
    await bind.bereinigeSicherheitsdatenKurz(40, async () => {
        await new Promise((r) => setTimeout(r, 400));
        abgeschlossen = true;
    });
    const dauer = Date.now() - t0;
    pruefe('Aufräumen kurz: wartet höchstens die Frist (nicht auf den ganzen Lauf)', dauer < 300 && abgeschlossen === false, `dauer=${dauer}`);
    // Fehler im Lauf: weder Ausnahme noch unbehandelte Ablehnung
    let unbehandelt = 0;
    const zaehler = () => { unbehandelt++; };
    process.on('unhandledRejection', zaehler);
    let geworfen2 = false;
    try {
        await bind.bereinigeSicherheitsdatenKurz(40, async () => { throw new Error('speicher kaputt'); });
        await bind.bereinigeSicherheitsdatenKurz(10, () => new Promise((_, rej) => setTimeout(() => rej(new Error('spaet')), 40)));
        await new Promise((r) => setTimeout(r, 120));
    } catch {
        geworfen2 = true;
    }
    process.off('unhandledRejection', zaehler);
    pruefe('Aufräumen kurz: Fehler (sofort und nach der Frist) werfen nie und bleiben nicht unbehandelt', geworfen2 === false && unbehandelt === 0);
    // schneller Lauf: kehrt sofort zurück
    const t1 = Date.now();
    await bind.bereinigeSicherheitsdatenKurz(500, async () => undefined);
    pruefe('Aufräumen kurz: schneller Lauf wartet nicht auf die Frist', Date.now() - t1 < 200);
}

/* ---------------- clientIp ---------------- */
{
    const mit = (h) => new Request('https://infraone.ch/x', { headers: h });
    pruefe('clientIp: Netlify-Kopf gilt', api.clientIp(mit({ 'x-nf-client-connection-ip': '198.51.100.4', 'x-forwarded-for': '1.2.3.4' })) === '198.51.100.4');
    pruefe('clientIp lokal: Rückfall auf x-forwarded-for', api.clientIp(mit({ 'x-forwarded-for': '192.0.2.1, 10.0.0.1' })) === '192.0.2.1');
    process.env.NETLIFY = 'true';
    try {
        pruefe('Netlify erkannt', lz.aufNetlifyLaufzeit() === true);
        pruefe('clientIp auf Netlify: x-forwarded-for wird ignoriert', api.clientIp(mit({ 'x-forwarded-for': '192.0.2.1' })) === 'lokal');
        pruefe('clientIp auf Netlify: x-real-ip wird ignoriert', api.clientIp(mit({ 'x-real-ip': '192.0.2.1' })) === 'lokal');
        pruefe('clientIp auf Netlify: Netlify-Kopf gilt', api.clientIp(mit({ 'x-nf-client-connection-ip': '198.51.100.4' })) === '198.51.100.4');
    } finally {
        delete process.env.NETLIFY;
    }
}

/* ---------------- Meldungen ---------------- */
for (const k of ['turnstileFehlt', 'turnstileVerwendet', 'turnstileNichtVerfuegbar', 'scanBindung', 'handelsregisterEntfernt']) {
    pruefe(`MELDUNG.${k}: Text ohne ß`, typeof api.MELDUNG[k] === 'string' && api.MELDUNG[k].length > 10 && !api.MELDUNG[k].includes('ß'));
}

/* ---------------- Handelsregister-Route: 410 ---------------- */
{
    const route = await import('../src/app/api/demo/handelsregister/route.ts');
    const res = await route.POST(new Request('https://infraone.ch/api/demo/handelsregister', { method: 'POST', body: JSON.stringify({ scan_id: 's-abcdefghij123456' }) }));
    const j = await res.json();
    pruefe('Handelsregister-Route → 410 {fehler, code}', res.status === 410 && typeof j.fehler === 'string' && j.code === 'handelsregister_entfernt');
}

/* ---------------- Aufbau der Routen (Quelltext) ---------------- */
const lies = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const ohneKommentare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const importe = (s) => [...ohneKommentare(s).matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
const pos = (s, muster) => s.search(muster);
{
    const scan = ohneKommentare(lies('src/app/api/demo/scan/route.ts'));
    pruefe('scan: Turnstile-Aktion onecall_scan', scan.includes('TURNSTILE_AKTION_SCAN') && scan.includes('pruefeTurnstileToken'));
    pruefe('scan: genau ein scanneWebsite-Aufruf', (scan.match(/scanneWebsite\(/g) ?? []).length === 1);
    pruefe('scan: keine Vorprüfung, keine zweite Stufe', !/vorpruefung/i.test(scan) && !/stufeZwei|laufend\b/.test(scan));
    pruefe('scan: scan_id im Body → 400', /body\.scan_id !== undefined\) return fehler\(MELDUNG\.allgemein, 400\)/.test(scan));
    pruefe('scan: Reihenfolge Sperrliste → Turnstile → Limit → Filter B → Abruf', pos(scan, /pruefeSperrliste\(/) < pos(scan, /pruefeTurnstileToken\(/) && pos(scan, /pruefeTurnstileToken\(/) < pos(scan, /scanErlaubt\(/) && pos(scan, /scanErlaubt\(/) < pos(scan, /pruefeHostFreigabe\(/) && pos(scan, /pruefeHostFreigabe\(/) < pos(scan, /scanneWebsite\(/));
    pruefe('scan: Bindung gespeichert und Cookie gesetzt', scan.includes('speichereBindung(') && scan.includes('bindungCookieKopf('));
    pruefe('scan: Honigtopf geprüft', scan.includes('honigtopf'));
    pruefe('scan: kein Handelsregister/Zefix', !importe(lies('src/app/api/demo/scan/route.ts')).some((i) => /handelsregister|zefix/i.test(i)));
}
{
    const anruf = ohneKommentare(lies('src/app/api/demo/anruf/route.ts'));
    pruefe('anruf: nur das gebundene Scanprofil bestimmt den Inhalt', anruf.includes('sitzungsProfil({') && /gespraechsProfil\(scan\.profil, d\.aufgaben\)/.test(lies('src/lib/demo/sitzungsprofil.ts')) && /const aufgaben = pruefeAufgaben\(body\.aufgaben\)/.test(anruf) && !/body\s*(?:\.thema|\[['"]thema['"]\])/.test(anruf));
    pruefe('anruf: Turnstile-Aktion onecall_call', anruf.includes('TURNSTILE_AKTION_ANRUF') && anruf.includes('pruefeTurnstileToken'));
    pruefe('anruf: Reihenfolge Bindung → Turnstile → atomare Limit-Reservierung → Auftrag', pos(anruf, /pruefeBindung\(/) < pos(anruf, /pruefeTurnstileToken\(/) && pos(anruf, /pruefeTurnstileToken\(/) < pos(anruf, /anrufReservieren\(/) && pos(anruf, /anrufReservieren\(/) < pos(anruf, /nimmAnrufAn\(/) && pos(anruf, /anrufReservieren\(/) < pos(anruf, /erstelleAuftrag\(/));
    pruefe('anruf: nur Reservieren, kein Lesen-dann-Schreiben und kein zweites Zählen', !/anrufPruefen|anrufZaehlen|zaehle\s*:/.test(anruf) && (anruf.match(/anrufReservieren\(/g) ?? []).length === 1);
    pruefe('anruf: Platz wird bei unsicherem Anlegen nie freigegeben', !/freigeben\(/.test(anruf));
    pruefe('anruf: Aufräumen im Anfragepfad begrenzt (nebenbeiWarteMs)', /nebenbeiWarteMs:\s*NEBENBEI_WARTE_MS/.test(anruf));
    pruefe('anruf: Einwilligung, Honigtopf, Zielländer vor Turnstile', pos(anruf, /honigtopf/) < pos(anruf, /pruefeTurnstileToken\(/) && pos(anruf, /einwilligung/) < pos(anruf, /pruefeTurnstileToken\(/) && pos(anruf, /pruefeRueckrufNummer\(/) < pos(anruf, /pruefeTurnstileToken\(/));
    pruefe('anruf: Anstoss und Auftrag unverändert', anruf.includes('stosseAn') && anruf.includes('erstelleAuftrag') && anruf.includes('antwort({ id: annahme.auftrag.id }, 201)'));
    pruefe('anruf: kein Handelsregister/Nachweis', !/nachweisFuerAnruf|sprechName/.test(anruf) && !importe(lies('src/app/api/demo/anruf/route.ts')).some((i) => /handelsregister|zefix/i.test(i)));
    pruefe('anruf: alter fail-open pruefeTurnstile nicht mehr verwendet', !/\bpruefeTurnstile\(/.test(anruf));
}
for (const rel of ['src/app/api/demo/profil/route.ts', 'src/app/api/demo/faehigkeiten/route.ts']) {
    const q = ohneKommentare(lies(rel));
    pruefe(`${rel}: KI-Endpunkt nur mit Scan-Bindung`, q.includes('pruefeBindung(') && pos(q, /pruefeBindung\(/) < pos(q, /baueProfil\(|faehigkeitenAufEnglisch\(/));
}
{
    const scan = ohneKommentare(lies('src/app/api/demo/scan/route.ts'));
    pruefe('scan: Aufräumen nur begrenzt (bereinigeSicherheitsdatenKurz), nie die lange Variante', scan.includes('bereinigeSicherheitsdatenKurz(') && !/bereinigeSicherheitsdaten\(/.test(scan));
    const bindQ = ohneKommentare(lies('src/lib/demo/scanbindung.ts'));
    pruefe('scanbindung: Aufräumen ohne sequenzielles lese/loesche je Schlüssel', /Promise\.allSettled\(/.test(bindQ) && !/for \(const k of schluessel/.test(bindQ));
    const tsQ = ohneKommentare(lies('src/lib/demo/turnstile.ts'));
    pruefe('turnstile: keine Typ-Umgehung für Blobs (kein «as typeof»)', !/as typeof\s/.test(tsQ) && !/as unknown as/.test(tsQ));
    pruefe('turnstile: dauerhafte Beanspruchung erst nach siteverify-Bewertung', pos(tsQ, /bewerteSiteverify\(daten/) < pos(tsQ, /\.beanspruche\(hash/) && pos(tsQ, /lokalBeanspruchen\(hash, jetzt\)/) < pos(tsQ, /SITEVERIFY_URL, \{/));
}
{
    const profil = ohneKommentare(lies('src/app/api/demo/profil/route.ts'));
    pruefe('profil: Team-Ergänzung höchstens 600 ms', /TEAM_ZEIT_MAX_MS = 600/.test(profil) && /ergaenzeTeam\(scan\.extrakt, TEAM_ZEIT_MAX_MS\)/.test(profil));
    pruefe('profil: KI-Frist höchstens 7500 ms', /KI_ZEIT_MAX_MS = 7_500/.test(profil) && /baueProfil\(scan\.extrakt, KI_ZEIT_MAX_MS\)/.test(profil) && !/21_000|24_500|8_000/.test(profil));
    pruefe('profil: Team-Fehler brechen das Profil nicht ab, keine Fehlerdetails im Log', /catch \{/.test(profil) && !/console\.warn\([^)]*ergebnis\.fehler/.test(profil));
}
{
    // keine Route der Demo verwendet Zefix/Handelsregister
    const alle = [];
    const lauf = (d) => {
        for (const n of readdirSync(d)) {
            const p = path.join(d, n);
            if (statSync(p).isDirectory()) lauf(p);
            else if (/\.tsx?$/.test(n)) alle.push(p);
        }
    };
    lauf(path.join(ROOT, 'src/app/api/demo'));
    const schlecht = alle.filter((p) => importe(readFileSync(p, 'utf8')).some((i) => /zefix|handelsregister/i.test(i)));
    pruefe('Keine Demo-Route importiert Zefix/Handelsregister', schlecht.length === 0, schlecht.join(', '));
    pruefe('Generische Hilfsdateien bleiben erhalten', existsSync(path.join(ROOT, 'src/lib/demo/handelsregister.ts')) && existsSync(path.join(ROOT, 'src/lib/demo/zefix.ts')));
}

console.log(`onecall-backend-test: ${ok} bestanden, ${fehlerAnzahl} fehlgeschlagen`);
process.exit(fehlerAnzahl ? 1 : 0);
