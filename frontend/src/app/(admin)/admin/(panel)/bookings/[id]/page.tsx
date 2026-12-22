'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BOOKING_STATUSES } from '@pandit/shared';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Check, Download, Loader2, RefreshCcw, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { bookingStatusLabel, bookingStatusVariant, paymentStatusLabel } from '@/lib/booking-utils';
import { openReceipt } from '@/lib/receipt';
import { formatCurrency, formatDate, localized } from '@/lib/utils';
import { useAdminI18n } from '@/lib/admin-i18n';
import type { AdminBooking, CalendarDay } from '@/types/api';

interface SlotOption {
  id: string;
  startTime: string;
  endTime: string;
  remaining: number;
}

export default function AdminBookingDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const t = useTranslations('admin.bookings.detail');
  const locale = useLocale();
  const { tr } = useAdminI18n();
  const [booking, setBooking] = useState<AdminBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<AdminBooking>(`/bookings/admin/${id}`);
      setBooking(data);
      setNewStatus(data.status);
      setAdminNotes(data.adminNotes ?? '');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load booking');
      setBooking(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus() {
    if (!booking) return;
    setUpdating(true);
    try {
      await api.patch(`/bookings/admin/${id}/status`, { status: newStatus, note: statusNote });
      toast.success('Booking status updated');
      setStatusNote('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setUpdating(false);
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    try {
      await api.patch(`/bookings/admin/${id}/notes`, { adminNotes });
      toast.success('Internal notes saved');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save notes');
    } finally {
      setSavingNotes(false);
    }
  }

  async function loadSlots() {
    if (!booking) return;
    setSlotsLoading(true);
    try {
      const requested = booking.rescheduleRequest?.requestedDate;
      if (requested) {
        const date = new Date(requested);
        const { data } = await api.get<CalendarDay[]>(
          `/calendar?year=${date.getUTCFullYear()}&month=${date.getUTCMonth() + 1}`,
        );
        const match =
          data.find((day) => day.date === requested.slice(0, 10)) ??
          data.find((day) => day.id === booking.muhuratDate?._id);
        setSlots((match?.slots ?? []).map((slot) => ({ id: slot.id, startTime: slot.startTime, endTime: slot.endTime, remaining: slot.remaining })));
      } else if (booking.muhuratDate?._id) {
        const { data } = await api.get<{ _id: string; startTime: string; endTime: string; capacity: number; bookedCount: number }[]>(
          `/time-slots?muhuratDate=${booking.muhuratDate._id}`,
        );
        setSlots(data.map((slot) => ({ id: slot._id, startTime: slot.startTime, endTime: slot.endTime, remaining: slot.capacity - slot.bookedCount })));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load slots');
    } finally {
      setSlotsLoading(false);
    }
  }

  async function approveReschedule() {
    if (!selectedSlot) {
      toast.error('Select a time slot first');
      return;
    }
    setRescheduling(true);
    try {
      await api.post(`/bookings/admin/${id}/reschedule/approve`, { timeSlotId: selectedSlot, note: statusNote });
      toast.success('Reschedule approved');
      await load();
      setSlots([]);
      setSelectedSlot('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not approve reschedule');
    } finally {
      setRescheduling(false);
    }
  }

  async function rejectReschedule() {
    setRescheduling(true);
    try {
      await api.post(`/bookings/admin/${id}/reschedule/reject`, { note: statusNote });
      toast.success('Reschedule rejected');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reject reschedule');
    } finally {
      setRescheduling(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-sm text-muted-foreground">Booking not found.</p>
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link href="/admin/bookings">Back to bookings</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Link href="/admin/bookings" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> {t('back')}
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl font-semibold sm:text-2xl">{booking.bookingId}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('created', { date: formatDate(booking.createdAt, locale, 'd MMM yyyy, HH:mm') })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={bookingStatusVariant(booking.status)}>{bookingStatusLabel(booking.status, locale)}</Badge>
          <Badge variant="secondary">{paymentStatusLabel(booking.paymentStatus)}</Badge>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('pujaSchedule')}</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Puja')}</dt>
                <dd className="mt-0.5">{booking.puja?.name ? localized(booking.puja.name, locale) : '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Puja date')}</dt>
                <dd className="mt-0.5">{booking.pujaDate ? formatDate(booking.pujaDate, locale, 'EEEE, d MMM yyyy') : '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Time slot')}</dt>
                <dd className="mt-0.5">
                  {booking.slotStartTime} – {booking.slotEndTime}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Muhurat entry')}</dt>
                <dd className="mt-0.5 font-mono text-xs">{booking.muhuratDate?._id ?? '—'}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('devotee')}</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Name')}</dt>
                <dd className="mt-0.5">{booking.devotee.name}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Phone')}</dt>
                <dd className="mt-0.5" dir="ltr">{booking.devotee.phone}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Email')}</dt>
                <dd className="mt-0.5 break-all">{booking.devotee.email}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Location')}</dt>
                <dd className="mt-0.5">
                  {[booking.devotee.city, booking.devotee.state, booking.devotee.country].filter(Boolean).join(', ')}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Gotra')}</dt>
                <dd className="mt-0.5">{booking.devotee.gotra || '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Devotees')}</dt>
                <dd className="mt-0.5">{booking.devotee.numberOfDevotees}</dd>
              </div>
              {booking.devotee.requirements ? (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Requirements')}</dt>
                  <dd className="mt-0.5 whitespace-pre-line text-muted-foreground">{booking.devotee.requirements}</dd>
                </div>
              ) : null}
              {booking.devotee.specialInstructions ? (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{tr('Special instructions')}</dt>
                  <dd className="mt-0.5 whitespace-pre-line text-muted-foreground">{booking.devotee.specialInstructions}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('amounts')}</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr('Puja price')}</dt>
                <dd>{formatCurrency(booking.amount.pujaPrice)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr('Coupon discount')}</dt>
                <dd>− {formatCurrency(booking.amount.couponDiscount)}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt>{tr('Total')}</dt>
                <dd>{formatCurrency(booking.amount.totalAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr('Advance required')}</dt>
                <dd>{formatCurrency(booking.amount.advanceAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr('Paid')}</dt>
                <dd>{formatCurrency(booking.amount.paidAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tr('Balance')}</dt>
                <dd>{formatCurrency(booking.amount.balanceAmount)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('payments')}</h2>
            {!booking.payments || booking.payments.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{t('noPayments')}</p>
            ) : (
              <ul className="mt-3 divide-y text-sm">
                {booking.payments.map((payment) => (
                  <li key={payment._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-medium">
                        {formatCurrency(payment.amount)} · {payment.mode}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {payment.status} · {payment.receipt}
                        {payment.reference ? ` · ${payment.reference}` : ''}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => void openReceipt(payment._id)}>
                      <Download className="h-3.5 w-3.5" /> {tr('Receipt')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {booking.rescheduleRequest && booking.rescheduleRequest.status !== 'none' ? (
            <section className="rounded-lg border border-gold/40 bg-gold/5 p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
                <RefreshCcw className="h-4 w-4 text-gold" /> {t('reschedule')}
              </h2>
              <p className="mt-2 text-sm">
                {t('rescheduleStatus')} <strong>{booking.rescheduleRequest.status}</strong>
                {booking.rescheduleRequest.requestedDate
                  ? ` · ${t('requested', { date: formatDate(booking.rescheduleRequest.requestedDate, locale, 'd MMM yyyy') })}`
                  : ''}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{booking.rescheduleRequest.reason}</p>

              {booking.rescheduleRequest.status === 'pending' ? (
                <div className="mt-4">
                  {slots.length === 0 ? (
                    <Button size="sm" variant="outline" onClick={() => void loadSlots()} disabled={slotsLoading}>
                      {slotsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCcw className="h-3.5 w-3.5" />} {t('loadSlots')}
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <Label>{t('newSlot')}</Label>
                      <Select value={selectedSlot} onValueChange={setSelectedSlot}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('selectSlot')} />
                        </SelectTrigger>
                        <SelectContent>
                          {slots.map((slot) => (
                            <SelectItem key={slot.id} value={slot.id}>
                              {slot.startTime} – {slot.endTime} ({t('slotsLeft', { count: slot.remaining })})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => void approveReschedule()} disabled={rescheduling || !selectedSlot}>
                      {rescheduling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} {t('approve')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => void rejectReschedule()} disabled={rescheduling}>
                      <X className="h-3.5 w-3.5" /> {t('reject')}
                    </Button>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('history')}</h2>
            <ol className="mt-3 space-y-3">
              {(booking.history ?? []).map((entry) => (
                <li key={entry._id} className="relative border-l border-gold/30 pl-4 text-sm">
                  <span className="absolute -left-1 top-1 h-2 w-2 rounded-full bg-gold" />
                  <p className="font-medium">{entry.action.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.fromStatus ? `${entry.fromStatus} → ` : ''}
                    {entry.toStatus || '—'} · {entry.actorLabel} · {formatDate(entry.createdAt, locale, 'd MMM yyyy HH:mm')}
                  </p>
                  {entry.note ? <p className="mt-0.5 text-xs text-muted-foreground">{entry.note}</p> : null}
                </li>
              ))}
              {(booking.history ?? []).length === 0 ? <p className="text-sm text-muted-foreground">{t('noHistory')}</p> : null}
            </ol>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('updateStatus')}</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">{t('updateStatusHint')}</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label>{t('newStatus')}</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BOOKING_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {bookingStatusLabel(status, locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t('noteOptional')}</Label>
                <Textarea value={statusNote} onChange={(event) => setStatusNote(event.target.value)} rows={2} />
              </div>
              <Button className="w-full" onClick={() => void updateStatus()} disabled={updating || newStatus === booking.status}>
                {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t('applyStatus')}
              </Button>
            </div>
          </section>

          <section className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-lg font-semibold">{t('internalNotes')}</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">{t('internalNotesHint')}</p>
            <Textarea className="mt-3" rows={5} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} />
            <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => void saveNotes()} disabled={savingNotes}>
              {savingNotes ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} {t('saveNotes')}
            </Button>
          </section>

          <section className="rounded-lg border bg-card p-5 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{t('customer')}</p>
            <Separator className="my-2" />
            <p>{booking.customer?.name ?? booking.devotee.name}</p>
            <p dir="ltr">{booking.customer?.phone ?? booking.devotee.phone}</p>
            <p className="break-all">{booking.customer?.email ?? booking.devotee.email}</p>
            <p className="mt-2">{t('totalBookings')}: {booking.customer?.totalBookings ?? '—'}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
