import type { Metadata } from 'next';
import { LegalPage } from '@/components/public/legal-page';

type Props = { params: Promise<{ locale: string }> };

export const metadata: Metadata = { title: 'Refund Policy' };

export default async function RefundPolicyPage({ params }: Props) {
  const { locale } = await params;
  return <LegalPage slug="refund-policy" locale={locale} fallbackTitle="Refund Policy" />;
}
