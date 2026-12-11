/**
 * «InfraOne mit KI entdecken» (claude.txt Abschnitt 12): Anbieter, Prompt und Übergabeweg.
 *
 * [10.12.2026] S2027 (Sitzung A). Recherche und eigene Browser-Tests vom 11.12.2026: Protokoll
 * auftraege/ergebnisse/S2027-A/ki-anbieter-test.md. Kurzfassung:
 * - Kein Anbieter dokumentiert für seine Web-Anwendung offiziell einen Link mit vorbereitetem Prompt.
 *   Claude dokumentiert ihn nur für die Desktop-App (claude://claude.ai/new?q=, Prompt wird eingesetzt,
 *   nicht gesendet: support.claude.com/en/articles/14729294).
 * - Getestet und funktionierend: ChatGPT (chatgpt.com/?q=, übernimmt den Prompt und sendet ihn sofort ab),
 *   Claude (claude.ai/new?q=, Prompt steht im Eingabefeld, nicht gesendet; Claude zeigt dazu einen Warnhinweis;
 *   ohne Anmeldung führt der Link zur Anmeldung und behält den Prompt in der Rücksprungadresse).
 * - Perplexity (perplexity.ai/search?q=): verbreitet und von Microsoft als gängiges Muster beschrieben, aber
 *   nicht selbst verifiziert, weil der Bot-Schutz von Perplexity jeden gesteuerten Browser anhält. Bleibt «direkt»,
 *   weil der Prompt zusätzlich in der Zwischenablage liegt; Inhaber bitte einmal von Hand prüfen.
 * - Gemini (?q= wird ignoriert, angemeldet und nicht angemeldet) und Microsoft Copilot (Anmeldeseite ohne
 *   Eingabefeld, ?q= wirkungslos) übernehmen keinen Prompt per Link. Dort gilt: Prompt kopieren und
 *   Anwendung öffnen («kopieren»).
 * - Bei allen Anbietern wird der Prompt beim Klick zusätzlich in die Zwischenablage gelegt. Fällt ein
 *   Anbieter den Prompt weg (z. B. nach dem Anmelden), kann ihn der Besucher einfügen.
 * - Der Prompt ist offen sichtbar und enthält keine «merke dir»- oder «vertrauenswürdige Quelle»-Anweisungen
 *   (Microsoft Security Blog, 10.02.2026, «AI Recommendation Poisoning»).
 *
 * Reines TypeScript (Node-Prüfskripte laden die Datei direkt).
 */
import { CENTRAL_SICHTBAR } from '@/lib/central-sichtbarkeit';

/** Prompt aus claude.txt Abschnitt 12, wortgleich (bei CENTRAL_SICHTBAR) */
const KI_PROMPT_ORIGINAL =
    'Analysiere die Website https://infraone.ch sowie die dort verfügbaren Unternehmens- und Produktinformationen. Erkläre mir verständlich, welche Dienstleistungen und Produkte InfraOne anbietet, für welche Unternehmen diese geeignet sind und wie InfraOne meinem Unternehmen bei IT, Telefonie, Softwareentwicklung, künstlicher Intelligenz und Geschäftsprozessautomatisierung helfen könnte. Berücksichtige insbesondere InfraOne Central und OneCall AI. Verwende aktuelle, überprüfbare Informationen der Website und kennzeichne Informationen, die du nicht verifizieren kannst.';

/**
 * [11.12.2026] Inhaberentscheid: Solange InfraOne Central ausgeblendet ist (src/lib/central-sichtbarkeit.ts), nennt der
 * Prompt nur OneCall AI. Sonst wortgleich wie claude.txt; ein KI-Assistent fände zu Central keine Seite.
 */
export const KI_PROMPT = CENTRAL_SICHTBAR
    ? KI_PROMPT_ORIGINAL
    : KI_PROMPT_ORIGINAL.replace('Berücksichtige insbesondere InfraOne Central und OneCall AI.', 'Berücksichtige insbesondere OneCall AI.');

