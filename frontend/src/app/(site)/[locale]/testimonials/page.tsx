import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { MessageSquareQuote } from 'lucide-react';
import { PageHero } from '@/components/common/page-hero';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { TestimonialCard } from '@/components/public/testimonial-card';
import { TestimonialForm } from '@/components/public/testimonial-form';
import { serverApiList } from '@/lib/server-api';
import type { Testimonial } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('testimonials'),
    alternates: { canonical: `/${locale}/testimonials`, languages: { en: '/en/testimonials', hi: '/hi/testimonials' } },
  };
}

export default async function TestimonialsPage({ params }: Props) {
  const { locale } = await params;
  const [t, tc, tn, tm, testimonials] = await Promise.all([
    getTranslations('testimonials'),
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApiList<Testimonial>('/testimonials?limit=24'),
  ]);

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('testimonials') }]}
      />
      <section className="container-page py-10 lg:py-14">
        {testimonials === null ? (
          <ErrorState title={tc('error')} description={tc('errorHint')} />
        ) : testimonials.items.length === 0 ? (
          <EmptyState icon={MessageSquareQuote} title={t('empty')} description={tc('emptyHint')} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.items.map((testimonial) => (
              <TestimonialCard key={testimonial._id} testimonial={testimonial} locale={locale} />
            ))}
          </div>
        )}
        <div className="mx-auto mt-10 max-w-2xl">
          <TestimonialForm locale={locale} />
        </div>
      </section>
    </>
  );
}
