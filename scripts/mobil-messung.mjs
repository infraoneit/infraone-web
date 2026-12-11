// Handy-Ansicht ausmessen (390 x 844): Länge jeder Seite in Bildschirmen, Fusszeile, längster Abschnitt, Überbreite.
// [11.12.2026] S2027 Handy-Ansicht. Massstab des Inhabers: «unübersichtlich, man scrollt ewig» soll messbar verschwinden.
//
// Aufruf (im Repo, gegen einen laufenden Server):
//   node scripts/mobil-messung.mjs <basis-url> <ausgabeordner> [--pfade=/,/it-support] [--max-seite=14] [--max-abschnitt=2.2] [--max-fuss=1.3] [--bilder] [--streng]
// Ohne --pfade werden alle Adressen aus <basis-url>/sitemap.xml gemessen.
// --bilder speichert je Seite ein ganzes Bildschirmfoto. --streng beendet mit Fehlercode, wenn ein Grenzwert verletzt ist.
// Zähldienste werden blockiert: Die Messung erzeugt keine Besuche in der Statistik.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [BASIS, AUS, ...rest] = process.argv.slice(2);
if (!BASIS || !AUS) {
    console.error('Aufruf: node scripts/mobil-messung.mjs <basis-url> <ausgabeordner> [Optionen]');
    process.exit(2);
}
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const MAX_SEITE = parseFloat(opt['max-seite'] ?? '14');
const MAX_ABSCHNITT = parseFloat(opt['max-abschnitt'] ?? '2.2');
const MAX_FUSS = parseFloat(opt['max-fuss'] ?? '1.3');
const BREITE = 390;
const HOEHE = 844;
const SPERRE = /googletagmanager|google-analytics|analytics\.google|cloudflareinsights|doubleclick|facebook\.net|hotjar|clarity\.ms/i;
mkdirSync(AUS, { recursive: true });

async function pfadeLaden() {
    if (typeof opt.pfade === 'string') return opt.pfade.split(',').map((p) => p.trim()).filter(Boolean);
    const xml = await (await fetch(`${BASIS}/sitemap.xml`)).text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, '') || '/');
}

const pfade = [...new Set(await pfadeLaden())];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await browser.newContext({
    viewport: { width: BREITE, height: HOEHE },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'de-CH',
    reducedMotion: 'reduce',
});
await ctx.route('**/*', (route) => (SPERRE.test(route.request().url()) ? route.abort() : route.continue()));

const ergebnisse = [];
for (const pfad of pfade) {
    const page = await ctx.newPage();
    try {
        const antwort = await page.goto(BASIS + pfad, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
        await page.evaluate(async () => {
            for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
                window.scrollTo(0, y);
                await new Promise((r) => setTimeout(r, 60));
            }
            window.scrollTo(0, 0);
            await new Promise((r) => setTimeout(r, 300));
        });
        const mass = await page.evaluate(() => {
            const vh = window.innerHeight;
            const H = (e) => Math.round(e.getBoundingClientRect().height);
            const fuss = document.querySelector('footer');
            const abschnitte = [...document.querySelectorAll('main section, body > section')]
                .filter((s) => !s.parentElement.closest('section') && H(s) > 40)
                .map((s) => {
                    const u = s.querySelector('h1,h2,h3');
                    return { b: +(H(s) / vh).toFixed(1), titel: u ? u.textContent.trim().replace(/\s+/g, ' ').slice(0, 50) : s.id || '(ohne Titel)' };
                });
            const fest = [...document.querySelectorAll('body *')]
                .filter((e) => {
                    const p = getComputedStyle(e).position;
                    const r = e.getBoundingClientRect();
                    return (p === 'fixed' || p === 'sticky') && r.width > 200 && r.height > 20 && r.height < vh * 0.9 && r.top < 10 && r.bottom > 0;
                })
                .map((e) => H(e));
            return {
                hoehe: document.documentElement.scrollHeight,
                bildschirme: +(document.documentElement.scrollHeight / vh).toFixed(1),
                fuss: fuss ? +(H(fuss) / vh).toFixed(1) : 0,
                kopfFest: fest.length ? Math.max(...fest) : 0,
                ueberbreite: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                abschnitte,
            };
        });
        const laengster = mass.abschnitte.reduce((a, b) => (b.b > a.b ? b : a), { b: 0, titel: '' });
        if (opt.bilder) {
            const name = (pfad === '/' ? 'start' : pfad.replace(/^\//, '').replace(/\//g, '__')) + '.png';
            await page.screenshot({ path: path.join(AUS, name), fullPage: true });
        }
        ergebnisse.push({ pfad, status: antwort ? antwort.status() : 0, ...mass, laengster });
    } catch (e) {
        ergebnisse.push({ pfad, status: 0, fehler: String(e.message).slice(0, 160) });
    }
    await page.close();
}
await browser.close();

writeFileSync(path.join(AUS, 'mobil-messung.json'), JSON.stringify(ergebnisse, null, 2));
let verletzt = 0;
const zeilen = [];
for (const e of [...ergebnisse].sort((a, b) => (b.bildschirme ?? 0) - (a.bildschirme ?? 0))) {
    if (e.fehler) {
        zeilen.push(`FEHLER  ${e.pfad}  ${e.fehler}`);
        verletzt++;
        continue;
    }
    const maengel = [];
    if (e.status !== 200) maengel.push(`Status ${e.status}`);
    if (e.bildschirme > MAX_SEITE) maengel.push(`Seite > ${MAX_SEITE}`);
    if (e.laengster.b > MAX_ABSCHNITT) maengel.push(`Abschnitt > ${MAX_ABSCHNITT}`);
    if (e.fuss > MAX_FUSS) maengel.push(`Fuss > ${MAX_FUSS}`);
    if (e.ueberbreite > 0) maengel.push(`Überbreite ${e.ueberbreite}px`);
    if (maengel.length) verletzt++;
    zeilen.push(
        `${maengel.length ? 'PRÜFEN' : 'OK    '}  ${String(e.bildschirme).padStart(5)} Bildsch.  Fuss ${String(e.fuss).padStart(4)}  Kopf ${String(e.kopfFest).padStart(3)}px  längster ${String(e.laengster.b).padStart(4)} «${e.laengster.titel}»  ${e.pfad}${maengel.length ? '  <- ' + maengel.join(', ') : ''}`
    );
}
const summe = ergebnisse.filter((e) => !e.fehler).reduce((s, e) => s + e.bildschirme, 0);
zeilen.push(`\n${ergebnisse.length} Seiten, zusammen ${summe.toFixed(1)} Bildschirme, ${verletzt} mit Befund (Grenzen: Seite ${MAX_SEITE}, Abschnitt ${MAX_ABSCHNITT}, Fuss ${MAX_FUSS}).`);
writeFileSync(path.join(AUS, 'mobil-messung.txt'), zeilen.join('\n') + '\n');
console.log(zeilen.join('\n'));
process.exit(opt.streng && verletzt ? 1 : 0);
