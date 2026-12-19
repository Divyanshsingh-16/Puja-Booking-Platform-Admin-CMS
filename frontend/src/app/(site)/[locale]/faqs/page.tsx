import type { Metadata } from 'next';
import { HelpCircle } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FaqExplorer } from '@/components/public/faq-explorer';
import { serverApiList } from '@/lib/server-api';
import { localized } from '@/lib/utils';
import type { FAQItem } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('faqs'),
    alternates: { canonical: `/${locale}/faqs`, languages: { en: '/en/faqs', hi: '/hi/faqs' } },
  };
}

export default async function FaqsPage({ params }: Props) {
  const { locale } = await params;
  const [t, tc, tn, tm, faqs] = await Promise.all([
    getTranslations('faqs'),
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApiList<FAQItem>('/faqs?limit=100'),
  ]);

  const items = (faqs?.items ?? []).map((faq) => ({
    id: faq._id,
    question: localized(faq.question, locale),
    answer: localized(faq.answer, locale),
    category: faq.category,
  }));

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('faqs') }]}
      />
      <section className="container-page py-10 lg:py-14">
        {faqs === null ? (
          <ErrorState title={tc('error')} description={tc('errorHint')} />
        ) : items.length === 0 ? (
          <EmptyState icon={HelpCircle} title={t('empty')} />
        ) : (
          <FaqExplorer items={items} categoryLabels={{}} allLabel={tc('all')} />
        )}

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-lg border border-gold/35 bg-surface p-6 sm:flex-row">
          <p className="font-serif text-lg">{t('stillQuestions')}</p>
          <Button asChild>
            <Link href="/contact-us">{t('contactCta')}</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
