import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHero } from '@/components/common/page-hero';
import { Pagination } from '@/components/common/pagination';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { BlogCard } from '@/components/public/blog-card';
import { serverApiList } from '@/lib/server-api';
import { buildQuery, cn } from '@/lib/utils';
import type { BlogPost } from '@/types/api';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ search?: string; category?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('blog'),
    alternates: { canonical: `/${locale}/blog`, languages: { en: '/en/blog', hi: '/hi/blog' } },
  };
}

interface BlogCategory {
  _id: string;
  name: { en: string; hi: string };
  slug: string;
}

export default async function BlogPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const page = Number(query.page ?? '1') || 1;
  const [t, tc, tn, tm, categories, blogs] = await Promise.all([
    getTranslations('blog'),
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApiList<BlogCategory>('/blog-categories'),
    serverApiList<BlogPost>(
      `/blogs${buildQuery({ search: query.search, category: query.category, page, limit: 9 })}`,
    ),
  ]);

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('blog') }]}
      />
      <section className="container-page py-10 lg:py-14">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <form action="" className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="search"
              defaultValue={query.search ?? ''}
              placeholder={t('searchPlaceholder')}
              className="pl-9 pr-24"
              aria-label={tc('search')}
            />
            {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
            <Button type="submit" size="sm" className="absolute right-1 top-1/2 h-8 -translate-y-1/2">
              {tc('search')}
            </Button>
          </form>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/blog${buildQuery({ search: query.search })}`}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                !query.category ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-gold hover:text-primary',
              )}
            >
              {t('allCategories')}
            </Link>
            {(categories?.items ?? []).map((category) => (
              <Link
                key={category._id}
                href={`/blog${buildQuery({ search: query.search, category: category.slug })}`}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                  query.category === category.slug
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'hover:border-gold hover:text-primary',
                )}
              >
                {locale === 'hi' && category.name.hi ? category.name.hi : category.name.en}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-8">
          {blogs === null ? (
            <ErrorState title={tc('error')} description={tc('errorHint')} />
          ) : blogs.items.length === 0 ? (
            <EmptyState
              icon={Search}
              title={t('empty')}
              action={
                <Button asChild variant="outline">
                  <Link href="/contact-us">{tc('whatsapp')}</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {blogs.items.map((post) => (
                  <BlogCard key={post._id} post={post} locale={locale} readTimeLabel={tc.raw('readTime')} />
                ))}
              </div>
              <Pagination
                page={blogs.meta?.page ?? page}
                totalPages={blogs.meta?.totalPages ?? 1}
                total={blogs.meta?.total}
                basePath="/blog"
                searchParams={{ search: query.search, category: query.category }}
                labels={{ previous: tc('previous'), next: tc('next'), pageOf: tc.raw('pageOf') }}
              />
            </>
          )}
        </div>
      </section>
    </>
  );
}
