import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { BookOpen, CalendarDays, Clock, Facebook, MessageCircle, Share2, Twitter, UserRound } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Breadcrumb } from '@/components/common/breadcrumb';
import { JsonLd } from '@/components/common/json-ld';
import { Markdown, headingId } from '@/components/common/markdown';
import { BlogCard } from '@/components/public/blog-card';
import { serverApi, serverApiList } from '@/lib/server-api';
import { articleJsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { formatDate, localized } from '@/lib/utils';
import type { BlogPost } from '@/types/api';

type Props = { params: Promise<{ locale: string; slug: string }> };

async function getPost(slug: string): Promise<BlogPost | null> {
  return serverApi<BlogPost>(`/blogs/${encodeURIComponent(slug)}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const title = localized(post.title, locale);
  const description = localized(post.excerpt, locale);
  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}/blog/${post.slug}`,
      languages: { en: `/en/blog/${post.slug}`, hi: `/hi/blog/${post.slug}` },
    },
    openGraph: {
      type: 'article',
      title,
      description,
      ...(post.featuredImage?.url ? { images: [post.featuredImage.url] } : {}),
    },
  };
}

export default async function BlogDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const [t, tc, tm, tn, related] = await Promise.all([
    getTranslations('blog'),
    getTranslations('common'),
    getTranslations('meta'),
    getTranslations('nav'),
    serverApiList<BlogPost>('/blogs?limit=4'),
  ]);

  const title = localized(post.title, locale);
  const content = localized(post.content, locale) || localized(post.content, 'en');
  const category = typeof post.category === 'object' ? post.category : null;
  const published = post.publishedAt ?? post.createdAt;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const shareUrl = `${siteUrl}/${locale}/blog/${post.slug}`;
  const headings = Array.from(content.matchAll(/^(#{2,3})\s+(.+)$/gm)).map((match) => ({
    level: match[1]?.length ?? 2,
    text: match[2] ?? '',
    id: headingId(match[2] ?? ''),
  }));
  const relatedItems = (related?.items ?? []).filter((item) => item.slug !== post.slug).slice(0, 3);
  const crumbs = [
    { label: tn('home'), href: '/' },
    { label: tm('blog'), href: '/blog' },
    { label: title },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, siteUrl)} />
      <JsonLd
        data={articleJsonLd({
          title,
          description: localized(post.excerpt, locale),
          url: shareUrl,
          publishedAt: published ?? null,
          author: post.authorName,
          image: post.featuredImage?.url,
          siteName: tm('siteName'),
        })}
      />

      <section className="relative overflow-hidden border-b border-gold/20 bg-surface">
        <div className="pointer-events-none absolute inset-0 mandala-bg opacity-60" aria-hidden />
        <div className="container-page relative py-10 lg:py-14">
          <Breadcrumb items={crumbs} />
          <div className="mx-auto mt-6 max-w-3xl text-center">
            {category ? <Badge variant="gold">{localized(category.name, locale)}</Badge> : null}
            <h1 className="mt-3 text-balance font-serif text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            {localized(post.excerpt, locale) ? (
              <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">{localized(post.excerpt, locale)}</p>
            ) : null}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-3.5 w-3.5 text-gold" /> {t('by').replace('{author}', post.authorName ?? 'Pandit Ji')}
              </span>
              {published ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-gold" /> {formatDate(published, locale)}
                </span>
              ) : null}
              {post.readingMinutes ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gold" /> {tc.raw('readTime').replace('{count}', String(post.readingMinutes))}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <article className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_280px] lg:py-14">
        <div className="min-w-0">
          {post.featuredImage?.url ? (
            <div className="relative mb-8 aspect-[16/8] overflow-hidden rounded-lg border">
              <Image
                src={post.featuredImage.url}
                alt={localized(post.featuredImage.alt, locale) || title}
                fill
                sizes="(max-width: 1024px) 100vw, 70vw"
                className="object-cover"
                priority
              />
            </div>
          ) : null}

          <Markdown content={content} className="prose-sacred max-w-none" />

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <p className="inline-flex items-center gap-2 text-sm font-medium">
              <Share2 className="h-4 w-4 text-gold" /> {tc('share')}
            </p>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">
                  <Twitter className="h-3.5 w-3.5" /> Twitter
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">
                  <Facebook className="h-3.5 w-3.5" /> Facebook
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:h-fit">
          {headings.length > 0 ? (
            <nav className="rounded-lg border bg-card p-5" aria-label={t('toc')}>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 text-gold" /> {t('toc')}
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {headings.map((heading) => (
                  <li key={`${heading.id}-${heading.text}`} className={heading.level === 3 ? 'pl-4' : ''}>
                    <a href={`#${heading.id}`} className="text-muted-foreground transition hover:text-primary">
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <div className="rounded-lg border border-gold/35 bg-primary p-5 text-primary-foreground">
            <p className="font-serif text-lg font-semibold">{t('bookingCta')}</p>
            <p className="mt-1.5 text-xs leading-5 text-primary-foreground/80">{t('bookingCtaBody')}</p>
            <Button asChild variant="gold" size="sm" className="mt-4 w-full">
              <Link href="/puja-services">{t('bookingCtaButton')}</Link>
            </Button>
          </div>
        </aside>
      </article>

      {relatedItems.length > 0 ? (
        <section className="border-t border-gold/20 bg-surface">
          <div className="container-page py-12">
            <h2 className="font-serif text-2xl font-semibold">{t('related')}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedItems.map((item) => (
                <BlogCard key={item._id} post={item} locale={locale} readTimeLabel={tc.raw('readTime')} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
