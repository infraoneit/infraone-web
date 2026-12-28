#!/usr/bin/env node
/**
 * Klickstrecke OneCall-Demo im echten Browser (28.12.2026), nur mit Attrappen: Scan, Aufgabenwahl, Testanruf oder
 * Gespräch im Browser, Abschluss. Kein echter Scan, kein Anruf, kein Formularversand.
 *
 * Voraussetzung: eigener Produktionsserver (Build mit beiden Schaltern).
 *   BASE_URL=<Testserver> BILDER=<Ordner> node scripts/onecall-strecke.mjs [Breite …]
 * SCHALTER=0 prüft einen Build ohne die beiden Schalter: kein Weg ins Konto, kein Browser-Gespräch.
 * STIMME=<Port> prüft auch den Browserweg gegen eine lokale Attrappe des Sprachdienstes; ohne sie nur der Testanruf.
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error('BASE_URL des eigenen Testservers angeben.');
const BILDER = process.env.BILDER || path.join(tmpdir(), 'onecall-strecke');
mkdirSync(BILDER, { recursive: true });
const CHROME = process.env.PLAYWRIGHT_CHROMIUM || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIT_STIMME = /^\d+$/.test(process.env.STIMME ?? '');
const OHNE_SCHALTER = process.env.SCHALTER === '0';
const breiten = process.argv.slice(2).map(Number).filter(Boolean);
const GROESSEN = [[1440, 900], [1024, 768], [390, 760], [360, 640]].filter(([b]) => !breiten.length || breiten.includes(b));

let ok = 0;
let rot = 0;
const pruefe = (name, gut, detail = '') => {
    if (gut) ok++;
    else rot++;
    console.log(`${gut ? 'ok  ' : 'ROT '} ${name}${detail && !gut ? `  →  ${detail}` : ''}`);
};

const PROFIL = {
    firma: 'Elektro Beispiel AG', website: 'https://elektro-beispiel.ch', assistent_name: 'Mia', branche: 'elektro', telefon: '+41520000000', email: 'info@elektro-beispiel.ch',
    adresse: 'Musterweg 1, 8400 Winterthur', oeffnungszeiten_text: 'Mo bis Fr 7.30 bis 17 Uhr', firma_text: 'Elektroinstallationen für Wohn- und Gewerbebauten.',
    faehigkeiten: ['Beantwortet Fragen aus Ihrer Website', 'Nimmt Anliegen auf'], logo_url: null, farben: { primaer: '#1E3A5F', sekundaer: '#E8A13D' }, stimme: 'weiblich', personen: ['P. Beispiel'],
    wissen: Array.from({ length: 12 }, (_, i) => ({ frage: `Beispielfrage ${i + 1}?`, antwort: 'Beispielantwort der Attrappe.', thema: 'website' })),
};
const TURNSTILE = `window.turnstile={n:0,o:{},render(e,o){const i='w'+(++this.n);this.o[i]=o;setTimeout(()=>o.callback&&o.callback('attrappe:'+o.action+':'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)),60);return i},reset(i){const o=this.o[i];if(o)setTimeout(()=>o.callback('attrappe:'+o.action+':'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)),60)},remove(i){delete this.o[i]},execute(){},getResponse(){return ''},isExpired(){return false}};`;

async function attrappen(seite, stand) {
    await seite.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'application/javascript', body: TURNSTILE }));
    await seite.route(/^https?:\/\/(?!localhost|127\.0\.0\.1|challenges\.cloudflare)/, (r) => r.abort());
    await seite.route('**/api/demo/**', async (r) => {
        const u = new URL(r.request().url()).pathname;
        const json = (d, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(d) });
        if (u.endsWith('/scan')) {
            await new Promise((f) => setTimeout(f, stand.scanMs));
            return json({ scan_id: 's-attrappe00000001', schritte: [], profil: PROFIL, profil_quelle: 'regeln', assistent_weiblich: true, logos: [], farb_signale: null, funde: { seiten: 12, firma: PROFIL.firma, telefon: PROFIL.telefon, oeffnungszeiten: PROFIL.oeffnungszeiten_text, farbe: null }, dauer_ms: 900 });
        }
        if (u.endsWith('/profil')) return json({ profil: PROFIL });
        if (u.endsWith('/anruf')) {
            stand.anruf = r.request().postDataJSON();
            return json({ id: 'a-attrappe' }, 201);
        }
        if (u.includes('/auftraege/')) return json({ id: 'a-attrappe', zeit: null, dauer_s: null, zusammenfassung: null, grund: null, ...stand.auftrag });
        if (u.endsWith('/stimme')) {
            stand.stimme = r.request().postDataJSON();
            return stand.schein ? json({ schein: stand.schein() }, 201) : json({ fehler: 'Bitte versuchen Sie es später nochmals.' }, 503);
        }
        return json({}, 404);
    });
    await seite.route('**/__forms.html', (r) => {
        stand.formular = r.request().postData();
        return r.fulfill({ status: stand.formularStatus ?? 200, body: 'ok' });
    });
}

