import { CalendarCheck, Clock, MoonStar, Sun } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, localized } from '@/lib/utils';
import type { CalendarDay } from '@/types/api';

interface MuhuratCardProps {
  day: CalendarDay;
  locale: string;
  labels: { remaining: string; book: string; special: string; available: string; fullyBooked: string; unavailable: string };
}

const STATUS_VARIANT = {
  available: 'success',
  special: 'gold',
  fully_booked: 'warning',
  unavailable: 'muted',
} as const;

export function MuhuratCard({ day, locale, labels }: MuhuratCardProps) {
  const statusLabel = {
    available: labels.available,
    special: labels.special,
    fully_booked: labels.fullyBooked,
    unavailable: labels.unavailable,
  }[day.displayStatus];

  return (
    <article className="flex flex-col rounded-lg border border-border/80 bg-card p-5 transition hover:border-gold/50 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 flex-col items-center justify-center rounded-md border border-gold/40 bg-surface text-center leading-none">
            <span className="font-serif text-2xl font-semibold text-primary">{formatDate(day.date, locale, 'd')}</span>
            <span className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              {formatDate(day.date, locale, 'MMM')}
            </span>
          </div>
          <div>
            <p className="font-medium">{formatDate(day.date, locale, 'EEEE')}</p>
            <p className="text-xs text-muted-foreground">{formatDate(day.date, locale, 'd MMMM yyyy')}</p>
          </div>
        </div>
        <Badge variant={STATUS_VARIANT[day.displayStatus]}>{statusLabel}</Badge>
      </div>

      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        {localized(day.tithi, locale) ? (
          <p className="flex items-center gap-2">
            <MoonStar className="h-3.5 w-3.5 text-gold" /> {localized(day.tithi, locale)}
          </p>
        ) : null}
        {day.muhuratStart && day.muhuratEnd ? (
          <p className="flex items-center gap-2">
            <Sun className="h-3.5 w-3.5 text-gold" /> {day.muhuratStart} – {day.muhuratEnd}
          </p>
        ) : null}
        {day.slots.length > 0 ? (
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-gold" />
            {day.slots.map((slot) => `${slot.startTime}–${slot.endTime}`).join(', ')}
          </p>
        ) : null}
        <p className="flex items-center gap-2">
          <CalendarCheck className="h-3.5 w-3.5 text-gold" />
          {labels.remaining.replace('{count}', String(day.remaining))}
        </p>
      </div>

      <Button asChild size="sm" variant={day.bookable ? 'default' : 'outline'} className="mt-5" disabled={!day.bookable}>
        <Link href={day.bookable ? `/book-puja?date=${day.id}` : '/puja-dates'} aria-disabled={!day.bookable}>
          {labels.book}
        </Link>
      </Button>
    </article>
  );
}
