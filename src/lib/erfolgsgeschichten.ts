/**
 * Erfolgsgeschichten aus Keystatic (content/erfolgsgeschichten/*.json), nur serverseitig.
 *
 * [11.12.2026] S2027 (Sitzung A, claude.txt Abschnitt 14): neu. Veröffentlicht wird nur, was das Häkchen
 * «freigabe» trägt (schriftliche Freigabe des Kunden). Stand 11.12.2026: keine Einträge; /referenzen zeigt dann
 * nur Kundenstimmen und Website-Referenzen, der Abschnitt «Erfolgsgeschichten» und /referenzen/<slug> entfallen.
 */
import fs from 'fs';
import path from 'path';
import { alleLeistungen, CENTRAL_PFAD, PRODUKTE } from '@/lib/angebot';
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';

export interface Erfolgsgeschichte {
    slug: string;
    titel: string;
    freigabe: boolean;
    kunde?: string;
    branche: string;
    region?: string;
    leistungen: string[];
    datum: string;
    kurzfassung: string;
    ausgangslage: string;
    problem: string;
    umsetzung: string;
    technologien: string[];
    ergebnis: string;
    zitat?: string;
    zitatVon?: string;
    bild?: string | null;
    bildAlt?: string;
}

const ORDNER = path.join(process.cwd(), 'content', 'erfolgsgeschichten');

function lies(datei: string): Erfolgsgeschichte | null {
    try {
        const roh = JSON.parse(fs.readFileSync(path.join(ORDNER, datei), 'utf8')) as Partial<Erfolgsgeschichte>;
        if (!roh.freigabe || !roh.titel || !roh.branche || !roh.kurzfassung) return null;
        return {
            slug: datei.replace(/\.json$/, ''),
            titel: roh.titel,
            freigabe: true,
            kunde: roh.kunde || undefined,
            branche: roh.branche,
            region: roh.region || undefined,
            // [11.12.2026] Inhaberentscheid: Verknüpfung mit InfraOne Central nur bei CENTRAL_SICHTBAR (sonst kein Link, keine Nennung)
            leistungen: (roh.leistungen ?? []).filter((h) => CENTRAL_SICHTBAR || !h.startsWith(CENTRAL_PFAD)),
            datum: roh.datum ?? '',
            kurzfassung: roh.kurzfassung,
            ausgangslage: roh.ausgangslage ?? '',
            problem: roh.problem ?? '',
            umsetzung: roh.umsetzung ?? '',
            technologien: roh.technologien ?? [],
            ergebnis: roh.ergebnis ?? '',
            zitat: roh.zitat || undefined,
            zitatVon: roh.zitatVon || undefined,
            bild: roh.bild || null,
            bildAlt: roh.bildAlt || undefined,
        };
    } catch {
        return null;
    }
}

/** Alle freigegebenen Erfolgsgeschichten, neueste zuerst */
export function alleErfolgsgeschichten(): Erfolgsgeschichte[] {
    if (!fs.existsSync(ORDNER)) return [];
    return fs
        .readdirSync(ORDNER)
        .filter((f) => f.endsWith('.json'))
        .map(lies)
        .filter((g): g is Erfolgsgeschichte => g !== null)
        .sort((a, b) => b.datum.localeCompare(a.datum));
}

export function erfolgsgeschichte(slug: string): Erfolgsgeschichte | null {
    return alleErfolgsgeschichten().find((g) => g.slug === slug) ?? null;
}

/** Bezeichnung zu einer Leistungs-Adresse (für die Anzeige der verknüpften Leistungen) */
export function leistungsName(href: string): string {
    return alleLeistungen().find((l) => l.href === href)?.titel ?? PRODUKTE.find((p) => p.href === href)?.name ?? href;
}
