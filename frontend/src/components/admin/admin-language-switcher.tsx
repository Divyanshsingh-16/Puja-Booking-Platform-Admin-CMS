'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Globe } from 'lucide-react';
import { LOCALES, type Locale } from '@pandit/shared';
import { LOCALE_COOKIE } from '@/i18n/locale-cookie';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

/** Persists the shared NEXT_LOCALE cookie and re-renders the admin server layout. */
export function AdminLanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations('admin.language');
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const names: Record<Locale, string> = { en: t('english'), hi: t('hindi') };

  function switchTo(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={cn('gap-1.5 px-2', className)} disabled={pending} aria-label={t('label')}>
          <Globe className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wide">{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((entry) => (
          <DropdownMenuItem key={entry} onClick={() => switchTo(entry)} className="gap-2">
            <span className={cn('w-4', locale !== entry && 'opacity-0')}>
              <Check className="h-4 w-4" />
            </span>
            {names[entry]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
