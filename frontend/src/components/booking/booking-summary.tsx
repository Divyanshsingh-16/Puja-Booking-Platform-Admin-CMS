'use client';

import { useTranslations } from 'next-intl';
import { CalendarDays, Clock, Flame, Sparkles } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { formatCurrency, formatDate, localized } from '@/lib/utils';
import type { CalendarDay, CalendarSlot, Puja } from '@/types/api';

interface BookingSummaryProps {
  puja: Puja | null;
  day: CalendarDay | null;
  slot: CalendarSlot | null;
  price: number;
  discount: number;
  total: number;
  advance: number;
  balance: number;
  locale: string;
}

export function BookingSummary({ puja, day, slot, price, discount, total, advance, balance, locale }: BookingSummaryProps) {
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
      </div>

      <Separator className="my-4" />

      <dl className="space-y-1.5 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <dt>{t('pujaPrice')}</dt>
          <dd>{puja.priceOnRequest || price === 0 ? tc('priceOnRequest') : formatCurrency(price)}</dd>
        </div>
        {discount > 0 ? (
          <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
            <dt>{t('discount')}</dt>
            <dd>− {formatCurrency(discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between font-medium">
          <dt>{t('total')}</dt>
          <dd>{formatCurrency(total)}</dd>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <dt>{t('advance')}</dt>
          <dd>{formatCurrency(advance)}</dd>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <dt>{t('balance')}</dt>
          <dd>{formatCurrency(balance)}</dd>
        </div>
      </dl>

      {puja.priceOnRequest || price === 0 ? (
        <p className="mt-4 rounded-md border border-gold/30 bg-gold/5 p-2.5 text-[11px] leading-5 text-muted-foreground">
          {t('priceOnRequestNote')}
        </p>
      ) : null}
      <p className="mt-4 border-t pt-3 text-[11px] leading-5 text-muted-foreground">{t('subtitle')}</p>
    </div>
  );
}
