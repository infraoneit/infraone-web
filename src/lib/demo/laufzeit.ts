/**
 * Laufzeit-Erkennung ohne Abhängigkeiten (OneCall-Demo, Turnstile/Scan-Bindung).
 *
 * Dasselbe Kriterium wie `aufNetlify()` in limits.ts, aber ohne den Import des Speichers — so bleiben
 * `api.ts`, `turnstile.ts` und `scanbindung.ts` leicht und offline testbar.
 */

/** Läuft der Code auf Netlify (Build oder Function)? Im Zweifel: ja. */
export function aufNetlifyLaufzeit(env: NodeJS.ProcessEnv = process.env): boolean {
    const g = globalThis as { netlifyBlobsContext?: unknown };
    return !!(env.NETLIFY || env.SITE_ID || env.NETLIFY_BLOBS_CONTEXT || env.AWS_LAMBDA_FUNCTION_NAME || g.netlifyBlobsContext);
}
