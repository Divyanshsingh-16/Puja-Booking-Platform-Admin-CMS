'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import { enUS, hi as hiLocale } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { CalendarDay } from '@/types/api';

interface MonthCalendarProps {
  year: number;
  month: number; // 1-12
  days: CalendarDay[];
  selectedId?: string | null;
  onSelect: (day: CalendarDay) => void;
  onMonthChange: (year: number, month: number) => void;
  locale: string;
  loading?: boolean;
  showLegend?: boolean;
}

const STATUS_STYLES: Record<CalendarDay['displayStatus'], string> = {
  available:
    'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 hover:border-emerald-500 dark:text-emerald-300',
  fully_booked: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  unavailable: 'border-border bg-muted/40 text-muted-foreground/60',
  special: 'border-gold/60 bg-gold/15 text-foreground',
};

export function MonthCalendar({
  year,
  month,
  days,
  selectedId,
  onSelect,
  onMonthChange,
  locale,
  loading,
  showLegend = true,
}: MonthCalendarProps) {
  const t = useTranslations('dates');
  const dateLocale = locale === 'hi' ? hiLocale : enUS;
  const first = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const leading = first.getDay();
  const dayMap = new Map(days.map((day) => [day.date.slice(0, 10), day]));
  const weekdayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
  const todayKey = format(new Date(), 'yyyy-MM-dd');

  const shiftMonth = (delta: number) => {
    const next = new Date(year, month - 1 + delta, 1);
    onMonthChange(next.getFullYear(), next.getMonth() + 1);
  };

  return (
    <div className="rounded-lg border border-border/80 bg-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)} aria-label={t('prevMonth')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-center">
          <p className="font-serif text-xl font-semibold">{format(first, 'LLLL yyyy', { locale: dateLocale })}</p>
          <p className="text-[10px] uppercase tracking-[0.25em] text-gold">Muhurat</p>
        </div>
        <Button variant="outline" size="icon" onClick={() => shiftMonth(1)} aria-label={t('nextMonth')}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {weekdayKeys.map((key) => (
          <span key={key} className="py-1">
            {t(`weekdays.${key}`)}
          </span>
        ))}
      </div>

      {loading ? (
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, index) => (
            <Skeleton key={index} className="aspect-square rounded-md" />
          ))}
        </div>
      ) : (
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: leading }).map((_, index) => (
            <span key={`blank-${index}`} aria-hidden />
          ))}
          {Array.from({ length: daysInMonth }).map((_, index) => {
            const dayNumber = index + 1;
            const key = `${year}-${String(month).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
            const entry = dayMap.get(key);
            const isToday = key === todayKey;
            const isSelected = entry ? entry.id === selectedId : false;

            if (!entry) {
              return (
                <span
                  key={key}
                  className={cn(
                    'flex aspect-square flex-col items-center justify-center rounded-md border border-transparent text-xs text-muted-foreground/50',
                    isToday && 'border-gold/40 font-semibold text-foreground',
                  )}
                  aria-label={`${dayNumber} - ${t('unavailable')}`}
                >
                  {dayNumber}
                </span>
              );
            }

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelect(entry)}
                aria-pressed={isSelected}
                aria-label={`${dayNumber} - ${t(entry.displayStatus === 'fully_booked' ? 'fullyBooked' : entry.displayStatus)}`}
                className={cn(
                  'flex aspect-square flex-col items-center justify-center gap-0.5 rounded-md border text-xs transition',
                  STATUS_STYLES[entry.displayStatus],
                  isSelected && 'ring-2 ring-primary ring-offset-1 ring-offset-background',
                  isToday && 'font-bold',
                )}
              >
                <span className="text-sm font-medium">{dayNumber}</span>
                {entry.isSpecial ? <span className="h-1 w-1 rounded-full bg-gold" /> : null}
              </button>
            );
          })}
        </div>
      )}

      {showLegend ? (
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-emerald-500/50 bg-emerald-500/20" /> {t('available')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-amber-500/50 bg-amber-500/20" /> {t('fullyBooked')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-border bg-muted" /> {t('unavailable')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-gold/60 bg-gold/20" /> {t('special')}
          </span>
        </div>
      ) : null}
    </div>
  );
}
