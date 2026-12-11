#!/usr/bin/env node
/**
 * s2027-vergleich.mjs — Vergleich zweier Bestandsaufnahmen (vorher/nachher) aus s2027-bestand.mjs.
 *
 * Prüft jede Adresse von «vorher»:
 * - ist sie «nachher» noch erreichbar (200) oder per EINER Weiterleitung (301/308) auf eine Seite mit 200?
 * - keine Weiterleitung auf die Startseite (ausser sie bestand schon vorher), keine Ketten
 * - Titel, Beschreibung, Canonical, robots und H1 unverändert? Abweichungen werden einzeln gelistet
 *   (bewusste Änderungen begründet der Bericht; die Liste macht sie sichtbar)
 * - interne Links, die auf die Seite zeigen: wie viele Seiten verlinken sie vorher/nachher?
 * Neue Adressen (nur nachher) werden aufgeführt.
 *
 *   node scripts/s2027-vergleich.mjs vorher.json nachher.json [bericht.md]
 *
 * Exit-Code 1, wenn eine Adresse verloren geht, eine Kette entsteht oder eine Seite noindex wird.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [vorherDatei, nachherDatei, berichtDatei] = process.argv.slice(2);
const vorher = JSON.parse(readFileSync(vorherDatei, 'utf8')).eintraege;
const nachher = JSON.parse(readFileSync(nachherDatei, 'utf8')).eintraege;
const nachherMap = new Map(nachher.map((e) => [e.pfad, e]));
const vorherMap = new Map(vorher.map((e) => [e.pfad, e]));

/** Wie viele Seiten verlinken einen Pfad (über linksAuf der HTML-Seiten)? */
function eingehend(liste) {
    const zaehler = new Map();
    for (const e of liste) for (const ziel of e.linksAuf || []) if (ziel !== e.pfad) zaehler.set(ziel, (zaehler.get(ziel) || 0) + 1);
    return zaehler;
}
const einVorher = eingehend(vorher);
const einNachher = eingehend(nachher);

const zeilen = [];
const fehler = [];
const aenderungen = [];
for (const v of vorher) {
    const n = nachherMap.get(v.pfad);
    let status;
    if (!n) {
        status = 'fehlt in der Nachher-Liste';
        fehler.push(`${v.pfad}: ${status}`);
    } else if (n.status === 200) {
        status = '200';
    } else if (n.status >= 300 && n.status < 400) {
        status = `${n.status} → ${n.ziel} (${n.zielStatus})`;
        if (n.kette) fehler.push(`${v.pfad}: Weiterleitungskette`);
        if (n.zielStatus !== 200) fehler.push(`${v.pfad}: Ziel ${n.ziel} liefert ${n.zielStatus}`);
        if (n.ziel === '/' && !(v.status >= 300 && v.ziel === '/')) fehler.push(`${v.pfad}: neue Weiterleitung auf die Startseite`);
    } else {
        status = String(n.status);
        if (v.status === 200 || (v.status >= 300 && v.status < 400)) fehler.push(`${v.pfad}: vorher ${v.status}, nachher ${n.status}`);
    }
    if (n && /noindex/i.test(n.robots || '') && !/noindex/i.test(v.robots || '')) fehler.push(`${v.pfad}: neu noindex`);
    if (v.status === 200 && n && n.status === 200 && v.typ === 'text/html') {
        for (const feld of ['titel', 'beschreibung', 'canonical', 'robots']) {
            if ((v[feld] ?? null) !== (n[feld] ?? null)) aenderungen.push({ pfad: v.pfad, feld, vorher: v[feld], nachher: n[feld] });
        }
        if (JSON.stringify(v.h1) !== JSON.stringify(n.h1)) aenderungen.push({ pfad: v.pfad, feld: 'h1', vorher: (v.h1 || []).join(' | '), nachher: (n.h1 || []).join(' | ') });
    }
    zeilen.push({ pfad: v.pfad, vorher: v.status >= 300 && v.status < 400 ? `${v.status} → ${v.ziel}` : String(v.status), nachher: status, einVorher: einVorher.get(v.pfad) || 0, einNachher: einNachher.get(v.pfad) || 0 });
}
const neu = nachher.filter((e) => !vorherMap.has(e.pfad));
const wenigerLinks = zeilen.filter((z) => z.einNachher < z.einVorher && z.vorher === '200');
const ohneLinks = zeilen.filter((z) => z.einNachher === 0 && z.vorher === '200' && z.pfad !== '/' && !/\.(txt|xml|html)$/.test(z.pfad) && z.pfad !== '/keystatic');

const md = [];
md.push(`# Vergleich vorher/nachher`, '', `Vorher: ${vorher.length} Adressen · Nachher: ${nachher.length} Adressen · neu: ${neu.length}`, '');
md.push(`## Fehler (${fehler.length})`, '', ...(fehler.length ? fehler.map((f) => `- ${f}`) : ['- keine']), '');
md.push(`## Geänderte Suchmaschinen-Angaben (${aenderungen.length})`, '', '| Adresse | Feld | vorher | nachher |', '|---|---|---|---|');
for (const a of aenderungen) md.push(`| ${a.pfad} | ${a.feld} | ${String(a.vorher ?? '').replace(/\|/g, '/')} | ${String(a.nachher ?? '').replace(/\|/g, '/')} |`);
md.push('', `## Adressen ohne eingehenden internen Link nachher (${ohneLinks.length})`, '', ...(ohneLinks.length ? ohneLinks.map((z) => `- ${z.pfad} (vorher ${z.einVorher})`) : ['- keine']), '');
md.push(`## Weniger eingehende interne Links als vorher (${wenigerLinks.length})`, '', ...(wenigerLinks.length ? wenigerLinks.map((z) => `- ${z.pfad}: ${z.einVorher} → ${z.einNachher}`) : ['- keine']), '');
md.push(`## Neue Adressen (${neu.length})`, '', ...neu.map((e) => `- ${e.pfad}: ${e.status}${e.titel ? ` · «${e.titel}»` : ''}`), '');
md.push(`## Alle Adressen (${zeilen.length})`, '', '| Adresse | vorher | nachher | Seiten mit Link vorher | nachher |', '|---|---|---|---|---|');
for (const z of zeilen) md.push(`| ${z.pfad} | ${z.vorher} | ${z.nachher} | ${z.einVorher} | ${z.einNachher} |`);

if (berichtDatei) writeFileSync(berichtDatei, md.join('\n') + '\n');
console.log(`Fehler: ${fehler.length}`);
fehler.forEach((f) => console.log(`  FEHLER ${f}`));
console.log(`Geänderte Angaben: ${aenderungen.length} · neue Adressen: ${neu.length} · ohne eingehenden Link: ${ohneLinks.length} · weniger Links: ${wenigerLinks.length}`);
process.exit(fehler.length ? 1 : 0);
