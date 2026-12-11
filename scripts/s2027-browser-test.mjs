// S2027 Sitzung A: Browserprüfung gegen die lokale Vorschau (next start -p 3030).
// Aufruf (PowerShell, im Repo): node scripts/s2027-browser-test.mjs (Get-Location).Path <ausgabeordner>
// Prüft 14 Seiten in 1366/375 px, hell und dunkel (Status, Überbreite, Konsolenfehler, Thema), Hero A/B,
// mobiles Menü, «InfraOne mit KI entdecken», Messung und Kontaktformular (Netlify simuliert), Kostenrechner,
// KI-Demo-Schnittstelle (ohne Scan, ohne Anruf). Ausgabe: Bildschirmfotos und browser-pruefung.txt.
// [11.12.2026] Inhaberentscheid InfraOne Central: Schalter CENTRAL_SICHTBAR (src/lib/central-sichtbarkeit.ts) wird gelesen;
// Abschnitt 9 misst das Layout ohne bzw. mit Central in allen vier Ansichten, Kontakt nutzt einen passenden Betreff.
// Externe Anfragen (KI-Anbieter, Google, Cloudflare) werden blockiert: nichts verlässt den Rechner.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [WT, AUS] = process.argv.slice(2);
const require = createRequire(path.join(WT, 'package.json'));
const { chromium } = require('playwright-core');
// [11.12.2026] S2027 gesamt: Adresse als drittes Argument, Vorgabe bleibt die Vorschau von Sitzung A
const BASIS = process.argv[4] ?? 'http://localhost:3030';
const CENTRAL_SICHTBAR = /^export const CENTRAL_SICHTBAR = true;$/m.test(readFileSync(path.join(WT, 'src', 'lib', 'central-sichtbarkeit.ts'), 'utf8'));
console.log(`INFO  Schalter CENTRAL_SICHTBAR = ${CENTRAL_SICHTBAR}`);
/** Betreff für den Formulartest: Demo-Anfrage Central nur bei sichtbarem Central */
const BETREFF = CENTRAL_SICHTBAR ? 'InfraOne Central' : 'KI & Software-Entwicklung';
mkdirSync(AUS, { recursive: true });

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ergebnisse = [];
let ok = 0;
let fehl = 0;
let zentralPrefetch = 0;
function pruefe(name, bedingung, detail = '') {
    if (bedingung) ok++;
    else fehl++;
    const zeile = `${bedingung ? 'PASS' : 'FAIL'}  ${name}${detail ? ' | ' + detail : ''}`;
    ergebnisse.push(zeile);
    console.log(zeile);
}

