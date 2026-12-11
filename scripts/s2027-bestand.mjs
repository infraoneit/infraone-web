#!/usr/bin/env node
/**
 * s2027-bestand.mjs — Bestandsaufnahme aller URLs eines laufenden Builds (S2027, Sitzung A).
 *
 * Liest die Sitemap des laufenden Servers, ergänzt alle Quellen der Weiterleitungen aus next.config.ts
 * und eine Liste bekannter Zusatzadressen (Altlasten, Maschinendateien) und ruft jede Adresse OHNE
 * automatisches Folgen von Weiterleitungen ab. Je Adresse: Status, Ziel einer Weiterleitung (und ob das
 * Ziel selbst direkt 200 liefert, also keine Kette), Titel, Beschreibung, Canonical, robots-Meta, alle H1,
 * Zahl der internen Links, JSON-LD-Typen, Wortzahl des Hauptinhalts.
 *
 *   node scripts/s2027-bestand.mjs http://localhost:3030 ausgabe.json [zusatz-urls.txt]
 *
 * Ausgabe: JSON (Liste der Einträge) und auf der Konsole eine Zusammenfassung.
 * Abhängigkeit: cheerio (bereits im Projekt).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASIS = (process.argv[2] || 'http://localhost:3030').replace(/\/$/, '');
const AUSGABE = process.argv[3] || 'bestand.json';
const ZUSATZ_DATEI = process.argv[4];
const LIVE = 'https://infraone.ch';

/** Quellen der Weiterleitungen aus next.config.ts (Muster wie im Navigationstest) */
function weiterleitungen() {
    const quelle = readFileSync(path.join(ROOT, 'next.config.ts'), 'utf8');
    return [...quelle.matchAll(/source:\s*'([^']+)',\s*destination:\s*'([^']+)'/g)].map((m) => ({ von: m[1], nach: m[2] }));
}

/** Bekannte Adressen ausserhalb der Sitemap, die erreichbar bleiben müssen bzw. geprüft werden */
const ZUSATZ = [
    '/robots.txt',
    '/sitemap.xml',
    '/llms.txt',
    '/llms-full.txt',
    '/__forms.html',
    '/keystatic',
    '/telefonie',
    '/post/ein-alter-beitrag',
];

async function holen(url) {
    const antwort = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'InfraOne-Bestandsaufnahme/1.0' } });
    const text = antwort.status === 200 ? await antwort.text() : '';
    return { status: antwort.status, ort: antwort.headers.get('location'), typ: antwort.headers.get('content-type') || '', text };
}

function auswerten(html, pfad) {
    const $ = cheerio.load(html);
    const meta = (name) => $(`meta[name="${name}"]`).attr('content') ?? null;
    const intern = new Set();
    $('a[href]').each((_, a) => {
        const href = $(a).attr('href') || '';
        if (href.startsWith('/') && !href.startsWith('//')) intern.add(href.split('#')[0] || '/');
        else if (href.startsWith(LIVE)) intern.add(href.slice(LIVE.length).split('#')[0] || '/');
    });
    const typen = [];
    $('script[type="application/ld+json"]').each((_, s) => {
        try {
            const daten = JSON.parse($(s).text());
            const sammeln = (o) => {
                if (!o || typeof o !== 'object') return;
                if (Array.isArray(o)) return o.forEach(sammeln);
                if (o['@type']) typen.push(Array.isArray(o['@type']) ? o['@type'].join('+') : o['@type']);
                if (o['@graph']) sammeln(o['@graph']);
            };
            sammeln(daten);
        } catch {
            typen.push('UNGUELTIG');
        }
    });
    const main = $('main').length ? $('main') : $('body');
    const woerter = main.text().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
    return {
        titel: $('title').first().text().trim(),
        beschreibung: meta('description'),
        canonical: $('link[rel="canonical"]').attr('href') ?? null,
        robots: meta('robots'),
        h1: $('h1').map((_, h) => $(h).text().replace(/\s+/g, ' ').trim()).get(),
        interneLinks: intern.size,
        linksAuf: [...intern].sort(),
        jsonLd: [...new Set(typen)].sort(),
        woerter,
        pfad,
    };
}

const sitemapXml = (await holen(`${BASIS}/sitemap.xml`)).text;
const ausSitemap = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(LIVE, '') || '/');
const umleitungen = weiterleitungen();
const zusatzDatei = ZUSATZ_DATEI && existsSync(ZUSATZ_DATEI) ? readFileSync(ZUSATZ_DATEI, 'utf8').split(/\r?\n/).map((z) => z.trim()).filter((z) => z.startsWith('/')) : [];
const pfade = [...new Set([...ausSitemap, ...umleitungen.map((w) => w.von.replace(':slug', 'ein-alter-beitrag')), ...ZUSATZ, ...zusatzDatei])];

const eintraege = [];
for (const pfad of pfade) {
    const url = `${BASIS}${pfad}`;
    let e;
    try {
        const a = await holen(url);
        e = { pfad, inSitemap: ausSitemap.includes(pfad), status: a.status, typ: a.typ.split(';')[0] };
        if (a.status >= 300 && a.status < 400 && a.ort) {
            const ziel = a.ort.startsWith('http') ? new URL(a.ort).pathname : a.ort;
            const b = await holen(`${BASIS}${ziel}`);
            e.ziel = ziel;
            e.zielStatus = b.status;
            e.kette = b.status >= 300 && b.status < 400;
        }
        if (a.status === 200 && e.typ === 'text/html') Object.assign(e, auswerten(a.text, pfad));
    } catch (fehler) {
        e = { pfad, status: 'FEHLER', fehler: String(fehler) };
    }
    eintraege.push(e);
}

writeFileSync(AUSGABE, JSON.stringify({ basis: BASIS, zeit: new Date().toISOString(), eintraege }, null, 2));
const zaehle = (f) => eintraege.filter(f).length;
console.log(`Adressen: ${eintraege.length} (Sitemap ${ausSitemap.length}, Weiterleitungsquellen ${umleitungen.length}, Zusatz ${ZUSATZ.length + zusatzDatei.length})`);
console.log(`200: ${zaehle((e) => e.status === 200)} · 3xx: ${zaehle((e) => e.status >= 300 && e.status < 400)} · 404: ${zaehle((e) => e.status === 404)} · andere: ${zaehle((e) => ![200, 404].includes(e.status) && !(e.status >= 300 && e.status < 400))}`);
const ketten = eintraege.filter((e) => e.kette);
const tot = eintraege.filter((e) => e.inSitemap && e.status !== 200);
const ohneH1 = eintraege.filter((e) => e.status === 200 && e.typ === 'text/html' && !(e.h1 || []).length);
const mehrH1 = eintraege.filter((e) => (e.h1 || []).length > 1);
const noindex = eintraege.filter((e) => /noindex/i.test(e.robots || ''));
console.log(`Ketten: ${ketten.map((e) => e.pfad).join(', ') || 'keine'}`);
console.log(`Sitemap-Adressen ohne 200: ${tot.map((e) => `${e.pfad}=${e.status}`).join(', ') || 'keine'}`);
console.log(`HTML ohne H1: ${ohneH1.map((e) => e.pfad).join(', ') || 'keine'}`);
console.log(`mehr als eine H1: ${mehrH1.map((e) => e.pfad).join(', ') || 'keine'}`);
console.log(`noindex: ${noindex.map((e) => e.pfad).join(', ') || 'keine'}`);
console.log(`→ ${AUSGABE}`);
