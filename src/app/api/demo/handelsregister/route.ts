/**
 * POST /api/demo/handelsregister — ABGESCHALTET.
 *
 * Die öffentliche OneCall-Demo prüft keine Handelsregister-Einträge mehr (kein Zefix, keine UID). Der frühere
 * Abgleich (AUFTRAG-109/111) ist entfernt: Die Route antwortet immer 410 und ruft nichts auf. Die
 * allgemeinen Hilfsdateien (lib/demo/handelsregister*.ts, zefix.ts) bleiben unverändert im Repository,
 * werden hier aber nicht mehr verwendet. Ersatz: Cloudflare Turnstile + Scan-Bindung (scan, anruf).
 */
import { antwort, MELDUNG } from '@/lib/demo/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
    return antwort({ fehler: MELDUNG.handelsregisterEntfernt, code: 'handelsregister_entfernt' }, 410);
}
