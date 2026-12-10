/**
 * Website-Adresse aus dem URL-Feld der KI-Demo grosszügig lesen.
 *
 * Rein (keine Node-Module): läuft auf dem Server (lib/demo/scanner.ts `normalisiereEingabe`) und im
 * Browser (KiDemo.tsx `hostVon`), damit beide dieselbe Adresse meinen.
 *
 * [10.12.2026] Warum: Inhaber «crawlt nicht, wenn man z. B. https vorne eingibt». Sauber getipptes
 * «https://firma.ch» ging schon (lokal und live nachgestellt). Gescheitert sind aber die Formen, die
 * beim Tippen und Kopieren wirklich entstehen:
 *   «https:/firma.ch», «https:firma.ch», «https//firma.ch», «https;//firma.ch», «htps://firma.ch»,
 *   doppelt «https://https://firma.ch», «https:\\firma.ch», Punkt am Ende («firma.ch.»), Adresse aus
 *   einem kopierten Satz mit Klammern, Anführungszeichen oder Satzzeichen («(https://firma.ch).»).
 * Alle diese Formen ergeben jetzt dieselbe Adresse wie «firma.ch».
 *
 * Unverändert streng: Fremde Schemata (ftp:, mailto:, javascript:, file: …) sind keine Web-Adresse,
 * und die formale Prüfung (lib/demo/netz.ts `pruefeUrlFormal`: kein localhost, keine internen Hosts,
 * nur Standard-Ports, keine Zugangsdaten) läuft danach auf dem bereinigten Wert.
 */

/** Längste erlaubte Eingabe (Zeichen, ohne Leerraum). */
export const ADRESSE_MAX = 300;

/**
 * «http(s)» samt Trenner am Anfang, auch vertippt: Buchstaben nur aus h, t, p, s («htps», «httpss»,
 * «hhtps»), Trenner «:» mit 0 bis 3 Schrägstrichen, «;» mit Schrägstrichen oder nur «//».
 * Ohne Trenner greift es nicht: «httpbin.org» oder «https-beratung.ch» bleiben Hosts.
 */
const SCHEMA_RE = /^h[htps]{2,6}(?::\/{0,3}|;\/{1,3}|\/{2,3})/i;
/** Zeichen, die beim Kopieren aus einem Satz um die Adresse herum stehen. */
const RAND_VORNE_RE = /^[<(\[{"'«»„“”‚‘’]+/;
const RAND_HINTEN_RE = /[>)\]}"'«»„“”‚‘’.,;:!?]+$/;

/**
 * Gibt die Adresse als «https://…» zurück oder `null`, wenn die Eingabe keine Web-Adresse ist
 * (leer, zu lang, fremdes Schema). Der Pfad bleibt erhalten. Kein Netz, keine formale Prüfung.
 */
export function bereinigeAdresse(roh: string): string | null {
    // Leerraum überall weg (auch unsichtbare Zeichen aus kopierten Texten)
    let s = (typeof roh === 'string' ? roh : '').replace(/[\s​-‍⁠﻿]+/g, '');
    if (!s || s.length > ADRESSE_MAX) return null;
    s = s.replace(/\\/g, '/').replace(RAND_VORNE_RE, '');
    // http(s) vorne abnehmen, auch mehrfach («https://https://firma.ch»); https wird danach erzwungen,
    // die http-Variante versucht der Scanner selbst, wenn https nicht antwortet
    for (let i = 0; i < 3 && SCHEMA_RE.test(s); i++) s = s.replace(SCHEMA_RE, '');
    s = s.replace(/^\/+/, '').replace(RAND_HINTEN_RE, '');
    if (!s) return null;
    // fremdes Schema (ftp:, mailto:, javascript: …) — «firma.ch:443» ist Host mit Port, kein Schema
    if (/^[a-z]+:/i.test(s) && !/^[a-z0-9.-]+:\d+/i.test(s)) return null;
    // Punkt am Ende des Hosts («firma.ch.», «firma.ch./kontakt») — vor der formalen Prüfung, damit
    // diese den echten Host sieht
    s = s.replace(/^([^/?#:]+?)\.+(?=$|[/?#:])/, '$1');
    return `https://${s}`;
}
