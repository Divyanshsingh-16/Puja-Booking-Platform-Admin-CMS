'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Logo } from '@/components/public/logo';
import { AdminLoginForm } from './admin-login-form';
import { AdminLanguageSwitcher } from './admin-language-switcher';

export function AdminLoginScreen() {
  const t = useTranslations('admin');
  const locale = useLocale();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center justify-between gap-3">
            <Link href={`/${locale}`} className="inline-flex items-center gap-2.5">
              <Logo className="h-10 w-10" />
              <div className="leading-tight">
                <p className="font-serif text-lg font-semibold">{t('login.brand')}</p>
                <p className="text-[9px] uppercase tracking-[0.24em] text-gold">{t('login.console')}</p>
              </div>
            </Link>
            <AdminLanguageSwitcher />
          </div>
          <h1 className="mt-8 font-serif text-3xl font-semibold">{t('login.title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('login.subtitle')}</p>
          <AdminLoginForm />
        </div>
      </div>

      <div className="relative hidden overflow-hidden border-l border-border bg-card lg:block">
        <div className="absolute inset-0 mandala-bg opacity-80" aria-hidden />
        <div className="relative flex h-full flex-col items-center justify-center gap-6 p-12 text-center">
          <p className="font-hindi-serif text-8xl text-gold">ॐ</p>
          <div className="gold-rule" aria-hidden />
          <p className="max-w-sm font-serif text-2xl leading-9 text-foreground/80">{t('login.quote')}</p>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">{t('login.location')}</p>
        </div>
      </div>
    </div>
  );
}
