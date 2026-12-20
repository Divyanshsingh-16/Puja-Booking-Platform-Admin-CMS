'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { X, Megaphone } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { localized } from '@/lib/utils';
import type { PublicSettings } from '@/types/api';
import { useParams } from 'next/navigation';

export function AnnouncementBar({ announcement }: { announcement?: PublicSettings['announcement'] }) {
  const t = useTranslations('common');
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (!announcement?.enabled) return;
    setDismissed(sessionStorage.getItem('pandit.announcement') === 'dismissed');
  }, [announcement?.enabled]);

  if (!announcement?.enabled || dismissed) return null;
  const text = localized(announcement.text, locale);
  if (!text) return null;

  return (
    <div className="relative z-50 border-b border-primary-foreground/20 bg-primary text-primary-foreground">
      <div className="container-page flex items-center justify-center gap-2 py-2 pr-8 text-center text-xs sm:text-sm">
        <Megaphone className="h-3.5 w-3.5 shrink-0 text-primary-foreground/80" aria-hidden />
        {announcement.link ? (
          <Link href={announcement.link} className="hover:underline">
            {text}
          </Link>
        ) : (
          <span>{text}</span>
        )}
      </div>
      <button
        type="button"
        aria-label={t('close')}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 opacity-70 transition hover:opacity-100"
        onClick={() => {
          sessionStorage.setItem('pandit.announcement', 'dismissed');
          setDismissed(true);
        }}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
