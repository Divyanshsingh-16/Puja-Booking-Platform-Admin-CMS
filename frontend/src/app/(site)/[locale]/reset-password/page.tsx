import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/components/auth/auth-shell';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { Skeleton } from '@/components/ui/skeleton';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'auth' });
  return { title: t('resetTitle'), alternates: { canonical: `/${locale}/reset-password` } };
}

export default async function ResetPasswordPage() {
  const t = await getTranslations('auth');
  return (
    <AuthShell title={t('resetTitle')} subtitle={t('passwordHint')}>
      <Suspense fallback={<Skeleton className="h-56" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
