// Desktop-Ansicht vorher/nachher vergleichen: Der Umbau der Handy-Ansicht darf ab 768 px Breite nichts verändern.
// [11.12.2026] S2027 Handy-Ansicht. Ganze Bildschirmfotos je Seite, Bewegungen eingefroren, Bildpunkt für Bildpunkt verglichen.
//
// Aufruf (gegen einen laufenden Server):
//   node scripts/desktop-vergleich.mjs erfassen    <basis-url> <ordner> [--pfade=/,/it-support] [--breiten=1366,768]
//   node scripts/desktop-vergleich.mjs vergleichen <ordner-vorher> <ordner-nachher> [--toleranz=0.1]
// «vergleichen» braucht keinen Server. Toleranz = Anteil abweichender Bildpunkte in Prozent, bis zu dem eine Seite als gleich gilt.
// Abweichungen werden als Differenzbild im Ordner <ordner-nachher>/_abweichung abgelegt.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [MODUS, A, B, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const SPERRE = /googletagmanager|google-analytics|analytics\.google|cloudflareinsights|doubleclick|facebook\.net|hotjar|clarity\.ms/i;
const dateiname = (pfad, breite) => `${pfad === '/' ? 'start' : pfad.replace(/^\//, '').replace(/\//g, '__')}@${breite}.png`;

if (MODUS === 'erfassen') {
    const BASIS = A;
    const AUS = B;
    mkdirSync(AUS, { recursive: true });
    const breiten = String(opt.breiten ?? '1366,768').split(',').map((b) => parseInt(b, 10));
    let pfade;
    if (typeof opt.pfade === 'string') pfade = opt.pfade.split(',').map((p) => p.trim()).filter(Boolean);
    else {
        const xml = await (await fetch(`${BASIS}/sitemap.xml`)).text();
        pfade = [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, '') || '/'))];
    }
    const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
    for (const breite of breiten) {
        const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, deviceScaleFactor: 1, locale: 'de-CH', reducedMotion: 'reduce' });
        await ctx.route('**/*', (route) => (SPERRE.test(route.request().url()) ? route.abort() : route.continue()));
        // Langsame Taktgeber anhalten (Wechsel der Kundenstimmen im Hero alle paar Sekunden): Sonst hängt das Bild davon
        // ab, wie lange die Aufnahme dauert. Schnelle Taktgeber und alle Zeitgeber der Seite laufen unverändert.
        await ctx.addInitScript(() => {
            const echt = window.setInterval;
            window.setInterval = (fn, ms, ...rest) => (typeof ms === 'number' && ms >= 2000 ? 0 : echt(fn, ms, ...rest));
        });
        for (const pfad of pfade) {
            const page = await ctx.newPage();
            try {
                await page.goto(BASIS + pfad, { waitUntil: 'domcontentloaded', timeout: 60000 });
                await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
                // Bewegungen einfrieren; das Entwickler-Abzeichen von `next dev` ausblenden (sonst weicht jedes Bild vom Produktions-Stand ab)
                await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}nextjs-portal{display:none!important}' });
                // Einblendungen beim Rollen sicher auslösen: in halben Bildschirmhöhen rollen und kurz warten.
                // [11.12.2026] Vorher 700 px in 70 ms: Unter Last blieb die Zeitleiste auf /unternehmen teils unsichtbar.
                const rollen = () =>
                    page.evaluate(async () => {
                        const schritt = Math.max(200, Math.round(window.innerHeight / 2));
                        for (let y = 0; y < document.documentElement.scrollHeight; y += schritt) {
                            window.scrollTo(0, y);
                            await new Promise((r) => setTimeout(r, 110));
                        }
                        window.scrollTo(0, 0);
                        // SVG-Animationen (Puls und Linien der Regionskarte) laufen an CSS vorbei: auf Zeit 0 anhalten
                        document.querySelectorAll('svg').forEach((svg) => {
                            try {
                                svg.pauseAnimations();
                                svg.setCurrentTime(0);
                            } catch {}
                        });
                        await new Promise((r) => setTimeout(r, 400));
                    });
                await rollen();
                // Erst speichern, wenn zwei Aufnahmen hintereinander gleich sind (höchstens vier Versuche)
                let bild = await page.screenshot({ fullPage: true });
                for (let versuch = 0; versuch < 3; versuch++) {
                    await rollen();
                    const noch = await page.screenshot({ fullPage: true });
                    const gleich = noch.equals(bild);
                    bild = noch;
                    if (gleich) break;
                    if (versuch === 2) console.log(`UNRUHIG ${pfad}@${breite}: Bild steht nach vier Aufnahmen nicht still`);
                }
                writeFileSync(path.join(AUS, dateiname(pfad, breite)), bild);
            } catch (e) {
                console.log(`FEHLER ${pfad}@${breite}: ${String(e.message).slice(0, 120)}`);
            }
            await page.close();
        }
        await ctx.close();
    }
    await browser.close();
    console.log(`${pfade.length} Seiten in ${breiten.join(' und ')} px erfasst in ${AUS}`);
    process.exit(0);
}

