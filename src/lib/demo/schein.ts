/**
 * Schein für ein Gespräch im Browser (nur Server).
 *
 *   daten = base64url(JSON), sig = hex(HMAC-SHA256(DEMO_TOKEN, daten))
 *
 * Der Sprachdienst nimmt jede Kennung genau einmal an. Der Schein gilt höchstens 180 Sekunden und enthält keine Angaben
 * zum Besucher: nur das Profil aus dem Scan, die Sprache und die Höchstdauer.
 */
import { createHmac } from 'node:crypto';
import { tagZuerich, zufall } from './api';
import type { Profil, Sprache } from './typen';

/** So lange darf zwischen Ausstellung und Gesprächsbeginn höchstens vergehen (der Dienst erlaubt höchstens 180 s) */
export const SCHEIN_GUELTIG_S = 120;
/** Höchstdauer des Gesprächs, gleich wie beim Testanruf */
export const GESPRAECH_MAX_S = 180;

export interface Schein {
    daten: string;
    sig: string;
}

const text = (wert: string | null | undefined, max: number): string | null => {
    const s = (wert ?? '').trim();
    return s ? s.slice(0, max).trim() : null;
};
const HEX_RE = /^#[0-9A-F]{6}$/i;
const farbeOk = (f: string | undefined) => !!f && HEX_RE.test(f);

/** Profil in den Grenzen von DemoProfil; null, wenn Pflichtangaben fehlen (dann kein Schein) */
export function profilFuerSchein(p: Profil): Record<string, unknown> | null {
    const firma = text(p.firma, 120);
    const website = text(p.website, 300);
    const name = text(p.assistent_name, 20);
    const branche = (p.branche ?? '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'kmu';
    const wissen = (p.wissen ?? [])
        .map((w) => ({ frage: text(w.frage, 300) ?? '', antwort: text(w.antwort, 500) ?? '', thema: text(w.thema, 80) ?? 'website' }))
        .filter((w) => w.frage.length >= 3 && w.antwort.length >= 3)
        .slice(0, 30);
    if (!firma || firma.length < 2 || !name || name.length < 2 || !website || !/^https?:\/\/.{3,}/i.test(website) || wissen.length < 5) return null;
    const farben = p.farben && farbeOk(p.farben.primaer) && farbeOk(p.farben.sekundaer) ? p.farben : null;
    return {
        firma,
        website,
        assistent_name: name,
        branche,
        telefon: p.telefon && /^\+[1-9]\d{6,14}$/.test(p.telefon) ? p.telefon : null,
        email: text(p.email, 120),
        adresse: text(p.adresse, 200),
        oeffnungszeiten_text: text(p.oeffnungszeiten_text, 300),
        firma_text: text(p.firma_text, 900) ?? firma,
        faehigkeiten: (p.faehigkeiten ?? []).filter((f) => f && f.length <= 120).slice(0, 10),
        wissen,
        logo_url: p.logo_url && p.logo_url.length <= 500 && /^https?:\/\//i.test(p.logo_url) ? p.logo_url : null,
        farben,
        stimme: p.stimme,
    };
}

/** Darf diese Umgebung Scheine ausstellen? Ohne Schlüssel nie (fail-closed). */
export function scheinSchluessel(env: NodeJS.ProcessEnv = process.env): string | null {
    const s = env.DEMO_TOKEN ?? '';
    return s.length >= 16 ? s : null;
}

export function stelleScheinAus(d: { profil: Profil; sprache: Sprache; schluessel: string; jetzt?: Date }): Schein | null {
    const profil = profilFuerSchein(d.profil);
    if (!profil) return null;
    const jetzt = d.jetzt ?? new Date();
    const daten = Buffer.from(
        JSON.stringify({
            v: 1,
            id: `b-${tagZuerich(jetzt)}-${zufall(16)}`,
            quelle: 'website',
            bis: Math.floor(jetzt.getTime() / 1000) + SCHEIN_GUELTIG_S,
            sprache: d.sprache,
            max_s: GESPRAECH_MAX_S,
            profil,
        }),
        'utf8',
    ).toString('base64url');
    return { daten, sig: createHmac('sha256', d.schluessel).update(daten).digest('hex') };
}