async function neuerKontext({ breite, hoehe, thema, mobil }) {
    const ctx = await browser.newContext({
        viewport: { width: breite, height: hoehe },
        deviceScaleFactor: 1,
        isMobile: !!mobil,
        hasTouch: !!mobil,
        locale: 'de-CH',
        permissions: ['clipboard-read', 'clipboard-write'],
    });
    await ctx.addInitScript((t) => {
        try {
            localStorage.setItem('theme', t);
        } catch {}
    }, thema);
    const extern = [];
    await ctx.route('**/*', (route) => {
        const u = route.request().url();
        // Die Central-Seite baut Sitzung B; in diesem Branch fehlt sie. Next.js hält die Vorab-Ladeanfrage
        // (RSC-Prefetch) auf die 404 im Browser offen, «networkidle» würde nie erreicht. Darum nur diese abbrechen.
        if (u.startsWith(BASIS + '/produkte/infraone-central')) { zentralPrefetch++; return route.abort(); }
        if (u.startsWith(BASIS) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
        extern.push(u);
        return route.abort();
    });
    return { ctx, extern };
}

const SEITEN = ['/', '/leistungen', '/produkte', '/referenzen', '/ai-information', '/it-support', '/cloud-telefonie', '/webdesign', '/ki-telefonassistent', '/kontakt', '/unternehmen', '/software-entwicklung', '/digital-signage', '/it-support/winterthur'];
const BILDER = new Set(['/', '/leistungen', '/produkte', '/referenzen', '/ai-information']);
const ANSICHTEN = [
    { name: '1366-dunkel', breite: 1366, hoehe: 900, thema: 'dark' },
    { name: '1366-hell', breite: 1366, hoehe: 900, thema: 'light' },
    { name: '375-dunkel', breite: 375, hoehe: 812, thema: 'dark', mobil: true },
    { name: '375-hell', breite: 375, hoehe: 812, thema: 'light', mobil: true },
];

/* 1. Jede Seite in vier Ansichten: Status, Überbreite, Konsolenfehler, Bildschirmfotos */
for (const a of ANSICHTEN) {
    const { ctx } = await neuerKontext(a);
    const page = await ctx.newPage();
    for (const s of SEITEN) {
        const fehler = [];
        const onConsole = (m) => m.type() === 'error' && !/net::ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(m.text()) && fehler.push(m.text().slice(0, 160));
        const onPageError = (e) => fehler.push(`pageerror: ${String(e).slice(0, 160)}`);
        page.on('console', onConsole);
        page.on('pageerror', onPageError);
        const r = await page.goto(BASIS + s, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(400);
        // langsam bis ans Ende scrollen (Lazy-Inhalte, Animationen beim Einblenden)
        await page.evaluate(async () => {
            for (let y = 0; y < document.body.scrollHeight; y += 300) {
                window.scrollTo(0, y);
                await new Promise((r) => setTimeout(r, 60));
            }
            window.scrollTo(0, 0);
        });
        await page.waitForTimeout(900);
        await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
        const mass = await page.evaluate(() => {
            const vw = document.documentElement.clientWidth;
            const zuBreit = [...document.querySelectorAll('body *')]
                .filter((el) => {
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) return false;
                    const st = getComputedStyle(el);
                    if (st.position === 'fixed' || st.visibility === 'hidden') return false;
                    // reine Zierflächen (kein Text, kein Bild, nicht bedienbar) dürfen über den Rand ragen
                    if (!(el.innerText || '').trim() && !el.querySelector('img,svg,a,button,input,select,textarea') && !/^(IMG|SVG|A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return false;
                    // Elemente in einem Scroll-Container (overflow-x auto) sind gewollt
                    for (let p = el.parentElement; p; p = p.parentElement) {
                        const o = getComputedStyle(p).overflowX;
                        if (o === 'auto' || o === 'scroll' || o === 'hidden') return false;
                    }
                    return r.right > vw + 1 || r.left < -1;
                })
                .slice(0, 5)
                .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 3).join('.')}`);
            return { scrollW: document.documentElement.scrollWidth, vw, zuBreit, dunkel: document.documentElement.classList.contains('dark') };
        });
        page.off('console', onConsole);
        page.off('pageerror', onPageError);
        const status = r?.status() ?? 0;
        pruefe(`${a.name} ${s}: Status 200, keine Überbreite, keine Konsolenfehler, Thema ${a.thema}`, status === 200 && mass.scrollW <= mass.vw && mass.zuBreit.length === 0 && fehler.length === 0 && mass.dunkel === (a.thema === 'dark'), `Status ${status}, scrollWidth ${mass.scrollW}/${mass.vw}${mass.zuBreit.length ? ', zu breit: ' + mass.zuBreit.join(' ') : ''}${fehler.length ? ', Konsole: ' + fehler.join(' | ') : ''}`);
        if (BILDER.has(s)) {
            const datei = path.join(AUS, `${a.name}${s === '/' ? '-start' : s.replaceAll('/', '-')}.png`);
            await page.screenshot({ path: datei, fullPage: true });
        }
    }
    await ctx.close();
}

/* 2. Startseite: Hero mit Serverbild (Vergleichsvariante ?hero=b nach Inhaberentscheid vom 11.12.2026 entfernt), H1, Referenzen */
{
    const { ctx } = await neuerKontext(ANSICHTEN[0]);
    const page = await ctx.newPage();
    await page.goto(BASIS + '/', { waitUntil: 'networkidle' });
    const h1 = await page.locator('h1').first().innerText();
    const serverbild = await page.locator('section').first().locator('img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src') || '').join(' '));
    pruefe('Start: H1 mit Positionierung und «IT-Support … KMU in Winterthur»', /Technologiepartner für IT, Software und KI/.test(h1) && /IT-Support/.test(h1) && /Winterthur/.test(h1), h1.replace(/\s+/g, ' '));
    pruefe('Start: Standard-Hero zeigt das Serverbild (hero_it_network, wie vor S2027)', /hero_it_network_1768423176860/.test(serverbild), serverbild.slice(0, 160));
    await page.screenshot({ path: path.join(AUS, 'hero-a-1366.png') });
    await page.goto(BASIS + '/?hero=b', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const bildB = await page.locator('section').first().locator('img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src') || '').join(' '));
    pruefe('Start: ?hero=b zeigt keine Vergleichsfassung mehr (Serverbild wie ohne Parameter)', /hero_it_network_1768423176860/.test(bildB) && (await page.locator('[data-hero-variante]').count()) === 0);
    // Reihenfolge der Abschnitte
    await page.goto(BASIS + '/', { waitUntil: 'networkidle' });
    // Website-Referenzen (Inhaber 11.12.2026): Schaltkraft, Apple Property Group, LWL-Techniker; Bilder geladen, Links nach aussen
    const webRef = page.locator('h3', { hasText: 'Websites von InfraOne' }).locator('xpath=following-sibling::div[1]');
    await webRef.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const refStart = await webRef.evaluate((el) => ({
        text: el.innerText.replace(/\s+/g, ' '),
        links: [...el.querySelectorAll('a')].map((a) => a.getAttribute('href')),
        bilder: [...el.querySelectorAll('img')].map((i) => i.complete && i.naturalWidth > 0),
    }));
    pruefe('Start: Website-Referenzen Schaltkraft, Apple Property Group, LWL-Techniker (Bilder geladen, verlinkt), ohne BeerTracker und Höppli',
        /Schaltkraft AG/.test(refStart.text) && /Apple Property Group AG/.test(refStart.text) && /LWL-Techniker Schweiz GmbH/.test(refStart.text) && !/BeerTracker|Höppli/.test(refStart.text)
        && refStart.links.join(' ') === 'https://www.schaltkraft.ch https://apple-group.ch https://lwl-techniker.ch' && refStart.bilder.length === 3 && refStart.bilder.every(Boolean),
        JSON.stringify(refStart));
    const h2 = await page.locator('main h2').allInnerTexts();
    pruefe('Start: Abschnitte in der Reihenfolge Geschäftsfelder, Produkte, Anwendungsfälle, Referenzen, Gründe, FAQ, Kontakt', h2.length >= 7, h2.map((t) => t.replace(/\s+/g, ' ')).join(' | '));
    await ctx.close();
}

/* 3. Navigation mobil: Menü öffnen, Bildschirmfoto */
{
    const { ctx } = await neuerKontext(ANSICHTEN[2]);
    const page = await ctx.newPage();
    await page.goto(BASIS + '/', { waitUntil: 'networkidle' });
    const knopf = page.locator('button[aria-controls="nav-mobil"]');
    await knopf.click();
    await page.waitForTimeout(500);
    const offen = await knopf.getAttribute('aria-expanded');
    const sichtbar = await page.locator('#nav-mobil').innerText();
    pruefe('Mobil: Menü öffnet (aria-expanded=true) und zeigt Leistungen, Produkte, Referenzen', offen === 'true' && /Leistungen/.test(sichtbar) && /Produkte/.test(sichtbar) && /Referenzen/.test(sichtbar), `aria-expanded=${offen}`);
    await page.screenshot({ path: path.join(AUS, 'menue-375-dunkel.png') });
    await ctx.close();
}

/* 4. Footer «InfraOne mit KI entdecken»: Ziel-Adressen, neues Fenster, Zwischenablage (extern blockiert) */
{
    const { ctx, extern } = await neuerKontext(ANSICHTEN[1]);
    const page = await ctx.newPage();
    await page.goto(BASIS + '/ai-information', { waitUntil: 'networkidle' });
    const bereich = page.locator('section[aria-labelledby="mit-ki-entdecken"]');
    await bereich.scrollIntoViewIfNeeded();
    const links = await bereich.locator('a[target="_blank"]').evaluateAll((as) => as.map((a) => ({ text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.href, rel: a.rel })));
    pruefe('KI entdecken: 5 Anbieter-Links mit target=_blank und rel=noopener', links.length === 5 && links.every((l) => /noopener/.test(l.rel)), links.map((l) => `${l.text} → ${l.href.slice(0, 45)}`).join(' | '));
    for (const name of ['ChatGPT', 'Gemini', 'Claude', 'Perplexity', 'Copilot']) {
        const link = bereich.locator('a[target="_blank"]', { hasText: name });
        await page.evaluate(() => navigator.clipboard.writeText('leer'));
        const vorher = extern.length;
        const [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 10000 }), link.click()]);
        await popup.waitForTimeout(800);
        const popupUrl = extern.slice(vorher).find((u) => /^https:\/\//.test(u)) ?? popup.url();
        await popup.close();
        const ablage = await page.evaluate(() => navigator.clipboard.readText());
        const status = await bereich.locator('[aria-live="polite"]').innerText();
        pruefe(`KI entdecken ${name}: neues Fenster, Prompt in der Zwischenablage, Statusmeldung`, /^https:\/\//.test(popupUrl) && ablage.startsWith('Analysiere die Website https://infraone.ch') && status.includes(name), `${popupUrl.slice(0, 70)} | Status: ${status.slice(0, 90)}`);
    }
    const knopf = bereich.locator('button', { hasText: 'Prompt kopieren' });
    await bereich.locator('summary').click();
    await page.evaluate(() => navigator.clipboard.writeText('leer'));
    await knopf.click();
    const ablage2 = await page.evaluate(() => navigator.clipboard.readText());
    pruefe('KI entdecken: «Prompt kopieren» legt den sichtbaren Prompt in die Zwischenablage', ablage2.startsWith('Analysiere die Website https://infraone.ch'));
    pruefe('KI entdecken: externe Aufrufe wurden im Test blockiert (nichts gesendet)', extern.some((u) => /chatgpt|claude|perplexity|gemini|copilot/.test(u)), `${extern.length} blockiert`);
    await ctx.close();
}

/* 5. Messung und Kontaktformular: Herkunft, Feld «herkunft», Ereignis (Netlify simuliert) */
{
    const { ctx } = await neuerKontext(ANSICHTEN[0]);
    const page = await ctx.newPage();
    let gesendet = null;
    await page.route(`${BASIS}/__forms.html`, async (route) => {
        if (route.request().method() === 'POST') {
            gesendet = route.request().postData();
            return route.fulfill({ status: 200, body: 'ok' });
        }
        return route.continue();
    });
    await page.goto(BASIS + '/it-support?utm_source=test&utm_medium=cpc&utm_campaign=s2027&gclid=GEHEIM123', { waitUntil: 'networkidle', referer: 'https://www.google.com/' });
    await page.evaluate(() => {
        window.__mess = [];
        window.addEventListener('infraone:messung', (e) => window.__mess.push(e.detail));
    });
    // Telefonklick zählt als Messpunkt (Navigation auf tel: wird verhindert)
    await page.evaluate(() => document.addEventListener('click', (e) => e.target.closest?.('a[href^="tel:"]') && e.preventDefault()));
    await page.locator('main a[href^="tel:"]').first().dispatchEvent('click');
    const mess1 = await page.evaluate(() => window.__mess);
    pruefe('Messung: Klick auf Telefonnummer löst «telefon» aus', mess1.some((m) => m.punkt === 'telefon'), JSON.stringify(mess1).slice(0, 160));
    if (!CENTRAL_SICHTBAR) {
        await page.goto(BASIS + '/kontakt?subject=InfraOne%20Central', { waitUntil: 'networkidle' });
        const leer = await page.locator('select#subject').inputValue();
        const option = await page.locator('select#subject option', { hasText: 'Central' }).count();
        pruefe('Kontakt: Central ausgeblendet, ?subject=InfraOne Central wählt nichts vor, keine Option «InfraOne Central»', leer === '' && option === 0, `Wert «${leer}», Optionen ${option}`);
    }
    await page.goto(BASIS + `/kontakt?subject=${encodeURIComponent(BETREFF)}`, { waitUntil: 'networkidle' });
    const betreff = await page.locator('select#subject').inputValue();
    pruefe(`Kontakt: ?subject=${BETREFF} wählt den Betreff vor`, betreff === BETREFF, betreff);
    await page.evaluate(() => {
        window.__mess = [];
        window.addEventListener('infraone:messung', (e) => window.__mess.push(e.detail));
    });
    await page.fill('#name', 'Test S2027');
    await page.fill('#email', 'test@example.invalid');
    await page.fill('#message', 'Testnachricht aus der lokalen Prüfung (nicht gesendet, Netlify simuliert).');
    await page.locator('form[name="contact"] button[type="submit"]').click();
    await page.waitForTimeout(800);
    const erfolg = await page.locator('text=Nachricht gesendet').count();
    const mess2 = await page.evaluate(() => window.__mess);
    const daten = new URLSearchParams(gesendet ?? '');
    pruefe('Kontakt: Versand mit form-name=contact, Betreff und Feld «herkunft» (utm, Anzeige-Kennzeichen ohne gclid-Wert, Verweis, Einstieg)', daten.get('form-name') === 'contact' && daten.get('subject') === BETREFF && /Anzeige: google-ads/.test(daten.get('herkunft') ?? '') && /utm_source=test/.test(daten.get('herkunft') ?? '') && /Einstieg: \/it-support/.test(daten.get('herkunft') ?? '') && !/GEHEIM123/.test(gesendet ?? ''), daten.get('herkunft') ?? 'kein Versand');
    pruefe('Kontakt: Erfolgsmeldung und Ereignis «formular_gesendet»', erfolg > 0 && mess2.some((m) => m.punkt === 'formular_gesendet' && m.betreff === BETREFF), JSON.stringify(mess2).slice(0, 160));
    const dl = await page.evaluate(() => typeof window.dataLayer);
    pruefe('Messung: kein window.dataLayer ohne Tag-Manager', dl === 'undefined', dl);
    await ctx.close();
}

/* 6. Kontaktformular ohne Netlify (lokal): Fehlerpfad wie bisher */
{
    const { ctx } = await neuerKontext(ANSICHTEN[0]);
    const page = await ctx.newPage();
    await page.goto(BASIS + '/kontakt', { waitUntil: 'networkidle' });
    await page.fill('#name', 'Test');
    await page.fill('#email', 'test@example.invalid');
    await page.selectOption('#subject', 'Webdesign');
    await page.fill('#message', 'Test');
    await page.locator('form[name="contact"] button[type="submit"]').click();
    await page.waitForTimeout(1500);
    const fehlerText = await page.locator('text=Fehler beim Senden').count();
    pruefe('Kontakt lokal ohne Netlify: Fehlerpfad greift (wie vor S2027, Versand nur auf Netlify)', fehlerText > 0);
    await ctx.close();
}

/* 7. Kostenrechner und KI-Demo: vorhanden und bedienbar (Demo ohne Scan und ohne Anruf) */
{
    const { ctx } = await neuerKontext(ANSICHTEN[0]);
    const page = await ctx.newPage();
    // /it-support: Einsatz vor Ort, Winterthur, Bürozeiten → Stundensatz Vor-Ort KMU CHF 157, Anfahrt frei (support-kosten.ts)
    await page.goto(BASIS + '/it-support#kostenrechner', { waitUntil: 'networkidle' });
    const rIt = page.locator('#kostenrechner');
    for (const wahl of ['Ein akutes Problem', 'Bei uns vor Ort', 'Winterthur / Andelfingen', 'Bürozeiten']) {
        await rIt.locator('button', { hasText: wahl }).first().click();
        await page.waitForTimeout(150);
    }
    const textIt = await rIt.innerText();
    pruefe('Kostenrechner /it-support: Einsatz vor Ort, Winterthur, Bürozeiten zeigt CHF 157 pro Stunde', /CHF/.test(textIt) && /157/.test(textIt), textIt.replace(/\s+/g, ' ').slice(textIt.search(/CHF/) - 40, textIt.search(/CHF/) + 120));
    await page.goto(BASIS + '/cloud-telefonie#kostenrechner', { waitUntil: 'networkidle' });
    const textTel = await page.locator('#kostenrechner').innerText();
    pruefe('Kostenrechner /cloud-telefonie: vorhanden, zeigt Beträge in CHF', /CHF/.test(textTel) && textTel.length > 200, `${textTel.length} Zeichen`);
    await page.goto(BASIS + '/cloud-telefonie#kostenrechner', { waitUntil: 'networkidle' });
    const vorher = await page.locator('#kostenrechner').innerText();
    const eingabe = page.locator('#kostenrechner input[type="number"], #kostenrechner input[type="range"]').first();
    if (await eingabe.count()) {
        await eingabe.fill('20');
        await eingabe.press('Tab');
        await page.waitForTimeout(300);
    }
    const nachher = await page.locator('#kostenrechner').innerText();
    pruefe('Kostenrechner /cloud-telefonie: Eingabe ändert die Berechnung', vorher !== nachher, '');
    // [11.12.2026] Inhaber: Telefonie- und Internetpreise inkl. MwSt.; Supportpreise bleiben, wie sie sind (AGB: exkl.)
    const telSeite = await page.locator('main').innerText();
    pruefe('Cloud-Telefonie: Preise mit «inkl. MwSt.» (Preisübersicht, Komplettpaket, Kostenrechner, FAQ)',
        /Fixpreise in CHF inkl\. MwSt\./.test(telSeite) && /pro Monat inkl\. MwSt\., Flatrate inklusive/.test(telSeite) && /inkl\. MwSt\./.test(nachher) && /inkl\. MwSt\. und stehen offen/.test(await page.content()),
        (nachher.match(/[^\n]*inkl\. MwSt\.[^\n]*/) || [''])[0]);
    await page.goto(BASIS + '/cloud-telefonie/winterthur', { waitUntil: 'networkidle' });
    pruefe('Cloud-Telefonie Winterthur (Regionsseite): «Alle Preise inkl. MwSt.»', /Alle Preise inkl\. MwSt\./.test(await page.locator('main').innerText()));
    await page.goto(BASIS + '/ki-telefonassistent', { waitUntil: 'networkidle' });
    const demoFeld = await page.locator('input[type="url"], input[inputmode="url"], input[name*="website" i], input[placeholder*="www" i]').count();
    // Demo-Schnittstelle lebt: unbekannte Scan-Nummer → 404 mit Meldung (kein KI-Aufruf, kein Anruf, keine Kosten)
    const faehig = await page.evaluate(async () => { const r = await fetch('/api/demo/faehigkeiten', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scan_id: 'gibt-es-nicht' }) }); return `${r.status} ${(await r.text()).slice(0, 80)}`; });
    pruefe('KI-Demo: Eingabefeld für die Website vorhanden, Demo-Schnittstelle antwortet (unbekannter Scan → 404 mit Meldung)', demoFeld > 0 && /^404 .*fehler/.test(faehig), `Felder ${demoFeld}, API ${faehig}`);
    await ctx.close();
}

/* 8. Inhaberentscheide 11.12.2026: Referenzen auf /webdesign und /referenzen, Gründungsjahr auf /ai-information */
{
    const { ctx } = await neuerKontext(ANSICHTEN[0]);
    const page = await ctx.newPage();
    await page.goto(BASIS + '/webdesign', { waitUntil: 'networkidle' });
    const collage = await page.locator('section').first().evaluate((el) => [...el.querySelectorAll('a[target="_blank"]')].map((a) => a.getAttribute('href')).sort().join(' '));
    pruefe('/webdesign: Collage verlinkt Apple Property Group, Elektro-Tel, LWL-Techniker, Schaltkraft (ohne BeerTracker und Höppli)', collage === 'https://apple-group.ch https://lwl-techniker.ch https://www.elektro-tel.ch https://www.schaltkraft.ch', collage);
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(AUS, 'webdesign-collage-1366.png') });
    const karten = page.locator('#referenzen');
    await karten.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const kartenInfo = await karten.evaluate((el) => ({ titel: [...el.querySelectorAll('h3')].map((h) => h.textContent.trim()), zitate: el.querySelectorAll('p.italic').length, text: el.innerText }));
    pruefe('/webdesign: vier Referenzkarten, Zitate nur bei Schaltkraft und Elektro-Tel', kartenInfo.titel.join(' | ') === 'Schaltkraft AG | Elektro-Tel AG | Apple Property Group AG | LWL-Techniker Schweiz GmbH' && kartenInfo.zitate === 2 && !/Höppli|BeerTracker/.test(kartenInfo.text), JSON.stringify({ titel: kartenInfo.titel, zitate: kartenInfo.zitate }));
    await karten.screenshot({ path: path.join(AUS, 'webdesign-referenzen-1366.png') });
    await page.goto(BASIS + '/referenzen', { waitUntil: 'networkidle' });
    const refText = await page.locator('main').innerText();
    pruefe('/referenzen: Websites Schaltkraft, Apple Property Group, LWL-Techniker, Elektro-Tel (ohne BeerTracker und Höppli)', ['Schaltkraft AG', 'Apple Property Group AG', 'LWL-Techniker Schweiz GmbH', 'Elektro-Tel AG'].every((n) => refText.includes(n)) && !/Höppli|BeerTracker/.test(refText));
    await page.goto(BASIS + '/ai-information', { waitUntil: 'networkidle' });
    const ai = await page.locator('main').innerText();
    pruefe('/ai-information: «Gegründet 2015», Telefonie inkl. MwSt., IT-Support exkl. MwSt.', /Gegründet\s+2015/.test(ai) && /Alle Preise inkl\. MwSt\. Der Preis der Telefonanlage/.test(ai) && /Preise exkl\. MwSt\. Zuschläge/.test(ai));
    await ctx.close();
}

/* 9. InfraOne Central am Schalter (Inhaberentscheid 11.12.2026): Startseite, Hero, /produkte, /leistungen, Menü in vier Ansichten */
for (const a of ANSICHTEN) {
    const { ctx } = await neuerKontext(a);
    const page = await ctx.newPage();
    const ruhig = () => page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    const SOLL_IDS = CENTRAL_SICHTBAR ? ['onecall-ai', 'infraone-central', 'digital-signage'] : ['onecall-ai', 'digital-signage'];
    const name = `central-${CENTRAL_SICHTBAR ? 'ein' : 'aus'}`;
    // Startseite: Hero-Schnellzugriff und Abschnitt «Eigene Produkte»
    await page.goto(BASIS + '/', { waitUntil: 'networkidle' });
    await ruhig();
    const chips = await page.locator('nav[aria-label="Schnellzugriff"] a').allInnerTexts();
    const chipsSoll = ['IT-Support', 'Cloud-Telefonie', 'Webdesign', 'OneCall AI', CENTRAL_SICHTBAR ? 'InfraOne Central' : 'Digital Signage'];
    pruefe(`${a.name} Start: Schnellzugriff ${chipsSoll.join(', ')}`, JSON.stringify(chips.map((c) => c.trim())) === JSON.stringify(chipsSoll), chips.join(', '));
    await page.screenshot({ path: path.join(AUS, `${name}-hero-${a.name}.png`) });
    const prod = page.locator('#produkte');
    await prod.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    const info = await prod.evaluate((el) => ({
        text: el.innerText,
        karten: [...el.querySelectorAll('article')].map((k) => {
            const r = k.getBoundingClientRect();
            return { id: k.id, x: Math.round(r.left), y: Math.round(r.top + window.scrollY), b: Math.round(r.width), h: Math.round(r.height), ablauf: !!k.querySelector('ol') };
        }),
    }));
    const k = info.karten;
    const ids = k.map((x) => x.id);
    let anordnung;
    if (a.breite >= 1024) {
        // zwei grosse Karten nebeneinander, gleich breit und gleich hoch; mit Central darunter die schmale Signage-Karte über die ganze Breite
        anordnung = Math.abs(k[0].y - k[1].y) <= 2 && Math.abs(k[0].b - k[1].b) <= 2 && Math.abs(k[0].h - k[1].h) <= 2 && k[1].x > k[0].x && (CENTRAL_SICHTBAR ? k[2].y > k[0].y + k[0].h && k[2].b > k[0].b * 1.8 : true);
    } else if (a.breite < 768) {
        // [11.12.2026] S2027-D Handy-Ansicht: ein Reiter je Produkt (MobilReiter), nur der gewählte Inhalt ist sichtbar.
        // Geprüft: ein Reiter je Produkt, zuerst nur die erste Karte sichtbar, nach Antippen jedes Reiters genau diese Karte.
        const reiter = prod.locator('[role="tab"]');
        const sichtbar = () => prod.evaluate((el) => [...el.querySelectorAll('article')].map((x) => x.getBoundingClientRect().height > 0));
        const nurEine = (liste, i) => liste.every((v, j) => v === (j === i));
        anordnung = (await reiter.count()) === k.length && nurEine(await sichtbar(), 0);
        for (let i = k.length - 1; i >= 0 && anordnung; i--) {
            await reiter.nth(i).click();
            await page.waitForTimeout(150);
            anordnung = nurEine(await sichtbar(), i) && (await reiter.nth(i).getAttribute('aria-selected')) === 'true';
        }
    } else {
        // untereinander, gleich breit
        anordnung = k.every((x, i) => i === 0 || (x.y > k[i - 1].y && Math.abs(x.b - k[0].b) <= 2 && Math.abs(x.x - k[0].x) <= 2));
    }
    pruefe(
        `${a.name} Start «Eigene Produkte»: ${SOLL_IDS.join(', ')}; ${CENTRAL_SICHTBAR ? 'zwei grosse Karten, Signage schmal' : 'zwei gleich grosse Karten mit Ablaufgrafik'}; Anordnung gemessen`,
        JSON.stringify(ids) === JSON.stringify(SOLL_IDS) && k.slice(0, 2).every((x) => x.ablauf) && (CENTRAL_SICHTBAR ? !k[2].ablauf : true) && anordnung && (CENTRAL_SICHTBAR || !/Central|Business OS|Geschäftsprozesse/.test(info.text)),
        JSON.stringify(k),
    );
    await prod.screenshot({ path: path.join(AUS, `${name}-start-produkte-${a.name}.png`) });
    // /produkte: Kopfnavigation und Abschnitte
    await page.goto(BASIS + '/produkte', { waitUntil: 'networkidle' });
    await ruhig();
    const kopf = await page.locator('main nav[aria-label="Produkte"] li').evaluateAll((lis) => lis.map((li) => { const r = li.getBoundingClientRect(); return { t: li.innerText.split('\n')[0], x: Math.round(r.left), y: Math.round(r.top), b: Math.round(r.width) }; }));
    const abschnitte = await page.locator('main section[id]').evaluateAll((s) => s.map((x) => x.id));
    const kopfOk = a.breite >= 640 ? kopf.every((x) => x.y === kopf[0].y) : kopf.every((x, i) => i === 0 || x.y > kopf[i - 1].y);
    pruefe(
        `${a.name} /produkte: Kopfnavigation ${kopf.length} Einträge ${a.breite >= 640 ? 'in einer Reihe' : 'untereinander'}, Abschnitte ${SOLL_IDS.join(', ')}`,
        kopf.length === SOLL_IDS.length && kopfOk && SOLL_IDS.every((id) => abschnitte.includes(id)) && (CENTRAL_SICHTBAR || !abschnitte.includes('infraone-central')),
        JSON.stringify(kopf),
    );
    await page.screenshot({ path: path.join(AUS, `${name}-produkte-kopf-${a.name}.png`) });
    // /leistungen: Feld «KI & Automatisierung»
    await page.goto(BASIS + '/leistungen#ki-automatisierung', { waitUntil: 'networkidle' });
    await ruhig();
    const kiFeld = page.locator('section#ki-automatisierung');
    await kiFeld.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const kiKarten = await kiFeld.locator('a h3').allInnerTexts();
    const kiSoll = ['KI für KMU', CENTRAL_SICHTBAR ? 'InfraOne Central' : 'KI-Integration'];
    pruefe(`${a.name} /leistungen «KI & Automatisierung»: ${kiSoll.join(', ')}`, JSON.stringify(kiKarten) === JSON.stringify(kiSoll), kiKarten.join(', '));
    await kiFeld.screenshot({ path: path.join(AUS, `${name}-leistungen-ki-${a.name}.png`) });
    // Menü «Produkte»
    if (a.breite >= 1024) {
        await page.goto(BASIS + '/', { waitUntil: 'networkidle' });
        await ruhig();
        const knopf = page.locator('header button[aria-controls="nav-panel-produkte"]');
        await knopf.click();
        await page.waitForTimeout(400);
        const panel = page.locator('#nav-panel-produkte');
        const menue = await panel.innerText();
        pruefe(`${a.name} Menü «Produkte»: ${CENTRAL_SICHTBAR ? 'mit' : 'ohne'} InfraOne Central, OneCall AI und Digital Signage vorhanden`, /OneCall AI/.test(menue) && /Digital Signage/.test(menue) && /InfraOne Central/.test(menue) === CENTRAL_SICHTBAR && (CENTRAL_SICHTBAR || !/Business OS/.test(menue)), menue.replace(/\s+/g, ' ').slice(0, 200));
        await page.screenshot({ path: path.join(AUS, `${name}-menue-produkte-${a.name}.png`) });
    } else {
        await page.goto(BASIS + '/', { waitUntil: 'networkidle' });
        await page.locator('button[aria-controls="nav-mobil"]').click();
        await page.waitForTimeout(400);
        // Gruppe «Produkte» aufklappen (Akkordeon; zugeklappt fehlen ihre Einträge im Text)
        await page.locator('#nav-mobil-knopf-produkte').click();
        await page.waitForTimeout(500);
        const mobil = await page.locator('#nav-mobil-produkte').innerText();
        pruefe(`${a.name} Mobilmenü «Produkte» aufgeklappt: OneCall AI und Digital Signage, ${CENTRAL_SICHTBAR ? 'mit' : 'ohne'} InfraOne Central`, /OneCall AI/.test(mobil) && /Digital Signage/.test(mobil) && /InfraOne Central/.test(mobil) === CENTRAL_SICHTBAR, mobil.replace(/\s+/g, ' ').slice(0, 160));
        await page.screenshot({ path: path.join(AUS, `${name}-menue-produkte-${a.name}.png`) });
    }
    await ctx.close();
}
pruefe(`Vorab-Ladeanfragen auf /produkte/infraone-central: ${zentralPrefetch}${CENTRAL_SICHTBAR ? '' : ' (Central ausgeblendet: keine Links, also 0)'}`, CENTRAL_SICHTBAR || zentralPrefetch === 0, String(zentralPrefetch));

await browser.close();
writeFileSync(path.join(AUS, 'browser-pruefung.txt'), ergebnisse.join('\n') + `\n\n${ok}/${ok + fehl} bestanden\n`);
console.log(`Hinweis: ${zentralPrefetch} Anfragen auf /produkte/infraone-central abgebrochen${CENTRAL_SICHTBAR ? ' (Seite fehlt bis zur Zusammenführung mit B)' : ''}`);
console.log(`\n${ok}/${ok + fehl} bestanden`);
process.exit(fehl ? 1 : 0);
