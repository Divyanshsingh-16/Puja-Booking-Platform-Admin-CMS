'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarDays, ChevronRight, Flame, ShieldCheck, Ticket } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { bookingStatusLabel, bookingStatusVariant } from '@/lib/booking-utils';
import { formatCurrency, formatDate, localized } from '@/lib/utils';
import type { PublicBooking } from '@/types/api';

export default function AccountOverviewPage() {
  const t = useTranslations('account');
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';
  const { user } = useAuth();
  const [bookings, setBookings] = useState<PublicBooking[] | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    api
      .get<PublicBooking[]>('/bookings/my?limit=3')
      .then(({ data, meta }) => {
        setBookings(data);
        setTotal(meta?.total ?? data.length);
      })
      .catch(() => setBookings([]));
  }, []);

  const upcoming = (bookings ?? []).find((booking) => new Date(booking.pujaDate) >= new Date());

  const stats = [
    { label: t('bookings'), value: String(total), Icon: CalendarDays },
    { label: t('upcoming'), value: upcoming ? formatDate(upcoming.pujaDate.slice(0, 10), locale, 'd MMM') : '—', Icon: Flame },
    { label: t('profile'), value: user?.name.split(' ')[0] ?? '—', Icon: ShieldCheck },
  ];

  return (
    <div>
      <div className="max-w-2xl">
        <h1 className="font-serif text-3xl font-semibold">{t('title')}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{t('dashboardSubtitle')}</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-lg border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
              <Icon className="h-4 w-4 text-gold" />
            </div>
            <p className="mt-2 font-serif text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold">{t('bookings')}</h2>
        <Button asChild variant="ghost" size="sm">
          <Link href="/account/bookings">
            {t('viewBooking')} <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      <div className="mt-3 space-y-3">
        {bookings === null ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : bookings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gold/35 p-8 text-center">
            <Ticket className="mx-auto h-7 w-7 text-gold/70" />
            <p className="mt-3 text-sm text-muted-foreground">{t('noBookings')}</p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href="/puja-services">{t('browsePujas')}</Link>
            </Button>
          </div>
        ) : (
          bookings.map((booking) => (
            <Link
              key={booking.bookingId}
              href={`/account/bookings/${booking.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 transition hover:border-gold/50"
            >
              <div>
                <p className="font-mono text-xs text-muted-foreground">{booking.bookingId}</p>
                <p className="mt-0.5 font-serif text-lg">
                  {booking.puja && 'name' in booking.puja ? localized(booking.puja.name, locale) : '—'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(booking.pujaDate.slice(0, 10), locale)} · {booking.slotStartTime} – {booking.slotEndTime}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">{formatCurrency(booking.amount.totalAmount)}</span>
                <Badge variant={bookingStatusVariant(booking.status)}>{bookingStatusLabel(booking.status, locale)}</Badge>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