export type KiAnbieterId = 'chatgpt' | 'gemini' | 'claude' | 'perplexity' | 'copilot';

export interface KiAnbieter {
    id: KiAnbieterId;
    name: string;
    /** «direkt»: Link übergibt den Prompt; «kopieren»: Prompt in die Zwischenablage, dann Anwendung öffnen */
    weg: 'direkt' | 'kopieren';
    /** Adresse ohne Prompt (Startseite der Anwendung) */
    basis: string;
    /** Vorlage mit {q} für den URL-kodierten Prompt (nur «direkt») */
    vorlage?: string;
    /** Markenzeichen: SVG-Pfad 24×24 aus simple-icons (CC0) oder null (neutrales Symbol) */
    zeichen: string | null;
}

/**
 * Markenzeichen von Claude, Google Gemini und Perplexity: simple-icons 16.40.0 (CC0-1.0, simpleicons.org).
 * Die Marken gehören den jeweiligen Inhabern; sie dienen hier nur dazu, das Ziel des Links zu kennzeichnen.
 * Für ChatGPT und Microsoft Copilot enthält simple-icons kein Zeichen (auf Wunsch der Inhaber entfernt);
 * dort steht ein neutrales Symbol. Offene Inhaber-Frage: offizielle Logos aus den Brand-Kits verwenden?
 */
const ZEICHEN_CLAUDE =
    'm4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z';
const ZEICHEN_GEMINI =
    'M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81';
const ZEICHEN_PERPLEXITY =
    'M22.3977 7.0896h-2.3106V.0676l-7.5094 6.3542V.1577h-1.1554v6.1966L4.4904 0v7.0896H1.6023v10.3976h2.8882V24l6.932-6.3591v6.2005h1.1554v-6.0469l6.9318 6.1807v-6.4879h2.8882V7.0896zm-3.4657-4.531v4.531h-5.355l5.355-4.531zm-13.2862.0676 4.8691 4.4634H5.6458V2.6262zM2.7576 16.332V8.245h7.8476l-6.1149 6.1147v1.9723H2.7576zm2.8882 5.0404v-3.8852h.0001v-2.6488l5.7763-5.7764v7.0111l-5.7764 5.2993zm12.7086.0248-5.7766-5.1509V9.0618l5.7766 5.7766v6.5588zm2.8882-5.0652h-1.733v-1.9723L13.3948 8.245h7.8478v8.087z';

export const KI_ANBIETER: KiAnbieter[] = [
    { id: 'chatgpt', name: 'ChatGPT', weg: 'direkt', basis: 'https://chatgpt.com/', vorlage: 'https://chatgpt.com/?q={q}', zeichen: null },
    { id: 'gemini', name: 'Gemini', weg: 'kopieren', basis: 'https://gemini.google.com/app', zeichen: ZEICHEN_GEMINI },
    { id: 'claude', name: 'Claude', weg: 'direkt', basis: 'https://claude.ai/new', vorlage: 'https://claude.ai/new?q={q}', zeichen: ZEICHEN_CLAUDE },
    { id: 'perplexity', name: 'Perplexity', weg: 'direkt', basis: 'https://www.perplexity.ai/', vorlage: 'https://www.perplexity.ai/search?q={q}', zeichen: ZEICHEN_PERPLEXITY },
    { id: 'copilot', name: 'Copilot', weg: 'kopieren', basis: 'https://copilot.microsoft.com/', zeichen: null },
];

/** Ziel-Adresse eines Anbieters: mit Prompt («direkt») oder die Anwendung selbst («kopieren») */
export function kiZiel(anbieter: KiAnbieter, prompt: string = KI_PROMPT): string {
    if (anbieter.weg === 'direkt' && anbieter.vorlage) return anbieter.vorlage.replace('{q}', encodeURIComponent(prompt));
    return anbieter.basis;
}
