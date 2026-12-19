import { FileText } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PageHero } from '@/components/common/page-hero';
import { EmptyState } from '@/components/common/empty-state';
import { Markdown } from '@/components/common/markdown';
import { serverApi } from '@/lib/server-api';
import { localized } from '@/lib/utils';
import type { ContentPage } from '@/types/api';

interface LegalPageProps {
  slug: string;
  locale: string;
  fallbackTitle: string;
}

/**
 * Renders a CMS-managed legal page. Placeholder seed text is clearly marked -
 * real policies must be supplied and reviewed by the business owner.
 */
export async function LegalPage({ slug, locale, fallbackTitle }: LegalPageProps) {
  const [page, tn] = await Promise.all([
    serverApi<ContentPage>(`/pages/${slug}`),
    getTranslations('nav'),
  ]);
  const title = page ? localized(page.title, locale) || fallbackTitle : fallbackTitle;

  return (
    <>
      <PageHero
        title={title}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: title }]}
        compact
      />
      <section className="container-page max-w-3xl py-10 lg:py-14">
        {page ? (
          <Markdown content={localized(page.content, locale) || localized(page.content, 'en')} />
        ) : (
          <EmptyState icon={FileText} title={fallbackTitle} description="This policy has not been published yet." />
        )}
        <p className="mt-10 border-t pt-4 text-[11px] leading-5 text-muted-foreground">
          Legal pages are managed in the admin CMS. The placeholder text shipped with development data must be
          replaced with reviewed policy text before launch.
        </p>
      </section>
    </>
  );
}
