'use client';

import { useTranslations } from 'next-intl';
import { CalendarDays, Clock, Flame, MessageCircle, Sparkles, Users } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { formatDate, localized } from '@/lib/utils';
import type { CalendarDay, CalendarSlot, Puja } from '@/types/api';

interface BookingSummaryProps {
  puja: Puja | null;
  day: CalendarDay | null;
  slot: CalendarSlot | null;
  devotees: number;
  locale: string;
  whatsapp?: string;
}

export function BookingSummary({ puja, day, slot, devotees, locale, whatsapp }: BookingSummaryProps) {
  const t = useTranslations('booking');
  const tc = useTranslations('common');

  if (!puja) {
    return (
      <div className="flex flex-col items-center rounded-lg border border-dashed border-gold/35 bg-surface/40 p-8 text-center">
        <Sparkles className="h-7 w-7 text-gold/70" />
        <p className="mt-3 font-serif text-lg">{t('selectPuja')}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{t('subtitle')}</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gold/35 bg-card p-5 shadow-sm">
      <p className="eyebrow">{t('summary')}</p>
      <h3 className="mt-2 font-serif text-xl font-semibold">{localized(puja.name, locale)}</h3>
      <div className="mt-3 space-y-2 text-xs text-muted-foreground">
        {day ? (
          <p className="flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5 text-gold" /> {formatDate(day.date, locale, 'EEEE, d MMM yyyy')}
          </p>
        ) : null}
        {slot ? (
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-gold" /> {slot.startTime} – {slot.endTime}
          </p>
        ) : null}
        <p className="flex items-center gap-2">
          <Flame className="h-3.5 w-3.5 text-gold" /> {tc.raw('duration').replace('{count}', String(puja.durationMinutes))}
        </p>
        <p className="flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-gold" /> {t('fields.devotees')}: {devotees}
        </p>
      </div>

      <Separator className="my-4" />

      <div className="rounded-md bg-tint p-3">
        <p className="flex items-start gap-2 text-[11px] leading-5 text-muted-foreground">
          <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
          {t('contactToDiscuss')}
        </p>
        {whatsapp ? (
          <a
            href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
          >
            {tc('whatsapp')} →
          </a>
        ) : null}
      </div>
    </div>
  );
}
