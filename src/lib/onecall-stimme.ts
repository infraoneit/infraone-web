/**
 * Schalter «Im Browser sprechen» (reine Logik, offline testbar: scripts/onecall-selfservice-test.mjs).
 *
 * Solange der Sprachdienst nicht bereitsteht, bleibt
 * NEXT_PUBLIC_ONECALL_BROWSER_STIMME leer: Die Demo bietet dann nur den Testanruf an, die Route /api/demo/stimme antwortet
 * mit 404 und die Datenschutzerklärung nennt das Browser-Gespräch nicht. Nur der Wert '1' schaltet ein; Next setzt den
 * Ausdruck beim Bauen fest ein (Server und Browser gleich).
 */
import { ONECALL_HOST } from './onecall-adressen';

export const BROWSER_STIMME_AKTIV: boolean = process.env.NEXT_PUBLIC_ONECALL_BROWSER_STIMME === '1';

/** Feste Adresse des Dienstes; dieselbe steht in der CSP (next.config.ts, connect-src) */
export const STIMME_URL = `wss://${ONECALL_HOST}/konto/stimme`;
