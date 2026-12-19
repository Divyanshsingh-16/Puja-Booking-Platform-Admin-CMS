import type { Metadata } from 'next';
import Image from 'next/image';
import {
  CalendarDays,
  ChevronRight,
  Flame,
  HeartHandshake,
  MapPin,
  NotebookText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { SectionHeading } from '@/components/common/section-heading';
import { EmptyState } from '@/components/common/empty-state';
import { PujaCard } from '@/components/public/puja-card';
import { MuhuratCard } from '@/components/public/muhurat-card';
import { TestimonialCard } from '@/components/public/testimonial-card';
import { BlogCard } from '@/components/public/blog-card';
import { FAQAccordion } from '@/components/public/faq-accordion';
import { serverApi, serverApiList } from '@/lib/server-api';
import { localized } from '@/lib/utils';
import type { BlogPost, CalendarDay, FAQItem, GalleryItem, Puja, PublicSettings, Testimonial } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('defaultTitle'),
    alternates: { canonical: `/${locale}`, languages: { en: '/en', hi: '/hi' } },
  };
}

async function getUpcomingMuhurats(): Promise<CalendarDay[]> {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  for (let offset = 0; offset < 3; offset += 1) {
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
    const days = await serverApi<CalendarDay[]>(
      `/calendar?year=${month.getUTCFullYear()}&month=${month.getUTCMonth() + 1}`,
    );
    const upcoming = (days ?? [])
      .filter((day) => day.bookable && new Date(day.date) >= today)
      .slice(0, 3);
    if (upcoming.length > 0) return upcoming;
  }
  return [];
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const [t, tc, tp, td, tt, tb, tf] = await Promise.all([
    getTranslations('home'),
    getTranslations('common'),
    getTranslations('pujas'),
    getTranslations('dates'),
    getTranslations('testimonials'),
    getTranslations('blog'),
    getTranslations('faqs'),
  ]);

  const [featured, muhurats, gallery, testimonials, blogs, faqs, settings] = await Promise.all([
    serverApiList<Puja>('/pujas?featured=true&limit=3&sort=order'),
    getUpcomingMuhurats(),
    serverApiList<GalleryItem>('/gallery?limit=4'),
    serverApiList<Testimonial>('/testimonials?limit=3'),
    serverApiList<BlogPost>('/blogs?limit=3'),
    serverApiList<FAQItem>('/faqs?limit=5'),
    serverApi<PublicSettings>('/settings/public'),
  ]);

  const whyItems = [
    { key: 'authentic', Icon: ShieldCheck },
    { key: 'local', Icon: MapPin },
    { key: 'clear', Icon: NotebookText },
    { key: 'support', Icon: HeartHandshake },
  ] as const;
  const processSteps = ['choose', 'date', 'details', 'confirm'] as const;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 mandala-bg opacity-80" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" aria-hidden />
        <div className="container-page relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="max-w-xl">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">
              <span className="h-px w-8 bg-gold/60" aria-hidden />
              {t('hero.eyebrow')}
            </p>
            <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
              {t('hero.title')}
            </h1>
            <p className="mt-5 max-w-lg text-pretty text-[15px] leading-7 text-muted-foreground sm:text-base">
              {t('hero.subtitle')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/book-puja">
                  <CalendarDays className="h-4 w-4" /> {t('hero.ctaBook')}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/puja-services">
                  {t('featured.eyebrow')} <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-gold" /> Trimbakeshwar
              </span>
              <span className="inline-flex items-center gap-2">
                <Flame className="h-3.5 w-3.5 text-gold" /> {t('why.eyebrow')}
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" /> {tc('verified')}
              </span>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="temple-frame relative aspect-[4/5] overflow-hidden rounded-sm bg-gradient-to-br from-secondary/80 via-background to-surface">
              <div className="absolute inset-0 mandala-bg opacity-90" aria-hidden />
              <span className="temple-corner temple-corner-tl" aria-hidden />
              <span className="temple-corner temple-corner-tr" aria-hidden />
              <span className="temple-corner temple-corner-bl" aria-hidden />
              <span className="temple-corner temple-corner-br" aria-hidden />
              <div className="relative flex h-full flex-col items-center justify-center gap-5 p-8 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border border-gold/50 bg-background/80 shadow-inner">
                  <Flame className="h-11 w-11 text-primary" strokeWidth={1.1} />
                </div>
                <div>
                  <p className="font-serif text-2xl font-semibold">पंडित जी</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-gold">Trimbakeshwar</p>
                </div>
                <p className="max-w-[16rem] text-xs leading-5 text-muted-foreground">{t('hero.placeholderNote')}</p>
              </div>
              <div className="absolute inset-x-6 bottom-5 flex items-center justify-between border-t border-gold/25 pt-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <span>Vedic rituals</span>
                <span className="h-1.5 w-1.5 rotate-45 border border-gold/60" />
                <span>Since tradition</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured pujas */}
      <section className="section-pad">
        <div className="container-page">
          <SectionHeading
            eyebrow={t('featured.eyebrow')}
            title={t('featured.title')}
            subtitle={t('featured.subtitle')}
          />
          {featured && featured.items.length > 0 ? (
            <>
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featured.items.map((puja) => (
                  <PujaCard
                    key={puja._id}
                    puja={puja}
                    locale={locale}
                    labels={{
                      book: tp('bookNow'),
                      view: tc('viewDetails'),
                      priceOnRequest: tc('priceOnRequest'),
                      duration: tc.raw('duration'),
                    }}
                  />
                ))}
              </div>
              <div className="mt-10 text-center">
                <Button asChild variant="outline">
                  <Link href="/puja-services">
                    {tc('viewAll')} <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              className="mt-10"
              icon={Flame}
              title={tc('empty')}
              description={tc('emptyHint')}
              action={
                <Button asChild variant="outline">
                  <Link href="/contact-us">{tc('whatsapp')}</Link>
                </Button>
              }
            />
          )}
        </div>
      </section>

      {/* About preview */}
      <section className="section-pad border-y border-gold/20 bg-surface">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative order-2 mx-auto w-full max-w-md lg:order-1">
            <div className="temple-frame aspect-square overflow-hidden rounded-sm bg-background">
              <div className="flex h-full items-center justify-center mandala-bg">
                <div className="text-center">
                  <p className="font-hindi-serif text-7xl text-primary/90">ॐ</p>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.3em] text-gold">Vedic tradition</p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-3 hidden max-w-[190px] rounded-md border border-gold/40 bg-background p-4 shadow-md sm:block">
              <p className="text-xs leading-5 text-muted-foreground">{t('hero.placeholderNote')}</p>
            </div>
          </div>
          <div className="order-1 max-w-xl lg:order-2">
            <SectionHeading align="left" eyebrow={t('about.eyebrow')} title={t('about.title')} />
            <p className="mt-5 text-[15px] leading-7 text-muted-foreground">{t('about.body')}</p>
            <ul className="mt-6 space-y-3 text-sm text-foreground/80">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 border border-gold bg-gold/30" />
                {t('why.items.authentic.body')}
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 border border-gold bg-gold/30" />
                {t('why.items.local.body')}
              </li>
            </ul>
            <Button asChild variant="outline" className="mt-7">
              <Link href="/about-us">
                {t('about.cta')} <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="section-pad">
        <div className="container-page">
          <SectionHeading eyebrow={t('why.eyebrow')} title={t('why.title')} />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyItems.map(({ key, Icon }) => (
              <div
                key={key}
                className="group rounded-lg border border-border/80 bg-card p-6 transition hover:-translate-y-1 hover:border-gold/50 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-surface text-gold transition group-hover:bg-gold group-hover:text-accent-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-semibold">{t(`why.items.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{t(`why.items.${key}.body`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="section-pad border-y border-gold/20 bg-surface">
        <div className="container-page">
          <SectionHeading eyebrow={t('process.eyebrow')} title={t('process.title')} />
          <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <span className="pointer-events-none absolute left-0 right-0 top-7 hidden h-px bg-gold/30 lg:block" aria-hidden />
            {processSteps.map((step, index) => (
              <li key={step} className="relative text-center">
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/50 bg-background font-serif text-xl font-semibold text-primary shadow-sm">
                  {index + 1}
                </div>
                <h3 className="mt-4 font-serif text-lg font-semibold">{t(`process.steps.${step}.title`)}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                  {t(`process.steps.${step}.body`)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Upcoming muhurat */}
      <section className="section-pad">
        <div className="container-page">
          <SectionHeading eyebrow={t('upcoming.eyebrow')} title={t('upcoming.title')} subtitle={t('upcoming.subtitle')} />
          {muhurats.length > 0 ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {muhurats.map((day) => (
                <MuhuratCard
                  key={day.id}
                  day={day}
                  locale={locale}
                  labels={{
                    remaining: td.raw('remaining'),
                    book: td('bookDate'),
                    special: td('special'),
                    available: td('available'),
                    fullyBooked: td('fullyBooked'),
                    unavailable: td('unavailable'),
                  }}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              className="mt-10"
              icon={CalendarDays}
              title={td('noDates')}
              description={td('noDatesHint')}
              action={
                <Button asChild variant="outline">
                  <Link href="/contact-us">{tc('whatsapp')}</Link>
                </Button>
              }
            />
          )}
          <div className="mt-10 text-center">
            <Button asChild variant="outline">
              <Link href="/puja-dates">
                {t('upcoming.cta')} <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Gallery preview */}
      <section className="section-pad border-y border-gold/20 bg-surface">
        <div className="container-page">
          <SectionHeading eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
          {gallery && gallery.items.length > 0 ? (
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {gallery.items.map((item) => (
                <Link
                  key={item._id}
                  href="/gallery"
                  className="group relative aspect-square overflow-hidden rounded-md border bg-background"
                >
                  {item.type === 'image' ? (
                    <Image
                      src={item.media.url}
                      alt={localized(item.title, locale)}
                      fill
                      sizes="(max-width: 640px) 50vw, 25vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-surface to-secondary/60">
                      <Flame className="h-8 w-8 text-gold/70" />
                    </div>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState className="mt-10" icon={Flame} title={tc('empty')} description={tc('emptyHint')} />
          )}
          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link href="/gallery">
                {t('gallery.cta')} <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section-pad">
        <div className="container-page">
          <SectionHeading eyebrow={t('testimonials.eyebrow')} title={t('testimonials.title')} subtitle={t('testimonials.subtitle')} />
          {testimonials && testimonials.items.length > 0 ? (
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.items.map((testimonial) => (
                <TestimonialCard key={testimonial._id} testimonial={testimonial} locale={locale} />
              ))}
            </div>
          ) : (
            <EmptyState className="mt-10" icon={HeartHandshake} title={tt('empty')} />
          )}
          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link href="/testimonials">
                {t('testimonials.cta')} <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Latest blogs */}
      <section className="section-pad border-y border-gold/20 bg-surface">
        <div className="container-page">
          <SectionHeading eyebrow={t('blog.eyebrow')} title={t('blog.title')} />
          {blogs && blogs.items.length > 0 ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {blogs.items.map((post) => (
                <BlogCard key={post._id} post={post} locale={locale} readTimeLabel={tc.raw('readTime')} />
              ))}
            </div>
          ) : (
            <EmptyState className="mt-10" icon={NotebookText} title={tb('empty')} />
          )}
          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link href="/blog">
                {t('blog.cta')} <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-pad">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading align="left" eyebrow={t('faq.eyebrow')} title={t('faq.title')} />
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{tf('subtitle')}</p>
            <Button asChild variant="outline" className="mt-6">
              <Link href="/faqs">
                {t('faq.cta')} <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div>
            {faqs && faqs.items.length > 0 ? (
              <FAQAccordion
                items={faqs.items.map((faq) => ({
                  id: faq._id,
                  question: localized(faq.question, locale),
                  answer: localized(faq.answer, locale),
                }))}
              />
            ) : (
              <EmptyState icon={NotebookText} title={tf('empty')} />
            )}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-page pb-16">
        <div className="relative overflow-hidden rounded-lg border border-gold/30 bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
          <div className="pointer-events-none absolute inset-0 mandala-bg opacity-25" aria-hidden />
          <div className="relative mx-auto max-w-2xl">
            <Sparkles className="mx-auto h-6 w-6 text-gold" />
            <h2 className="mt-4 text-balance text-3xl font-semibold sm:text-4xl">{t('finalCta.title')}</h2>
            <p className="mt-3 text-pretty text-sm leading-7 text-primary-foreground/85 sm:text-base">{t('finalCta.body')}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" variant="gold">
                <Link href="/book-puja">{t('finalCta.ctaBook')}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/40 text-primary-foreground hover:border-primary-foreground hover:bg-primary-foreground/10"
              >
                <Link href="/contact-us">{t('finalCta.ctaContact')}</Link>
              </Button>
            </div>
            {settings?.business?.phone ? (
              <p className="mt-5 text-xs text-primary-foreground/70" dir="ltr">
                {settings.business.phone}
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
