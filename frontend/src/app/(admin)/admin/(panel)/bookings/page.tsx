'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BOOKING_STATUSES } from '@pandit/shared';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Download, RefreshCw, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api } from '@/lib/api';
import { bookingStatusLabel, bookingStatusVariant, paymentStatusLabel } from '@/lib/booking-utils';
import { formatCurrency, formatDate, localized } from '@/lib/utils';
import type { AdminBooking } from '@/types/api';

export default function AdminBookingsPage() {
  const t = useTranslations('admin.bookings.list');
  const tc = useTranslations('admin.common');
  const locale = useLocale();
  const [items, setItems] = useState<AdminBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search) params.set('search', search);
      if (status !== 'all') params.set('status', status);
      if (paymentStatus !== 'all') params.set('paymentStatus', paymentStatus);
      const { data, meta } = await api.get<AdminBooking[]>(`/bookings/admin/all?${params.toString()}`);
      setItems(data);
      setTotal(meta?.total ?? data.length);
      setTotalPages(meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load bookings');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  function exportCsv() {
    const header = ['Booking ID', 'Devotee', 'Phone', 'Puja', 'Puja date', 'Amount', 'Status', 'Payment'];
    const rows = items.map((booking) => [
      booking.bookingId,
      booking.devotee?.name ?? '',
      booking.devotee?.phone ?? '',
      booking.puja?.name?.en ?? '',
      booking.pujaDate?.slice(0, 10) ?? '',
      booking.amount?.totalAmount ?? 0,
      booking.status,
      booking.paymentStatus,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `bookings-page-${page}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t('title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={items.length === 0}>
            <Download className="h-3.5 w-3.5" /> {t('exportCsv')}
          </Button>
          <Button variant="outline" size="icon" onClick={() => void load()} aria-label={tc('refresh')}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          className="relative w-full max-w-sm"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={t('searchPlaceholder')} className="pl-9" />
        </form>
        <Select
          value={status}
          onValueChange={(value) => {
            setPage(1);
            setStatus(value);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allStatuses')}</SelectItem>
            {BOOKING_STATUSES.map((entry) => (
              <SelectItem key={entry} value={entry}>
                {bookingStatusLabel(entry, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={paymentStatus}
          onValueChange={(value) => {
            setPage(1);
            setPaymentStatus(value);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Payment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allPayments')}</SelectItem>
            {['unpaid', 'advance_paid', 'paid', 'failed', 'refund_pending', 'refunded'].map((entry) => (
              <SelectItem key={entry} value={entry}>
                {paymentStatusLabel(entry)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-5 rounded-lg border bg-card">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">{t('noMatch')}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('booking')}</TableHead>
                <TableHead>{t('devotee')}</TableHead>
                <TableHead>{t('puja')}</TableHead>
                <TableHead>{t('pujaDate')}</TableHead>
                <TableHead>{t('amount')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead>{t('payment')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((booking) => (
                <TableRow key={booking._id}>
                  <TableCell>
                    <Link href={`/admin/bookings/${booking._id}`} className="font-mono text-xs text-primary hover:underline">
                      {booking.bookingId}
                    </Link>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(booking.createdAt, locale, 'd MMM HH:mm')}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{booking.devotee?.name}</p>
                    <p className="text-[10px] text-muted-foreground" dir="ltr">{booking.devotee?.phone}</p>
                  </TableCell>
                  <TableCell className="max-w-[160px] truncate text-sm">{booking.puja?.name ? localized(booking.puja.name, locale) : '—'}</TableCell>
                  <TableCell className="text-xs">{booking.pujaDate ? formatDate(booking.pujaDate, locale, 'd MMM yyyy') : '—'}</TableCell>
                  <TableCell className="text-sm">{formatCurrency(booking.amount?.totalAmount ?? 0)}</TableCell>
                  <TableCell>
                    <Badge variant={bookingStatusVariant(booking.status)}>{bookingStatusLabel(booking.status, 'en')}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={booking.paymentStatus === 'paid' ? 'success' : booking.paymentStatus === 'unpaid' ? 'muted' : 'warning'}>
                      {paymentStatusLabel(booking.paymentStatus)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t('count', { count: total })}</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label={tc('previousPage')}>
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span>
            {page} / {totalPages}
          </span>
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} aria-label={tc('nextPage')}>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