/** Schein der Attrappe: gleiche Form wie auf dem Server, Schlüssel nur für den lokalen Test */
const { createHmac, randomBytes } = await import('node:crypto');
function testSchein() {
    const daten = Buffer.from(JSON.stringify({ v: 1, id: `b-20261228-${randomBytes(8).toString('hex')}`, quelle: 'website', bis: Math.floor(Date.now() / 1000) + 120, sprache: 'dialekt_auto', max_s: 180, profil: PROFIL })).toString('base64url');
    return { daten, sig: createHmac('sha256', process.env.STIMME_TOKEN ?? 'lokaler-testwert-attrappe-0001').update(daten).digest('hex') };
}

const browser = await chromium.launch({
    executablePath: CHROME,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(MIT_STIMME ? [`--host-resolver-rules=MAP onecall.infraone.ch:443 localhost:${process.env.STIMME}`] : []), '--ignore-certificate-errors', '--autoplay-policy=no-user-gesture-required'],
});

async function strecke([breite, hoehe], dunkel, weg) {
    const marke = `${breite}-${dunkel ? 'dunkel' : 'hell'}-${weg}`;
    const handy = breite < 1024;
    const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, colorScheme: dunkel ? 'dark' : 'light', hasTouch: handy, isMobile: handy, deviceScaleFactor: 1, locale: 'de-CH', ignoreHTTPSErrors: true });
    const s = await ctx.newPage();
    const stand = { scanMs: 1200, auftrag: { status: 'wartend' }, schein: testSchein };
    const konsole = [];
    s.on('console', (m) => m.type() === 'error' && konsole.push(m.text()));
    s.on('pageerror', (e) => konsole.push(String(e)));
    await attrappen(s, stand);
    await s.addInitScript((t) => localStorage.setItem('theme', t), dunkel ? 'dark' : 'light');
    await s.addInitScript(() => {
        window.__cls = [];
        new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && window.__cls.push([+e.value.toFixed(4), Math.round(e.startTime), (e.sources ?? []).map((q) => (q.node?.nodeType === 1 ? q.node : q.node?.parentElement)?.outerHTML?.slice(0, 90) ?? '?').slice(0, 3).join(' | ')]))).observe({ type: 'layout-shift', buffered: true });
    });
    const bild = (n) => s.screenshot({ path: path.join(BILDER, `${marke}-${n}.png`) });
    const ueberlauf = () => s.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const cls = (ab) => s.evaluate((t) => window.__cls.filter((x) => x[1] >= t), ab);
    const uhr = () => s.evaluate(() => performance.now());

    await s.goto(`${BASE}/ki-telefonassistent`, { waitUntil: 'load' });
    await s.fill('#ki-demo-url', 'elektro-beispiel.ch');
    await s.waitForTimeout(500);
    await bild('1-start');
    await s.keyboard.press('Enter');
    await s.waitForSelector('#ki-demo-anruf-knopf', { timeout: 8000 });
    await s.waitForTimeout(500);
    await bild('2-scan');
    const abScan = await uhr();
    await s.waitForSelector('[data-ki-demo-scanstand]', { state: 'detached', timeout: 10000 });
    await s.waitForTimeout(900);
    const sprung = await cls(abScan);
    pruefe(`${marke}: Scan → bereit ohne Layoutsprung`, sprung.reduce((a, x) => a + x[0], 0) < 0.01, JSON.stringify(sprung));
    await bild('3-bereit');

    // Aufgaben
    if (handy) {
        await s.click('[data-ki-demo-aufgaben-zeile]');
        await s.waitForTimeout(300);
        await bild('4-aufgaben');
    }
    const kaesten = s.locator('[data-ki-demo-aufgaben] input[type=checkbox]');
    pruefe(`${marke}: sieben Aufgaben, drei vorgewählt (Störung bei Elektro)`, (await kaesten.count()) === 7 && (await s.locator('[data-ki-demo-aufgaben] input[type=checkbox]:checked').count()) === 3 && (await s.locator('[data-ki-demo-aufgaben] input[aria-label="Störung melden"]').isChecked()));
    await s.locator('[data-ki-demo-aufgaben] label:has(input[aria-label="Notfall erkennen"])').click();
    pruefe(`${marke}: Aufgabe antippen wählt sie`, await s.locator('[data-ki-demo-aufgaben] input[aria-label="Notfall erkennen"]').isChecked());
    if (handy) {
        await s.click('[data-ki-demo-aufgaben-zeile]');
        await s.waitForTimeout(250);
    }

    const knopfLage = () => s.locator('#ki-demo-anruf-knopf').evaluate((e) => e.getBoundingClientRect().top + scrollY);
    if (OHNE_SCHALTER) pruefe(`${marke}: ohne Schalter nur der Testanruf`, (await s.locator('[data-ki-demo-weg]').count()) === 0);
    const vorWeg = await knopfLage();
    if (weg === 'browser') await s.locator('[data-ki-demo-weg] label', { hasText: 'Im Browser' }).click();
    else await s.fill('#ki-demo-nummer', '79 000 00 00');
    await s.waitForTimeout(250);
    const nachWeg = await knopfLage();
    pruefe(`${marke}: Knopf bleibt beim Wechsel des Wegs stehen`, Math.abs(vorWeg - nachWeg) <= 1, `${vorWeg} → ${nachWeg}`);
    await s.click('#ki-demo-anruf-knopf');
    pruefe(`${marke}: ohne Einwilligung kein Start`, (await s.locator('[role=alert]:visible', { hasText: 'bestätigen' }).count()) === 1 && !stand.anruf && !stand.stimme);
    await s.locator('#ki-demo-einwilligung').scrollIntoViewIfNeeded();
    await s.check('#ki-demo-einwilligung');
    await bild('5-formular');
    pruefe(`${marke}: kein Querscrollen im Formular`, (await ueberlauf()) <= 0, String(await ueberlauf()));
    await s.click('#ki-demo-anruf-knopf');

    if (weg === 'browser') {
        await s.waitForSelector('#ki-demo-auflegen', { timeout: 8000 });
        await s.waitForTimeout(250);
        await bild('6-verbindet');
        pruefe(`${marke}: Aufgaben gehen als Schlüssel mit`, JSON.stringify(stand.stimme?.aufgaben) === JSON.stringify(['auskunft', 'rueckruf', 'stoerung', 'notfall']) && !('nummer' in stand.stimme), JSON.stringify(stand.stimme));
        await s.waitForFunction(() => /bis wann soll/.test(document.querySelector('[data-ki-demo-gespraech]')?.textContent ?? ''), null, { timeout: 12000 });
        await s.waitForTimeout(700);
        await bild('7-gespraech');
        const stumm = s.getByRole('button', { name: /stumm|Mikrofon/i }).first();
        await stumm.click();
        pruefe(`${marke}: Stumm meldet seinen Zustand`, (await stumm.getAttribute('aria-pressed')) === 'true');
        await stumm.click();
        await s.click('#ki-demo-auflegen');
        await s.waitForSelector('[data-ki-demo-notiz-folgt]', { timeout: 3000 });
        await s.waitForTimeout(700);
        await bild('8a-notiz');
        const wege = () => s.locator('[data-abschluss-block=beratung]').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
        const vorNotiz = await wege();
        await s.waitForSelector('[data-ki-demo-zusammenfassung]', { timeout: 8000 });
        pruefe(`${marke}: Zusammenfassung ersetzt «Notiz wird geschrieben» ohne Sprung`, Math.abs((await wege()) - vorNotiz) <= 1, `${vorNotiz} → ${await wege()}`);
    } else {
        await s.waitForTimeout(600);
        pruefe(`${marke}: Aufgaben gehen als Schlüssel mit`, JSON.stringify(stand.anruf?.aufgaben) === JSON.stringify(['auskunft', 'rueckruf', 'stoerung', 'notfall']) && stand.anruf.nummer === '+41790000000', JSON.stringify(stand.anruf));
        await bild('6-wartend');
        stand.auftrag = { status: 'verbunden' };
        await s.waitForTimeout(3500);
        await bild('7-gespraech');
        stand.auftrag = { status: 'beendet', dauer_s: 72, zusammenfassung: 'Anliegen: Im Büro fällt seit heute Morgen immer wieder eine Sicherung aus. Betroffen ist nur ein Raum. Der Assistent hat die Störung als dringend aufgenommen und einen Rückruf vor zwölf Uhr notiert.\nNächster Schritt: Rückruf durch das Team.' };
    }
    await s.waitForSelector('[data-ki-demo-abschluss]', { timeout: 15000 });
    await s.waitForTimeout(1600);
    await bild('8-abschluss');
    const bloecke = await s.locator('[data-abschluss-block]').evaluateAll((l) => l.map((e) => [e.dataset.abschlussBlock, Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().height)]));
    pruefe(`${marke}: drei Blöcke untereinander`, bloecke.length === 3 && bloecke[0][1] < bloecke[1][1] && bloecke[1][1] < bloecke[2][1], JSON.stringify(bloecke));
    pruefe(`${marke}: Zusammenfassung sichtbar`, /Anliegen/.test(await s.locator('[data-ki-demo-zusammenfassung]').innerText()));
    if (OHNE_SCHALTER) pruefe(`${marke}: ohne Schalter kein Weg ins Konto`, (await s.locator('a[href*="onecall.infraone.ch/konto"]').count()) === 0 && (await s.locator('[data-ki-demo-abschluss] [data-ki-demo-anfrage]').getAttribute('href'))?.startsWith('#'));
    else pruefe(`${marke}: Konto-Link mit Website, ohne Nummer`, (await s.locator('[data-ki-demo-abschluss] [data-ki-demo-registrieren]').getAttribute('href')) === 'https://onecall.infraone.ch/konto/registrieren?website=elektro-beispiel.ch');
    pruefe(`${marke}: Kartenkopf im Bild`, await s.locator('#ki-demo-anruf-titel').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 60 && r.top < innerHeight * 0.6; }), JSON.stringify(await s.locator('#ki-demo-anruf-titel').boundingBox()));
    pruefe(`${marke}: kein Querscrollen im Abschluss`, (await ueberlauf()) <= 0);
    if (handy) await s.screenshot({ path: path.join(BILDER, `${marke}-8b-abschluss-ganz.png`), fullPage: true, clip: { x: 0, y: 0, width: breite, height: 1500 } }).catch(() => {});

    // Rückruf: zuerst Fehlerfall, dann Erfolg (beides Attrappe)
    stand.formularStatus = 500;
    const block = s.locator('[data-abschluss-block=spaeter]');
    await block.locator('input[name=name]').fill('Testperson');
    if (weg === 'browser') await block.locator('input[name=phone]').fill('052 000 00 00');
    await block.getByRole('button', { name: 'Rückruf anfordern' }).click();
    await s.waitForSelector('[data-rueckruf-fehler]');
    pruefe(`${marke}: Rückruf-Fehler behält die Eingaben`, (await block.locator('input[name=name]').inputValue()) === 'Testperson');
    stand.formularStatus = 200;
    await block.getByRole('button', { name: 'Rückruf anfordern' }).click();
    await s.waitForSelector('[data-rueckruf-erfolg]');
    const f = new URLSearchParams(stand.formular);
    pruefe(`${marke}: Rückruf mit Name, Telefon und Website`, f.get('form-name') === 'contact' && f.get('name') === 'Testperson' && /0/.test(f.get('phone')) && /elektro-beispiel\.ch/.test(f.get('message')), stand.formular);
    await s.locator('#ki-demo-nochmals-testen').scrollIntoViewIfNeeded();
    await bild('9-rueckruf');
    await s.click('#ki-demo-nochmals-testen');
    await s.waitForSelector('#ki-demo-anruf-knopf');
    pruefe(`${marke}: «Nochmals testen» zeigt das Formular mit der Auswahl von vorher`, await s.locator('[data-ki-demo-aufgaben] input[aria-label="Notfall erkennen"]').isChecked());
    const echte = konsole.filter((t) => !/ERR_FAILED|cloudflareinsights|beacon|status of (?:500|404)/.test(t));
    pruefe(`${marke}: keine Fehler in der Konsole`, echte.length === 0, echte.slice(0, 3).join(' || '));
    await ctx.close();
}

try {
    for (const g of GROESSEN) for (const dunkel of [false, true]) for (const weg of MIT_STIMME ? ['telefon', 'browser'] : ['telefon']) {
        if (process.env.NUR && !`${g[0]}-${dunkel ? 'dunkel' : 'hell'}-${weg}`.includes(process.env.NUR)) continue;
        await strecke(g, dunkel, weg).catch(async (e) => { for (const c of browser.contexts()) { for (const p of c.pages()) await p.screenshot({ path: path.join(BILDER, 'fehler.png') }).catch(() => {}); await c.close(); } pruefe(`${g[0]}-${dunkel ? 'dunkel' : 'hell'}-${weg}: Strecke bis zum Ende`, false, String(e).slice(0, 500)); });
    }
} finally {
    await browser.close();
}
console.log(`\nonecall-strecke: ${ok} ok, ${rot} rot`);
process.exit(rot ? 1 : 0);
