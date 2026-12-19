import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PageHero } from '@/components/common/page-hero';
import { PujaDatesClient } from '@/components/public/puja-dates-client';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('dates'),
    description: t('defaultDescription'),
    alternates: { canonical: `/${locale}/puja-dates`, languages: { en: '/en/puja-dates', hi: '/hi/puja-dates' } },
  };
}

export default async function PujaDatesPage({ params }: Props) {
  const { locale } = await params;
  const [t, tm, tn] = await Promise.all([
    getTranslations('dates'),
    getTranslations('meta'),
    getTranslations('nav'),
  ]);

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('dates') }]}
      />
      <PujaDatesClient locale={locale} />
    </>
  );
}
