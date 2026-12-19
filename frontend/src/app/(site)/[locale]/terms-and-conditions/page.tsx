import type { Metadata } from 'next';
import { LegalPage } from '@/components/public/legal-page';

type Props = { params: Promise<{ locale: string }> };

export const metadata: Metadata = { title: 'Terms & Conditions' };

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  return <LegalPage slug="terms-and-conditions" locale={locale} fallbackTitle="Terms & Conditions" />;
}
