/**
 * Startseite: schlanke Zeile «Ratgeber im Blog» mit den drei neuesten Beiträgen.
 *
 * [11.12.2026] S2027 (Sitzung A). Die bisherige Blog-Vorschau (BlogPreviewSection, drei grosse Karten) entfällt auf
 * der Startseite zugunsten der klaren Reihenfolge aus claude.txt Abschnitt 6. Damit die drei neuesten Beiträge ihren
 * Link von der Startseite behalten (Vorher/Nachher-Vergleich: sonst 2 → 1 eingehende Links), stehen sie hier als
 * Textlinks. Quelle wie bisher: content/blog (getAllBlogPosts, neueste zuerst).
 */
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getAllBlogPosts } from '@/lib/blog';

export async function RatgeberSection() {
    const beitraege = (await getAllBlogPosts()).slice(0, 3);
    if (beitraege.length === 0) return null;
    return (
        <section aria-labelledby="ratgeber-titel" className="py-10 lg:py-12 bg-surface border-t border-border">
            <div className="container mx-auto px-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
                    <h2 id="ratgeber-titel" className="flex shrink-0 items-center gap-2 text-lg font-bold text-text-primary">
                        <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
                        Ratgeber im Blog
                    </h2>
                    <ul className="grid flex-1 gap-2 md:grid-cols-3 md:gap-6">
                        {beitraege.map((b) => (
                            <li key={b.slug}>
                                <Link href={`/blog/${b.slug}`} className="inline-flex min-h-11 items-center text-text-primary hover:text-primary underline-offset-4 hover:underline">
                                    {b.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Link href="/blog" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4">
                        Alle Beiträge
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
