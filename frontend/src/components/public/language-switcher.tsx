'use client';

import { useTransition } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Globe, Check } from 'lucide-react';
import { LOCALES, type Locale } from '@pandit/shared';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const LOCALE_LABELS: Record<Locale, string> = { en: 'English', hi: 'हिन्दी' };

export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();
  const current = (params.locale as Locale) ?? 'en';

  function switchTo(locale: Locale) {
    document.cookie = `NEXT_LOCALE=${locale};path=/;max-age=31536000;samesite=lax`;
    startTransition(() => {
      router.replace(pathname, { locale });
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn('gap-1.5 px-2 text-foreground/80', className)}
          aria-label={t('language')}
          disabled={pending}
        >
          <Globe className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wide">{current}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((locale) => (
          <DropdownMenuItem key={locale} onClick={() => switchTo(locale)} className="gap-2">
            <span className={cn('w-4', current !== locale && 'opacity-0')}>
              <Check className="h-4 w-4" />
            </span>
            {LOCALE_LABELS[locale]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
