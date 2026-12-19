import type { Metadata } from 'next';
import { Bus, Info, MapPin, Plane, TrainFront, UtensilsCrossed } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { serverApi } from '@/lib/server-api';
import { localized } from '@/lib/utils';
import type { PublicSettings } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('temple'),
    alternates: {
      canonical: `/${locale}/trimbakeshwar-temple`,
      languages: { en: '/en/trimbakeshwar-temple', hi: '/hi/trimbakeshwar-temple' },
    },
  };
}

export default async function TempleGuidePage({ params }: Props) {
  const { locale } = await params;
  const [t, tn, tm, settings] = await Promise.all([
    getTranslations('temple'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApi<PublicSettings>('/settings/public'),
  ]);
  const mapsUrl = settings?.business.mapsUrl;

  const travel = [
    { key: 'air', Icon: Plane, title: 'Air' },
    { key: 'rail', Icon: TrainFront, title: 'Rail' },
    { key: 'road', Icon: Bus, title: 'Road' },
  ] as const;

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('temple') }]}
      />

      <section className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_320px] lg:py-14">
        <div className="prose-sacred min-w-0 max-w-3xl">
          <h2>{t('about')}</h2>
          <p>{t('intro')}</p>

          <h2>{t('history')}</h2>
          <p>{t('historyBody')}</p>

          <h2>{t('location')}</h2>
          <p>{t('locationBody')}</p>

          <h2>{t('howToReach')}</h2>
          <div className="not-prose grid gap-4 sm:grid-cols-3">
            {travel.map(({ key, Icon, title }) => (
              <div key={key} className="rounded-lg border bg-card p-4">
                <p className="flex items-center gap-2 font-medium">
                  <Icon className="h-4 w-4 text-gold" /> {title}
                </p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{t(key)}</p>
              </div>
            ))}
          </div>

          <h2>{t('nearby')}</h2>
          <p>{t('nearby')}</p>

          <h2>{t('stay')}</h2>
          <p>{t('stayBody')}</p>

          <h2>{t('dressCode')}</h2>
          <p>{t('etiquetteBody')}</p>

          <div className="not-prose mt-8 flex items-start gap-2 rounded-lg border border-gold/35 bg-gold/5 p-4 text-xs leading-5 text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            {t('verifyNote')}
          </div>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
          <div className="rounded-lg border border-gold/35 bg-card p-5">
            <p className="flex items-center gap-2 font-serif text-lg font-semibold">
              <MapPin className="h-4 w-4 text-gold" /> {t('location')}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Trimbakeshwar, Nashik, Maharashtra, India</p>
            {mapsUrl ? (
              <Button asChild variant="outline" size="sm" className="mt-4 w-full">
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                  Google Maps
                </a>
              </Button>
            ) : (
              <div className="mt-4 flex aspect-video items-center justify-center rounded-md border border-dashed border-gold/35 bg-surface/60 p-4 text-center text-[11px] leading-5 text-muted-foreground">
                {t('mapPlaceholder')}
              </div>
            )}
          </div>

          <div className="rounded-lg border bg-card p-5">
            <p className="flex items-center gap-2 font-serif text-lg font-semibold">
              <UtensilsCrossed className="h-4 w-4 text-gold" /> {t('stay')}
            </p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{t('stayBody')}</p>
          </div>
        </aside>
      </section>
    </>
  );
}
