import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { PageHero } from '@/components/common/page-hero';
import { Skeleton } from '@/components/ui/skeleton';
import { BookingWizard } from '@/components/booking/booking-wizard';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('booking'),
    alternates: { canonical: `/${locale}/book-puja`, languages: { en: '/en/book-puja', hi: '/hi/book-puja' } },
  };
}

export default async function BookPujaPage({ params }: Props) {
  const { locale } = await params;
  const [t, tn, tm] = await Promise.all([
    getTranslations('booking'),
    getTranslations('nav'),
    getTranslations('meta'),
  ]);

  return (
    <>
      <PageHero
        compact
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('booking') }]}
      />
      <Suspense
        fallback={
          <div className="container-page py-16">
            <Skeleton className="h-10 w-full max-w-xl" />
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
              <Skeleton className="h-[420px]" />
              <Skeleton className="h-[320px]" />
            </div>
          </div>
        }
      >
        <BookingWizard locale={locale} />
      </Suspense>
    </>
  );
}
