import type { Metadata } from 'next';
import { LegalPage } from '@/components/public/legal-page';

type Props = { params: Promise<{ locale: string }> };

export const metadata: Metadata = { title: 'Cancellation Policy' };

export default async function CancellationPolicyPage({ params }: Props) {
  const { locale } = await params;
  return <LegalPage slug="cancellation-policy" locale={locale} fallbackTitle="Cancellation Policy" />;
}