if (MODUS !== 'vergleichen' || !A || !B) {
    console.error('Aufruf: node scripts/desktop-vergleich.mjs erfassen <basis-url> <ordner> | vergleichen <ordner-vorher> <ordner-nachher>');
    process.exit(2);
}
// Grundrauschen gemessen am 11.12.2026: /kontakt bei 768 px schwankt um 0.05 % (Kartenkacheln), alle übrigen Seiten unter 0.01 %
const TOLERANZ = parseFloat(opt.toleranz ?? '0.1');
const ABW = path.join(B, '_abweichung');
mkdirSync(ABW, { recursive: true });
let anders = 0;
let verglichen = 0;
let nichtErfasst = 0;
const dateien = readdirSync(A).filter((d) => d.endsWith('.png'));
for (const d of dateien) {
    if (!existsSync(path.join(B, d))) {
        // Nicht erfasste Seiten sind kein Befund: «erfassen» darf mit --pfade nur einen Teil aufnehmen.
        nichtErfasst++;
        continue;
    }
    verglichen++;
    const ma = await sharp(path.join(A, d)).metadata();
    const mb = await sharp(path.join(B, d)).metadata();
    if (ma.width !== mb.width || ma.height !== mb.height) {
        console.log(`ANDERS  ${d}  Grösse ${ma.width}x${ma.height} -> ${mb.width}x${mb.height}`);
        anders++;
        continue;
    }
    const ra = await sharp(path.join(A, d)).removeAlpha().raw().toBuffer();
    const rb = await sharp(path.join(B, d)).removeAlpha().raw().toBuffer();
    let abweichend = 0;
    let ersteZeile = -1;
    let letzteZeile = -1;
    const maske = Buffer.alloc(ma.width * ma.height);
    for (let i = 0, p = 0; i < ra.length; i += 3, p++) {
        if (Math.abs(ra[i] - rb[i]) > 12 || Math.abs(ra[i + 1] - rb[i + 1]) > 12 || Math.abs(ra[i + 2] - rb[i + 2]) > 12) {
            abweichend++;
            maske[p] = 255;
            const zeile = Math.floor(p / ma.width);
            if (ersteZeile < 0) ersteZeile = zeile;
            letzteZeile = zeile;
        }
    }
    const anteil = (abweichend / (ma.width * ma.height)) * 100;
    if (anteil > TOLERANZ) {
        anders++;
        await sharp(maske, { raw: { width: ma.width, height: ma.height, channels: 1 } }).png().toFile(path.join(ABW, d));
        console.log(`ANDERS  ${d}  ${anteil.toFixed(2)} % der Bildpunkte, Zeilen ${ersteZeile} bis ${letzteZeile}`);
    } else {
        console.log(`GLEICH  ${d}${anteil > 0 ? `  (${anteil.toFixed(3)} %)` : ''}`);
    }
}
console.log(`\n${verglichen} Bilder verglichen, ${anders} abweichend (Toleranz ${TOLERANZ} %)${nichtErfasst ? `, ${nichtErfasst} aus dem Vorher-Ordner nicht neu erfasst` : ''}.`);
process.exit(anders ? 1 : 0);
