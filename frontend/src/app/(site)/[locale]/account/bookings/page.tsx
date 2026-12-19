'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Ticket } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { bookingStatusLabel, bookingStatusVariant } from '@/lib/booking-utils';
import { cn, formatCurrency, formatDate, localized } from '@/lib/utils';
import type { PublicBooking } from '@/types/api';

export default function AccountBookingsPage() {
  const t = useTranslations('account');
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';
  const [bookings, setBookings] = useState<PublicBooking[] | null>(null);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');

  useEffect(() => {
    api
      .get<PublicBooking[]>('/bookings/my?limit=100')
      .then(({ data }) => setBookings(data))
      .catch(() => setBookings([]));
  }, []);

  const filtered = useMemo(() => {
    if (!bookings) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (filter === 'upcoming') return bookings.filter((booking) => new Date(booking.pujaDate) >= today);
    if (filter === 'past') return bookings.filter((booking) => new Date(booking.pujaDate) < today);
    return bookings;
  }, [bookings, filter]);

  const tabs: { key: typeof filter; label: string }[] = [
    { key: 'all', label: t('title') },
    { key: 'upcoming', label: t('upcoming') },
    { key: 'past', label: t('past') },
  ];

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">{t('bookings')}</h1>

      <div className="mt-4 flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
              filter === tab.key ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-gold',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {bookings === null ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gold/35 p-10 text-center">
            <Ticket className="mx-auto h-8 w-8 text-gold/70" />
            <p className="mt-3 text-sm text-muted-foreground">{t('noBookings')}</p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href="/puja-services">{t('browsePujas')}</Link>
            </Button>
          </div>
        ) : (
          filtered.map((booking) => (
            <div key={booking.bookingId} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-muted-foreground">{booking.bookingId}</p>
                  <p className="mt-0.5 font-serif text-lg">
                    {booking.puja && 'name' in booking.puja ? localized(booking.puja.name, locale) : '—'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(booking.pujaDate.slice(0, 10), locale, 'EEEE, d MMM yyyy')} · {booking.slotStartTime} –{' '}
                    {booking.slotEndTime}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Badge variant={bookingStatusVariant(booking.status)}>{bookingStatusLabel(booking.status, locale)}</Badge>
                  <span className="text-sm font-medium">{formatCurrency(booking.amount.totalAmount)}</span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>
                  {t('paid')}: {formatCurrency(booking.amount.paidAmount)} · {t('balance')}:{' '}
                  {formatCurrency(booking.amount.balanceAmount)}
                </span>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/account/bookings/${booking.id}`}>{t('viewBooking')}</Link>
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
