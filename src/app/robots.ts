import { MetadataRoute } from 'next';
import { BASE_URL } from '@/lib/constants';

/**
 * robots.ts
 *
 * Steuert das Crawling-Verhalten fuer Suchmaschinen und AI-Crawler.
 * AI-Crawler (GPTBot, ClaudeBot, etc.) sind explizit erlaubt, damit
 * InfraOne in ChatGPT, Claude, Perplexity und Google's AI-Overviews
 * gefunden wird.
 *
 * [11.12.2026] S2027 (Sitzung A): ergänzt um die von den Anbietern dokumentierten Abruf- und Such-Crawler
 * Claude-User und Claude-SearchBot (support.claude.com, Artikel 8896518) sowie Perplexity-User
 * (docs.perplexity.ai/guides/bots). Bestehende Einträge bleiben unverändert.
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            // Standard fuer alle Crawler
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/api/', '/keystatic/'],
            },
            // OpenAI / ChatGPT
            { userAgent: 'GPTBot', allow: '/' },
            { userAgent: 'ChatGPT-User', allow: '/' },
            { userAgent: 'OAI-SearchBot', allow: '/' },
            // Anthropic / Claude
            { userAgent: 'ClaudeBot', allow: '/' },
            { userAgent: 'Claude-Web', allow: '/' },
            { userAgent: 'anthropic-ai', allow: '/' },
            { userAgent: 'Claude-User', allow: '/' },
            { userAgent: 'Claude-SearchBot', allow: '/' },
            // Google Generative AI (Bard / Gemini, separat von Googlebot)
            { userAgent: 'Google-Extended', allow: '/' },
            // Common Crawl (fuettert viele AI-Modelle)
            { userAgent: 'CCBot', allow: '/' },
            // Perplexity
            { userAgent: 'PerplexityBot', allow: '/' },
            { userAgent: 'Perplexity-User', allow: '/' },
            // Apple Intelligence
            { userAgent: 'Applebot-Extended', allow: '/' },
            // Bytedance / TikTok
            { userAgent: 'Bytespider', allow: '/' },
            // Mistral AI
            { userAgent: 'MistralAI-User', allow: '/' },
        ],
        sitemap: `${BASE_URL}/sitemap.xml`,
        host: BASE_URL,
    };
}
