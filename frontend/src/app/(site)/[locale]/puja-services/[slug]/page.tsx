import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  ListChecks,
  MessageCircle,
  Package,
  Sparkles,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Breadcrumb } from '@/components/common/breadcrumb';
import { FAQAccordion } from '@/components/public/faq-accordion';
import { JsonLd } from '@/components/common/json-ld';
import { PujaCard } from '@/components/public/puja-card';
import { StickyBookingBar } from '@/components/public/sticky-booking-bar';
import { serverApi, serverApiList } from '@/lib/server-api';
import { breadcrumbJsonLd } from '@/lib/seo';
import { formatCurrency, localized } from '@/lib/utils';
import { siteConfig } from '@/config/site';
import type { Puja, PublicSettings } from '@/types/api';

type Props = { params: Promise<{ locale: string; slug: string }> };

async function getPuja(slug: string): Promise<Puja | null> {
  return serverApi<Puja>(`/pujas/${encodeURIComponent(slug)}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const puja = await getPuja(slug);
  if (!puja) return {};
  const name = localized(puja.name, locale);
  const description = localized(puja.shortDescription, locale);
  return {
    title: puja.seo?.title || name,
    description: puja.seo?.description || description,
    alternates: {
      canonical: `/${locale}/puja-services/${puja.slug}`,
      languages: { en: `/en/puja-services/${puja.slug}`, hi: `/hi/puja-services/${puja.slug}` },
    },
    openGraph: {
      title: name,
      description,
      ...(puja.featuredImage?.url ? { images: [puja.featuredImage.url] } : {}),
    },
  };
}

export default async function PujaDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  const puja = await getPuja(slug);
  if (!puja) notFound();

  const category = typeof puja.category === 'object' ? puja.category : null;
  const [t, tc, tp, tb, settings, related] = await Promise.all([
    getTranslations('pujas'),
    getTranslations('common'),
    getTranslations('meta'),
    getTranslations('booking'),
    serverApi<PublicSettings>('/settings/public'),
    category
      ? serverApiList<Puja>(`/pujas?category=${category.slug}&limit=3`)
      : Promise.resolve(null),
  ]);

  const name = localized(puja.name, locale);
  const shortDescription = localized(puja.shortDescription, locale);
  const description = localized(puja.description, locale);
  const significance = localized(puja.significance, locale);
  const preparation = localized(puja.preparation, locale);
  const whatsapp = settings?.business.whatsapp ?? siteConfig.contact.whatsapp;
  const relatedItems = (related?.items ?? []).filter((item) => item.slug !== puja.slug).slice(0, 3);
  const crumbs = [
    { label: tp('siteName'), href: '/' },
    { label: t('title'), href: '/puja-services' },
    { label: name },
  ];

  const sections = [
    { key: 'purpose', title: t('purpose'), body: significance },
    { key: 'description', title: t('aboutPuja'), body: description },
    { key: 'preparation', title: t('preparation'), body: preparation },
  ].filter((section) => section.body);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000')} />

      <section className="relative overflow-hidden border-b border-gold/20 bg-surface">
        <div className="pointer-events-none absolute inset-0 mandala-bg opacity-60" aria-hidden />
        <div className="container-page relative py-10 lg:py-14">
          <Breadcrumb items={crumbs} />
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              {category ? <Badge variant="gold">{localized(category.name, locale)}</Badge> : null}
              <h1 className="mt-3 text-balance text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">{name}</h1>
              <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted-foreground">{shortDescription}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gold" />
                  {tc.raw('duration').replace('{count}', String(puja.durationMinutes))}
                </span>
                <span className="inline-flex items-center gap-2 font-medium text-foreground">
                  <Sparkles className="h-4 w-4 text-gold" />
                  {puja.priceOnRequest || puja.price === 0 ? tc('priceOnRequest') : formatCurrency(puja.price)}
                </span>
              </div>
            </div>
            <div className="temple-frame relative aspect-[16/11] overflow-hidden rounded-sm bg-background">
              {puja.featuredImage?.url ? (
                <Image
                  src={puja.featuredImage.url}
                  alt={localized(puja.featuredImage.alt, locale) || name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full items-center justify-center mandala-bg bg-gradient-to-br from-surface to-secondary/70">
                  <Flame className="h-14 w-14 text-gold/70" strokeWidth={1} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_340px] lg:py-14">
        <div className="min-w-0 space-y-10">
          {sections.map((section) => (
            <div key={section.key}>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
                <span className="h-1.5 w-1.5 rotate-45 border border-gold bg-gold/40" aria-hidden />
                {section.title}
              </h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-foreground/85">{section.body}</p>
            </div>
          ))}

          {puja.benefits && puja.benefits.some((item) => localized(item, locale)) ? (
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
                <span className="h-1.5 w-1.5 rotate-45 border border-gold bg-gold/40" aria-hidden />
                {t('benefits')}
              </h2>
              <ul className="mt-3 space-y-2.5">
                {puja.benefits.map(
                  (item, index) =>
                    localized(item, locale) && (
                      <li key={index} className="flex items-start gap-3 text-sm leading-6 text-foreground/85">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-gold" />
                        {localized(item, locale)}
                      </li>
                    ),
                )}
              </ul>
              <p className="mt-3 rounded-md border border-gold/30 bg-gold/5 px-3 py-2 text-xs leading-5 text-muted-foreground">
                {t('benefitsNote')}
              </p>
            </div>
          ) : null}

          {puja.vidhi && puja.vidhi.length > 0 ? (
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
                <ListChecks className="h-5 w-5 text-gold" /> {t('vidhi')}
              </h2>
              <ol className="mt-3 space-y-3">
                {puja.vidhi.map((item, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm leading-6 text-foreground/85">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/40 text-xs text-gold">
                      {index + 1}
                    </span>
                    {localized(item, locale)}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {puja.samagri && puja.samagri.length > 0 ? (
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
                <Package className="h-5 w-5 text-gold" /> {t('samagri')}
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {puja.samagri.map(
                  (item, index) =>
                    localized(item, locale) && (
                      <li key={index} className="flex items-start gap-2.5 rounded-md border bg-card px-3 py-2 text-sm">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                        {localized(item, locale)}
                      </li>
                    ),
                )}
              </ul>
            </div>
          ) : null}

          {puja.faqs && puja.faqs.length > 0 ? (
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold">
                <HelpCircle className="h-5 w-5 text-gold" /> {t('faqs')}
              </h2>
              <FAQAccordion
                className="mt-3"
                items={puja.faqs.map((faq, index) => ({
                  id: `faq-${index}`,
                  question: localized(faq.question, locale),
                  answer: localized(faq.answer, locale),
                }))}
              />
            </div>
          ) : null}
        </div>

        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="rounded-lg border border-gold/35 bg-card p-6 shadow-sm">
            <p className="eyebrow">{t('bookNow')}</p>
            <p className="mt-2 font-serif text-3xl font-semibold text-primary">
              {puja.priceOnRequest || puja.price === 0 ? tc('priceOnRequest') : formatCurrency(puja.price)}
            </p>
            {puja.advanceAmount > 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {tb('advance')}: {formatCurrency(puja.advanceAmount)}
              </p>
            ) : null}
            <div className="mt-5 space-y-2.5 text-xs text-muted-foreground">
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-gold" /> {tc.raw('duration').replace('{count}', String(puja.durationMinutes))}
              </p>
              <p className="flex items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5 text-gold" /> {t('availableDates')}
              </p>
            </div>
            <Button asChild className="mt-6 w-full">
              <Link href={`/book-puja?puja=${puja.slug}`}>{t('bookNow')}</Link>
            </Button>
            {whatsapp ? (
              <Button asChild variant="outline" className="mt-2 w-full">
                <a
                  href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" /> {tc('whatsapp')}
                </a>
              </Button>
            ) : (
              <Button asChild variant="outline" className="mt-2 w-full">
                <Link href="/contact-us">{tc('email')}</Link>
              </Button>
            )}
            <p className="mt-4 border-t pt-4 text-[11px] leading-5 text-muted-foreground">
              {tc('sampleContent')}: {t('benefitsNote')}
            </p>
          </div>
        </aside>
      </section>

      {relatedItems.length > 0 ? (
        <section className="border-t border-gold/20 bg-surface">
          <div className="container-page py-12">
            <h2 className="font-serif text-2xl font-semibold">{t('related')}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedItems.map((item) => (
                <PujaCard
                  key={item._id}
                  puja={item}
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
          </div>
        </section>
      ) : null}

      <StickyBookingBar
        price={puja.price}
        priceOnRequest={puja.priceOnRequest}
        priceOnRequestLabel={tc('priceOnRequest')}
        bookLabel={t('bookNow')}
        bookHref={`/book-puja?puja=${puja.slug}`}
        pujaName={name}
      />
      <div className="h-16 lg:hidden" aria-hidden />
    </>
  );
}
