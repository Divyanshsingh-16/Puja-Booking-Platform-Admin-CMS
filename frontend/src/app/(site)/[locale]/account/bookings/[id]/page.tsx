'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowLeft, CalendarDays, Clock, Download, RefreshCcw, TriangleAlert, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { bookingStatusLabel, bookingStatusVariant, paymentStatusLabel } from '@/lib/booking-utils';
import { openReceipt } from '@/lib/receipt';
import { formatCurrency, formatDate, localized } from '@/lib/utils';
import type { PublicBooking } from '@/types/api';

type Action = 'cancel' | 'reschedule' | null;

export default function BookingDetailPage() {
  const t = useTranslations('account');
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';
  const id = params.id as string;

  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<Action>(null);
  const [reason, setReason] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<PublicBooking>(`/bookings/my/${id}`);
      setBooking(data);
    } catch {
      setBooking(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitRequest() {
    if (!booking || !action || reason.trim().length < 3) return;
    setSending(true);
    try {
      if (action === 'cancel') {
        await api.post(`/bookings/${id}/cancel-request`, { phone: booking.devotee.phone, reason });
      } else {
        await api.post(`/bookings/${id}/reschedule-request`, {
          phone: booking.devotee.phone,
          reason,
          ...(requestedDate ? { requestedDate } : {}),
        });
      }
      toast.success(t('requestSent'));
      setAction(null);
      setReason('');
      setRequestedDate('');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Request failed');
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="rounded-lg border border-dashed border-gold/35 p-10 text-center">
        <p className="text-sm text-muted-foreground">{t('noBookings')}</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/account/bookings">{t('bookings')}</Link>
        </Button>
      </div>
    );
  }

  const pujaName = booking.puja && 'name' in booking.puja ? localized(booking.puja.name, locale) : '—';
  const canRequest = ['confirmed', 'pending_verification', 'reschedule_requested'].includes(booking.status);

  return (
    <div className="max-w-3xl">
      <Link href="/account/bookings" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> {t('bookings')}
      </Link>

      <div className="mt-3 rounded-lg border bg-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{booking.bookingId}</p>
            <h1 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">{pujaName}</h1>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Badge variant={bookingStatusVariant(booking.status)}>{bookingStatusLabel(booking.status, locale)}</Badge>
            <Badge variant="secondary">{paymentStatusLabel(booking.paymentStatus)}</Badge>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-md bg-surface/60 p-3">
            <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              <CalendarDays className="h-3 w-3 text-gold" /> {t('date')}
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
            <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('amount')}</dt>
            <dd className="mt-1">{formatCurrency(booking.amount.totalAmount)}</dd>
          </div>
          <div className="rounded-md bg-surface/60 p-3">
            <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {t('paid')} / {t('balance')}
            </dt>
            <dd className="mt-1">
              {formatCurrency(booking.amount.paidAmount)} / {formatCurrency(booking.amount.balanceAmount)}
            </dd>
          </div>
        </dl>

        {booking.rescheduleRequest && booking.rescheduleRequest.status !== 'none' ? (
          <p className="mt-4 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
            Reschedule: {booking.rescheduleRequest.status} · {booking.rescheduleRequest.reason}
          </p>
        ) : null}

        {booking.payments && booking.payments.length > 0 ? (
          <div className="mt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('payments')}</h2>
            <ul className="mt-2 space-y-2">
              {booking.payments.map((payment) => (
                <li key={payment._id} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
                  <span>
                    {formatCurrency(payment.amount)} · {payment.mode} · <span className="text-xs text-muted-foreground">{payment.status}</span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => void openReceipt(payment._id)}>
                    <Download className="h-3.5 w-3.5" /> {t('downloadReceipt')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {canRequest ? (
          <div className="mt-6 border-t pt-5">
            {action === null ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setAction('reschedule')}>
                  <RefreshCcw className="h-3.5 w-3.5" /> {t('rescheduleRequest')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setAction('cancel')}>
                  <XCircle className="h-3.5 w-3.5" /> {t('cancelRequest')}
                </Button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between">
                  <p className="font-medium">{action === 'cancel' ? t('cancelRequest') : t('rescheduleRequest')}</p>
                  <Button variant="ghost" size="sm" onClick={() => setAction(null)}>
                    {t('overview')}
                  </Button>
                </div>
                {action === 'reschedule' ? (
                  <div className="mt-3">
                    <Label htmlFor="requested-date">{t('date')}</Label>
                    <Input id="requested-date" type="date" value={requestedDate} onChange={(event) => setRequestedDate(event.target.value)} />
                  </div>
                ) : null}
                <div className="mt-3">
                  <Label htmlFor="request-reason">{t('reason')}</Label>
                  <Textarea id="request-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={1000} />
                </div>
                <Button className="mt-3" size="sm" onClick={() => void submitRequest()} disabled={sending || reason.trim().length < 3}>
                  {sending ? '…' : t('requestSent').split('.')[0]}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-5 flex items-start gap-2 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
            {bookingStatusLabel(booking.status, locale)} · {t('support')}
          </p>
        )}
      </div>
    </div>
  );
}
