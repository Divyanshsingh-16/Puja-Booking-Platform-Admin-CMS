'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  IndianRupee,
  Loader2,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/admin/stat-card';
import { api } from '@/lib/api';
import { bookingStatusVariant, bookingStatusLabel } from '@/lib/booking-utils';
import { formatCurrency, formatDate, localized } from '@/lib/utils';
import type { DashboardReport } from '@/types/api';

const PIE_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

export default function AdminDashboardPage() {
  const locale = useLocale();
  const t = useTranslations('admin.dashboard');
  const [data, setData] = useState<DashboardReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: report } = await api.get<DashboardReport>('/reports/dashboard');
      setData(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div>
        <Skeleton className="h-9 w-64" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-destructive/30 p-8 text-center">
        <p className="text-sm text-destructive">{error || 'Dashboard unavailable'}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
          Try again
        </Button>
      </div>
    );
  }

  const { summary, charts } = data;
  const monthly = charts.monthly.map((item) => ({
    month: item._id.slice(5),
    bookings: item.bookings,
    revenue: item.revenue,
  }));
  const statusData = charts.statusDistribution.map((item) => ({
    name: bookingStatusLabel(item._id, locale),
    value: item.count,
  }));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t('title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="h-3.5 w-3.5" /> {t('refresh')}
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('totalBookings')} value={summary.totalBookings} icon={ClipboardList} />
        <StatCard label={t('todayBookings')} value={summary.todayBookings} icon={CalendarCheck} tone="gold" />
        <StatCard label={t('pendingReview')} value={summary.pendingBookings} icon={Loader2} tone="warning" />
        <StatCard label={t('confirmed')} value={summary.confirmedBookings} icon={CalendarDays} tone="success" />
        <StatCard label={t('completed')} value={summary.completedBookings} icon={TrendingUp} tone="success" />
        <StatCard label={t('cancelledRejected')} value={summary.cancelledBookings} icon={Users} />
        <StatCard label={t('totalRevenue')} value={formatCurrency(summary.totalRevenue)} icon={IndianRupee} tone="gold" />
        <StatCard label={t('pendingPayments')} value={summary.pendingPayments} icon={Wallet} tone="warning" />
      </div>

      {summary.upcomingPujaDates === 0 ? (
        <p className="mt-4 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
          {t('noUpcomingDates')} <Link href="/admin/muhurat" className="underline">{t('muhuratCalendar')}</Link> {t('noUpcomingDatesSuffix')}
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('monthlyBookings')}</p>
          {monthly.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">{t('noBookings')}</p>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={11} allowDecimals={false} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="bookings" fill="hsl(var(--gold))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('monthlyRevenue')}</p>
          {monthly.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">{t('noRevenue')}</p>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('pujaWiseBookings')}</p>
          {charts.pujaDistribution.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">{t('noBookings')}</p>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.pujaDistribution.map((item) => ({ name: item.name ? localized(item.name, locale) || 'Unknown' : 'Unknown', count: item.count }))} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" fontSize={11} allowDecimals={false} stroke="hsl(var(--muted-foreground))" />
                  <YAxis type="category" dataKey="name" width={120} fontSize={10} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="count" fill="hsl(var(--saffron))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('statusDistribution')}</p>
          {statusData.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">{t('noBookings')}</p>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={false}>
                    {statusData.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('recentBookings')}</p>
            <Link href="/admin/bookings" className="text-xs text-primary hover:underline">
              {t('viewAll')}
            </Link>
          </div>
          {data.recentBookings.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">{t('noBookings')}</p>
          ) : (
            <ul className="divide-y">
              {data.recentBookings.map((booking) => (
                <li key={booking._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/bookings/${booking._id}`} className="font-mono text-xs text-primary hover:underline">
                      {booking.bookingId}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {booking.devotee?.name} · {booking.puja?.name ? localized(booking.puja.name, locale) : 'Puja'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{formatDate(booking.pujaDate, locale, 'd MMM')}</span>
                    <Badge variant={bookingStatusVariant(booking.status)}>{bookingStatusLabel(booking.status, locale)}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('recentCustomers')}</p>
            </div>
            {data.recentCustomers.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">{t('noCustomers')}</p>
            ) : (
              <ul className="divide-y">
                {data.recentCustomers.map((customer) => (
                  <li key={customer._id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="truncate">{customer.name}</span>
                    <span className="text-xs text-muted-foreground" dir="ltr">
                      {customer.phone}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('recentActivity')}</p>
            </div>
            {data.recentActivities.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">{t('noActivity')}</p>
            ) : (
              <ul className="divide-y">
                {data.recentActivities.map((activity) => (
                  <li key={activity._id} className="px-4 py-2.5 text-xs">
                    <span className="font-medium">{activity.action}</span> · {activity.resource}
                    <p className="mt-0.5 text-muted-foreground">
                      {activity.actorEmail} · {formatDate(activity.createdAt, locale, 'd MMM HH:mm')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
