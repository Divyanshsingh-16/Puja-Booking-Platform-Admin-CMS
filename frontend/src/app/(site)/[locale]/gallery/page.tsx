import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PageHero } from '@/components/common/page-hero';
import { ErrorState } from '@/components/common/error-state';
import { GalleryGrid } from '@/components/public/gallery-grid';
import { serverApiList } from '@/lib/server-api';
import type { GalleryItem } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('gallery'),
    alternates: { canonical: `/${locale}/gallery`, languages: { en: '/en/gallery', hi: '/hi/gallery' } },
  };
}

export default async function GalleryPage({ params }: Props) {
  const { locale } = await params;
  const [t, tc, tn, tm, gallery] = await Promise.all([
    getTranslations('gallery'),
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApiList<GalleryItem>('/gallery?limit=48'),
  ]);

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('gallery') }]}
      />
      <section className="container-page py-10 lg:py-14">
        {gallery === null ? (
          <ErrorState title={tc('error')} description={tc('errorHint')} />
        ) : (
          <GalleryGrid
            items={gallery.items}
            locale={locale}
            labels={{
              all: tc('all'),
              photos: t('photos'),
              videos: t('videos'),
              empty: t('empty'),
              categories: {
                puja: t('categories.puja'),
                temple: t('categories.temple'),
                pandit: t('categories.pandit'),
                videos: t('categories.videos'),
                other: t('categories.other'),
              },
            }}
          />
        )}
      </section>
    </>
  );
}
