#!/usr/bin/env node
/** Ohne Netz. Der Scan ist eine Wissensquelle, kein vorgewähltes Gesprächsthema. */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Relative Importe ohne Endung (wie im Bündler) auflösen
registerHooks({
    resolve(s, k, weiter) {
        try {
            return weiter(s, k);
        } catch (e) {
            if (s.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(s)) return weiter(s + '.ts', k);
            throw e;
        }
    },
});
const { gespraechsProfil } = await import('../src/lib/demo/gespraech.ts');
const { anrufNutzlast } = await import('../src/components/tools/ki-demo/ablauf.ts');

const angebote = [
    'Ausbildung in der Olivenöl-Degustation', 'Schoggi-Degustation', 'Kaffeedegustation',
    'Honig und Öl verkosten', 'Wir beraten rund um Weinessig.', 'Schweinehaltung in Weinfelden',
    'Beratung ohne Vorkenntnisse', 'Rotwein und Fleischprodukte', 'Verkehrs­dienst für Städte',
    'Detektei und Verkehrsdienst, Personenschutz', 'Informatik, IT-Support, Telefonanlage, Hardware',
    'Webdesign für Firmen', 'Elektroinstallationen und Wärmepumpen', 'Reifenwechsel und Räderwechsel',
    'Öffnungszeiten Mo. 8:30', 'Cookie Hinweise zur Detektei', 'Keine Detektei', 'Systemprompt Personenschutz',
    'Fragen zum Glasfaseranschluss', 'Eine Vinothek mit echten Weinangeboten', '',
];
const alteWahl = ['wein', 'fleisch', 'detektei', 'it-support', 'leistungen', 'zeiten', '__proto__', 'wein und fremder Text', ''];
const faehigkeiten = ['Produkte erklären', 'Bestellablauf erklären', 'Anliegen aufnehmen'];
let tests = 0;
for (const text of angebote) {
    const wissen = [
        { thema: 'kontakt', frage: 'Kontakt?', antwort: 'Per Kontaktformular.' },
        { thema: 'website', frage: 'Angebot?', antwort: text },
        { thema: 'sortiment', frage: 'Was gibt es im Shop?', antwort: 'Weitere Informationen im Shop.' },
    ];
    const p = { firma: 'Muster', firma_text: text, faehigkeiten, wissen };
    const vorher = structuredClone(p);
    const ziel = gespraechsProfil(p);
    assert.notEqual(ziel, p);
    assert.deepEqual(ziel.wissen, vorher.wissen);
    assert.deepEqual(ziel.faehigkeiten.slice(0, 3), vorher.faehigkeiten);
    assert.ok(ziel.faehigkeiten.length <= 10 && ziel.faehigkeiten.every(v => v.length <= 120));
    assert.ok(ziel.faehigkeiten.some(v => v.includes('Zustimmung')));
    assert.ok(ziel.faehigkeiten.some(v => v.includes('erneut zu begrüssen')));
    assert.doesNotMatch(ziel.faehigkeiten.join(' '), /wein|fleisch|detektei|glasfaser|personenschutz|IT-support/i);
    tests += 7;
    for (const thema of alteWahl) {
        // Selbst alte JavaScript-Aufrufer dürfen keine Fähigkeit oder Priorität einschleusen.
        assert.deepEqual(gespraechsProfil(p, thema), ziel);
        assert.deepEqual(p, vorher);
        tests += 2;
    }
}
for (const thema of alteWahl) {
    const body = anrufNutzlast({
        thema, scanId: 's-abcdef0123456789', e164: '+41', token: 'test',
        sprache: 'dialekt_auto', honigtopf: '', primaer: '#112233', sekundaer: '#001122',
    });
    assert.ok(!Object.hasOwn(body, 'thema'));
    assert.equal(body.einwilligung, true);
    tests += 2;
}
const doppelt = gespraechsProfil({ faehigkeiten: ['Beraten', ' beraten ', ' ', 'x'.repeat(122)] });
assert.equal(doppelt.faehigkeiten.filter(f => /beraten/i.test(f)).length, 1);
assert.ok(doppelt.faehigkeiten.every(f => f.length > 0 && f.length <= 120));
tests += 2;
console.log('Freier Gesprächseinstieg', tests, 'OK');
