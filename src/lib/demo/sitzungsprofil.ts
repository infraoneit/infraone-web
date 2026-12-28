/**
 * Profil eines Testgesprächs aus Scan und Anfrage (nur Server).
 *
 * Gleich für beide Wege: Testanruf (`/api/demo/anruf`) und Gespräch im Browser (`/api/demo/stimme`). Aus der Anfrage
 * kommen nur geprüfte Werte: Farben als #RRGGBB, das Logo als Index in die geprüften Scan-Kandidaten und die Aufgaben als
 * bekannte Schlüssel. Der Gesprächsinhalt selbst stammt immer aus dem gebundenen Scan.
 */
import type { AufgabeId } from './aufgaben';
import { gespraechsProfil } from './gespraech';
import { gueltigeLogos, logoUrlFuerAuftrag } from './logo';
import { stimmeFuer } from './namen';
import type { Farben, Profil, ScanGespeichert } from './typen';

const HEX_RE = /^#[0-9A-F]{6}$/i;

export function sitzungsProfil(d: {
    scan: ScanGespeichert;
    farben: unknown;
    logoIndex: unknown;
    aufgaben: readonly AufgabeId[] | undefined;
    ursprung: string;
}): Profil {
    const { scan } = d;
    // Auch ältere Clients dürfen den Gesprächsinhalt nicht per Vorauswahl verschieben.
    const profil = process.env.ONECALL_KOMPAKT === '0' ? { ...scan.profil } : gespraechsProfil(scan.profil, d.aufgaben);
    // Endgültige Primärfarbe bestimmt der Browser aus dem Logo (optional)
    const f = d.farben as Partial<Farben> | undefined;
    if (f && typeof f === 'object' && HEX_RE.test(String(f.primaer)) && HEX_RE.test(String(f.sekundaer))) {
        profil.farben = { primaer: String(f.primaer).toUpperCase(), sekundaer: String(f.sekundaer).toUpperCase() };
    }
    // Logo, das im Browser tatsächlich geladen werden konnte (Index in den geprüften Scan-Kandidaten)
    // AUFTRAG-096: Der Orchestrator verlangt http(s) — Original-URL bzw. Proxy-Link nur mit öffentlichem Ursprung, sonst null
    const idx = d.logoIndex;
    const gewaehlt =
        typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && scan.extrakt.logo_kandidaten[idx]?.gueltig
            ? { k: scan.extrakt.logo_kandidaten[idx], index: idx }
            : (gueltigeLogos(scan.extrakt.logo_kandidaten)[0] ?? null);
    profil.logo_url = logoUrlFuerAuftrag(gewaehlt?.k ?? null, gewaehlt?.index ?? 0, scan.id, d.ursprung);
    // Stimme passt immer zum Vornamen (AUFTRAG-095; auch für ältere Scans ohne Feld)
    profil.stimme = stimmeFuer(profil.assistent_name);
    return profil;
}
