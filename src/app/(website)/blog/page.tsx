import { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, ArrowRight, Clock, Tag } from 'lucide-react';
import { AnimatedSection, StaggerContainer, StaggerItem } from '@/components/ui/AnimatedSection';
import { getAllBlogPosts } from '@/lib/blog';
import {
    generateBlogSchema,
    generateItemListSchema,
    generateBreadcrumbListSchema,
    generateWebPageSchema,
} from '@/lib/seo/schema';
import { BASE_URL } from '@/lib/constants';

export const metadata: Metadata = {
    title: 'Blog | IT-Wissen & Neuigkeiten',
    description: 'Aktuelle Artikel zu IT-Themen, Tipps für KMU und Neuigkeiten von InfraOne IT Solutions.',
    keywords: ['IT Blog', 'IT Wissen', 'IT Tipps KMU', 'InfraOne News'],
    alternates: {
        canonical: 'https://infraone.ch/blog',
    },
    ...seitenOg({ pfad: '/blog', titel: vorlagenTitel('Blog | IT-Wissen & Neuigkeiten'), beschreibung: 'Aktuelle Artikel zu IT-Themen, Tipps für KMU und Neuigkeiten von InfraOne IT Solutions.' }),
};

export default async function BlogPage() {
    // Lädt alle Posts (statisch + Keystatic), bereits sortiert nach Datum
    const sortedPosts = await getAllBlogPosts();

    // 1. Blog Schema
    const blogSchema = generateBlogSchema();

    // 2. ItemList Schema (alle Artikel)
    const articleTitles = sortedPosts.map(post => post.title);
    const itemListSchema = generateItemListSchema(
        articleTitles,
        'InfraOne IT Solutions Blog-Artikel'
    );

    // 3. Breadcrumb Schema
    const breadcrumbSchema = generateBreadcrumbListSchema([
        { name: 'Home', url: BASE_URL },
        { name: 'Blog', url: `${BASE_URL}/blog` },
    ]);

    // 4. WebPage Schema
    const webPageSchema = generateWebPageSchema(
        `${BASE_URL}/blog`,
        'Blog - InfraOne IT Solutions',
        'Aktuelle Artikel zu IT-Themen, Tipps für KMU und Neuigkeiten.'
    );

    return (
        <>
            {/* 1. Blog Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
            />

            {/* 2. ItemList Schema (alle Artikel) */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
            />

            {/* 3. Breadcrumb Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            {/* 4. WebPage Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
            />

            {/* Hero */}
            <section className="py-16 lg:py-24 bg-gradient-to-br from-background via-background to-surface max-md:py-10">
                <div className="container mx-auto px-4 text-center">
                    <AnimatedSection animation="slideUp">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-text-primary mb-4">
                            <span className="gradient-text">Blog</span>
                        </h1>
                        <p className="text-xl text-text-secondary max-w-2xl mx-auto max-md:text-lg">
                            IT-Wissen, Praxistipps und Neuigkeiten von InfraOne
                        </p>
                    </AnimatedSection>
                </div>
            </section>

            {/* Blog Posts Grid. [11.12.2026] S2027-D Handy-Ansicht (Los 5): unter 768 px kompakte Karten (Vorschaubild
                klein rechts neben Thema und Titel, Titel ungekürzt, Auszug und Angaben darunter). Alle Beiträge bleiben
                sichtbar, ab 768 px unverändert (alle Klassen dafür max-md:). */}
            <section className="py-16 lg:py-24 bg-surface max-md:py-10">
                <div className="container mx-auto px-4">
                    <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-md:gap-4" staggerDelay={0.1}>
                        {sortedPosts.map((post) => (
                            <StaggerItem key={post.slug}>
                                <Link href={`/blog/${post.slug}`} className="block h-full">
                                    <article className="group h-full flex flex-col rounded-2xl bg-card border border-border overflow-hidden hover:border-primary hover:shadow-xl transition-all duration-150 max-md:grid max-md:grid-cols-[minmax(0,1fr)_5.5rem] max-md:content-start max-md:gap-x-3.5 max-md:p-4">
                                        {post.featuredImage && (
                                            <div className="relative aspect-[16/9] overflow-hidden max-md:col-start-2 max-md:row-span-2 max-md:row-start-1 max-md:aspect-square max-md:self-start max-md:rounded-lg">
                                                <Image
                                                    src={post.featuredImage}
                                                    alt={post.title}
                                                    fill
                                                    className="object-cover"
                                                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                />
                                            </div>
                                        )}
                                        <div className="flex flex-col flex-grow p-6 max-md:contents">
                                        <div className="mb-4 max-md:col-start-1 max-md:row-start-1 max-md:mb-2">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full">
                                                <Tag className="w-3 h-3" />
                                                {post.category}
                                            </span>
                                        </div>
                                        <h2 className="text-xl font-bold text-text-primary mb-3 group-hover:text-primary transition-colors line-clamp-2 max-md:col-start-1 max-md:row-start-2 max-md:mb-0 max-md:text-[1.0625rem] max-md:leading-snug max-md:line-clamp-none">
                                            {post.title}
                                        </h2>
                                        <p className="text-text-secondary text-sm mb-6 line-clamp-3 flex-grow max-md:col-span-2 max-md:mt-2.5 max-md:mb-3">
                                            {post.excerpt}
                                        </p>
                                        <div className="flex items-center justify-between text-xs text-text-secondary pt-4 border-t border-border/50 max-md:col-span-2 max-md:pt-3">
                                            <div className="flex items-center gap-4">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {new Date(post.date).toLocaleDateString('de-CH', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                    })}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-3.5 h-3.5" />
                                                    {post.readingTime}
                                                </span>
                                            </div>
                                            <span className="flex items-center gap-1 text-primary font-medium opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-150">
                                                Lesen
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </span>
                                        </div>
                                        </div>
                                    </article>
                                </Link>
                            </StaggerItem>
                        ))}
                    </StaggerContainer>
                </div>
            </section>
        </>
    );
}
