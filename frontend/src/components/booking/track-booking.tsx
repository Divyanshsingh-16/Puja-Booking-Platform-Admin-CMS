'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarDays, Clock, Search, Ticket } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { PublicBooking } from '@/types/api';

export function TrackBooking({ locale }: { locale: string }) {
  const t = useTranslations('booking.track');
  const tc = useTranslations('common');
  const params = useSearchParams();
  const [bookingId, setBookingId] = useState(params.get('bookingId') ?? '');
  const [phone, setPhone] = useState('');
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function lookup(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setBooking(null);
    try {
      const { data } = await api.post<PublicBooking>('/bookings/lookup', { bookingId, phone });
      setBooking(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('notFound'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page max-w-3xl py-10 lg:py-14">
      <form onSubmit={lookup} className="rounded-lg border border-gold/35 bg-card p-5 sm:p-7">
        <h1 className="font-serif text-2xl font-semibold">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="track-booking-id">{t('bookingId')}</Label>
            <Input
              id="track-booking-id"
              value={bookingId}
              onChange={(event) => setBookingId(event.target.value.toUpperCase())}
              placeholder="PJ-2026-ABC123"
              required
            />
          </div>
          <div>
            <Label htmlFor="track-phone">{tc('callNow')}</Label>
            <Input
              id="track-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+91 98765 43210"
              dir="ltr"
              required
            />
          </div>
        </div>
        <Button type="submit" className="mt-5" disabled={loading}>
          <Search className="h-4 w-4" /> {t('lookup')}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="mt-6 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {booking ? (
        <div className="mt-6 rounded-lg border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('bookingId')}</p>
              <p className="font-mono text-lg font-semibold">{booking.bookingId}</p>
              {booking.puja && 'name' in booking.puja ? (
                <p className="mt-1 font-serif text-xl">{locale === 'hi' && booking.puja.name.hi ? booking.puja.name.hi : booking.puja.name.en}</p>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Badge variant="gold">{booking.status.replace(/_/g, ' ')}</Badge>
              <Badge variant="secondary">{booking.paymentStatus.replace(/_/g, ' ')}</Badge>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-md bg-surface/60 p-3">
              <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <CalendarDays className="h-3 w-3 text-gold" /> {t('title')}
              </dt>
              <dd className="mt-1">{formatDate(booking.pujaDate.slice(0, 10), locale, 'EEEE, d MMM yyyy')}</dd>
            </div>
            <div className="rounded-md bg-surface/60 p-3">
              <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3 w-3 text-gold" /> Time
              </dt>
              <dd className="mt-1">{booking.slotStartTime} – {booking.slotEndTime}</dd>
            </div>
            <div className="rounded-md bg-surface/60 p-3">
              <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <Ticket className="h-3 w-3 text-gold" /> Total
              </dt>
              <dd className="mt-1">{formatCurrency(booking.amount.totalAmount)}</dd>
            </div>
            <div className="rounded-md bg-surface/60 p-3">
              <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Paid / Balance</dt>
              <dd className="mt-1">
                {formatCurrency(booking.amount.paidAmount)} / {formatCurrency(booking.amount.balanceAmount)}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-[11px] leading-5 text-muted-foreground">
            Statuses <code className="rounded bg-muted px-1">pending_payment</code> or{' '}
            <code className="rounded bg-muted px-1">pending_verification</code> are not confirmations. A booking is only
            confirmed after review and the required payment.
          </p>
        </div>
      ) : null}
    </div>
  );
}
