import type { Metadata } from 'next';
import { Search, SlidersHorizontal } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { Pagination } from '@/components/common/pagination';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PujaCard } from '@/components/public/puja-card';
import { serverApiList } from '@/lib/server-api';
import { buildQuery, cn } from '@/lib/utils';
import type { Puja, PujaCategory } from '@/types/api';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ search?: string; category?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('pujas'),
    description: t('defaultDescription'),
    alternates: { canonical: `/${locale}/puja-services`, languages: { en: '/en/puja-services', hi: '/hi/puja-services' } },
  };
}

export default async function PujaServicesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const page = Number(query.page ?? '1') || 1;
  const [t, tc, tp, tm] = await Promise.all([
    getTranslations('pujas'),
    getTranslations('common'),
    getTranslations('meta'),
    getTranslations('nav'),
  ]);

  const [categories, pujas] = await Promise.all([
    serverApiList<PujaCategory>('/puja-categories'),
    serverApiList<Puja>(
      `/pujas${buildQuery({ search: query.search, category: query.category, page, limit: 9, sort: 'order' })}`,
    ),
  ]);

  const categoryItems = categories?.items ?? [];
  const items = pujas?.items ?? [];
  const meta = pujas?.meta;

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[
          { label: tm('home'), href: '/' },
          { label: tp('title') },
        ]}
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
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5" /> {t('allCategories')}
            </span>
            <Link
              href={`/puja-services${buildQuery({ search: query.search })}`}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                !query.category ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-gold hover:text-primary',
              )}
            >
              {tc('all')}
            </Link>
            {categoryItems.map((category) => (
              <Link
                key={category._id}
                href={`/puja-services${buildQuery({ search: query.search, category: category.slug })}`}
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
          {pujas === null ? (
            <ErrorState title={tc('error')} description={tc('errorHint')} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Search}
              title={t('noPujas')}
              action={
                <Button asChild variant="outline">
                  <Link href="/contact-us">{tc('whatsapp')}</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((puja) => (
                  <PujaCard
                    key={puja._id}
                    puja={puja}
                    locale={locale}
                    labels={{
                      book: t('bookNow'),
                      view: tc('viewDetails'),
                      priceOnRequest: tc('priceOnRequest'),
                      duration: tc.raw('duration'),
                    }}
                  />
                ))}
              </div>
              <Pagination
                page={meta?.page ?? page}
                totalPages={meta?.totalPages ?? 1}
                total={meta?.total}
                basePath="/puja-services"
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
