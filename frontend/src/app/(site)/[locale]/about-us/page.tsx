import type { Metadata } from 'next';
import { BadgeCheck, Flame, Info, MessageCircle, Video } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { EmptyState } from '@/components/common/empty-state';
import { serverApi, serverApiList } from '@/lib/server-api';
import { localized } from '@/lib/utils';
import type { PujaCategory, PublicSettings } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('about'),
    alternates: { canonical: `/${locale}/about-us`, languages: { en: '/en/about-us', hi: '/hi/about-us' } },
  };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  const [t, tc, tn, tm, settings, categories] = await Promise.all([
    getTranslations('about'),
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApi<PublicSettings>('/settings/public'),
    serverApiList<PujaCategory>('/puja-categories'),
  ]);
  const whatsapp = settings?.business.whatsapp ?? '';

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('about') }]}
      />

      <section className="container-page grid gap-10 py-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-14">
        <div>
          <div className="temple-frame relative aspect-[4/5] overflow-hidden rounded-sm bg-background">
            <div className="flex h-full flex-col items-center justify-center gap-4 mandala-bg p-8 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-gold/50 bg-background/80">
                <Flame className="h-11 w-11 text-primary" strokeWidth={1.1} />
              </div>
              <p className="font-serif text-2xl font-semibold">पंडित जी</p>
              <Badge variant="gold">{tc('sampleContent')}</Badge>
              <p className="max-w-[16rem] text-xs leading-5 text-muted-foreground">{t('galleryPlaceholder')}</p>
            </div>
            <span className="temple-corner temple-corner-tl" aria-hidden />
            <span className="temple-corner temple-corner-tr" aria-hidden />
            <span className="temple-corner temple-corner-bl" aria-hidden />
            <span className="temple-corner temple-corner-br" aria-hidden />
          </div>
        </div>

        <div className="max-w-2xl">
          <p className="eyebrow">{t('title')}</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">{t('profileTitle')}</h2>
          <div className="mt-5 space-y-4 text-[15px] leading-7 text-muted-foreground">
            {t.raw('bio').map((paragraph: string, index: number) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-7 rounded-lg border border-gold/35 bg-surface p-5">
            <p className="flex items-center gap-2 font-medium">
              <Info className="h-4 w-4 text-gold" /> {t('pendingTitle')}
            </p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('pendingBody')}</p>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/contact-us">
                <MessageCircle className="h-4 w-4" /> {t('contactCta')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/puja-services">{tc('viewAll')}</Link>
            </Button>
            {whatsapp ? (
              <Button asChild variant="outline">
                <a href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer">
                  {tc('whatsapp')}
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="border-y border-gold/20 bg-surface">
        <div className="container-page py-12 lg:py-16">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">{t('specializationsTitle')}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(categories?.items ?? []).slice(0, 8).map((category) => (
              <Link
                key={category._id}
                href={`/puja-services?category=${category.slug}`}
                className="group rounded-lg border bg-card p-5 transition hover:-translate-y-1 hover:border-gold/50 hover:shadow-md"
              >
                <Flame className="h-5 w-5 text-gold" />
                <p className="mt-3 font-serif text-lg font-medium group-hover:text-primary">
                  {localized(category.name, locale)}
                </p>
              </Link>
            ))}
          </div>
          {categories && categories.items.length === 0 ? (
            <EmptyState className="mt-6" icon={Flame} title={tc('empty')} description={tc('emptyHint')} />
          ) : null}
        </div>
      </section>

      <section className="container-page py-12">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border bg-card p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <Video className="h-5 w-5 text-gold" /> {t('videoTitle')}
            </h2>
            <div className="mt-4 flex aspect-video items-center justify-center rounded-md border border-dashed border-gold/35 bg-surface/60">
              <p className="max-w-[18rem] px-4 text-center text-xs leading-5 text-muted-foreground">{t('videoPlaceholder')}</p>
            </div>
          </div>
          <div className="rounded-lg border bg-card p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <BadgeCheck className="h-5 w-5 text-gold" /> {t('galleryTitle')}
            </h2>
            <div className="mt-4 grid aspect-video grid-cols-3 gap-2 rounded-md border border-dashed border-gold/35 bg-surface/60 p-3">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex items-center justify-center rounded-sm bg-background/60">
                  <Flame className="h-5 w-5 text-gold/50" />
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t('galleryPlaceholder')}</p>
          </div>
        </div>
      </section>
    </>
  );
}
