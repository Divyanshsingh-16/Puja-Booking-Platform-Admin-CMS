'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CalendarX2, Clock, MoonStar, Sparkles, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/common/error-state';
import { EmptyState } from '@/components/common/empty-state';
import { MonthCalendar } from '@/components/public/month-calendar';
import { api } from '@/lib/api';
import { formatDate, localized } from '@/lib/utils';
import type { CalendarDay } from '@/types/api';

export function PujaDatesClient({ locale }: { locale: string }) {
  const t = useTranslations('dates');
  const tc = useTranslations('common');

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [days, setDays] = useState<CalendarDay[] | null>(null);
  const [selected, setSelected] = useState<CalendarDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<CalendarDay[]>(`/calendar?year=${year}&month=${month}`);
      setDays(data);
      setSelected((current) => (current ? data.find((day) => day.id === current.id) ?? null : null));
    } catch (err) {
      setDays(null);
      setError(err instanceof Error ? err.message : tc('error'));
    } finally {
      setLoading(false);
    }
  }, [year, month, tc]);

  useEffect(() => {
    void load();
  }, [load]);

  const statusLabel = (day: CalendarDay) =>
    t(
      day.displayStatus === 'fully_booked'
        ? 'fullyBooked'
        : day.displayStatus === 'special'
          ? 'special'
          : day.displayStatus === 'available'
            ? 'available'
            : 'unavailable',
    );

  return (
    <section className="container-page py-10 lg:py-14">
      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <MonthCalendar
            year={year}
            month={month}
            days={days ?? []}
            selectedId={selected?.id}
            onSelect={setSelected}
            onMonthChange={(nextYear, nextMonth) => {
              setYear(nextYear);
              setMonth(nextMonth);
              setSelected(null);
            }}
            locale={locale}
            loading={loading}
          />
          {error ? (
            <ErrorState className="mt-4" title={tc('error')} description={error} onRetry={() => void load()} retryLabel={tc('retry')} />
          ) : !loading && (days?.length ?? 0) === 0 ? (
            <EmptyState
              className="mt-4"
              icon={CalendarX2}
              title={t('noDates')}
              description={t('noDatesHint')}
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/contact-us">{tc('whatsapp')}</Link>
                </Button>
              }
            />
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          {selected ? (
            <div className="rounded-lg border border-gold/35 bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">{t('selected')}</p>
                  <h2 className="mt-1.5 font-serif text-2xl font-semibold">
                    {formatDate(selected.date, locale, 'EEEE, d MMMM yyyy')}
                  </h2>
                </div>
                <Badge
                  variant={
                    selected.displayStatus === 'available'
                      ? 'success'
                      : selected.displayStatus === 'special'
                        ? 'gold'
                        : selected.displayStatus === 'fully_booked'
                          ? 'warning'
                          : 'muted'
                  }
                >
                  {statusLabel(selected)}
                </Badge>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                {localized(selected.tithi, locale) ? (
                  <div className="rounded-md border bg-surface/60 p-3">
                    <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                      <MoonStar className="h-3 w-3 text-gold" /> {t('tithi')}
                    </dt>
                    <dd className="mt-1 text-sm font-medium">{localized(selected.tithi, locale)}</dd>
                  </div>
                ) : null}
                {localized(selected.nakshatra, locale) ? (
                  <div className="rounded-md border bg-surface/60 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('nakshatra')}</dt>
                    <dd className="mt-1 text-sm font-medium">{localized(selected.nakshatra, locale)}</dd>
                  </div>
                ) : null}
                {selected.muhuratStart && selected.muhuratEnd ? (
                  <div className="rounded-md border bg-surface/60 p-3">
                    <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                      <Sun className="h-3 w-3 text-gold" /> {t('muhurat')}
                    </dt>
                    <dd className="mt-1 text-sm font-medium">
                      {selected.muhuratStart} – {selected.muhuratEnd}
                    </dd>
                  </div>
                ) : null}
                <div className="rounded-md border bg-surface/60 p-3">
                  <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <CalendarDays className="h-3 w-3 text-gold" /> {t('capacity')}
                  </dt>
                  <dd className="mt-1 text-sm font-medium">
                    {selected.bookedCount}/{selected.capacity}
                  </dd>
                </div>
              </dl>

              {selected.slots.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('slots')}</p>
                  <ul className="mt-2 space-y-2">
                    {selected.slots.map((slot) => (
                      <li key={slot.id} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
                        <span className="inline-flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-gold" /> {slot.startTime} – {slot.endTime}
                        </span>
                        <span className={slot.remaining > 0 ? 'text-xs text-emerald-700 dark:text-emerald-400' : 'text-xs text-muted-foreground'}>
                          {t.raw('remaining').replace('{count}', String(slot.remaining))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {selected.supportedPujas.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('supportedPujas')}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selected.supportedPujas.map((puja) => (
                      <Badge key={puja.id} variant="secondary">
                        {localized(puja.name, locale)}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {localized(selected.instructions, locale) ? (
                <div className="mt-5 rounded-md border border-gold/30 bg-gold/5 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gold">{t('instructions')}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{localized(selected.instructions, locale)}</p>
                </div>
              ) : null}

              <Button asChild className="mt-6 w-full" disabled={!selected.bookable}>
                <Link href={selected.bookable ? `/book-puja?date=${selected.id}` : '/contact-us'}>
                  {selected.bookable ? t('bookDate') : tc('whatsapp')}
                </Link>
              </Button>
            </div>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-gold/35 bg-surface/50 p-8 text-center">
              <Sparkles className="h-8 w-8 text-gold/70" />
              <p className="mt-4 font-serif text-lg">{t('selected')}</p>
              <p className="mt-1 max-w-[16rem] text-xs leading-5 text-muted-foreground">{t('subtitle')}</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
