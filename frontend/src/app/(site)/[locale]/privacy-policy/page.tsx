import type { Metadata } from 'next';
import { LegalPage } from '@/components/public/legal-page';

type Props = { params: Promise<{ locale: string }> };

export const metadata: Metadata = { title: 'Privacy Policy' };

export default async function PrivacyPolicyPage({ params }: Props) {
  const { locale } = await params;
  return <LegalPage slug="privacy-policy" locale={locale} fallbackTitle="Privacy Policy" />;
}
