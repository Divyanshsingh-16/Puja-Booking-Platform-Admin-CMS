'use client';

import { useCallback, useEffect, useState } from 'react';
import { BarChart3, CalendarCheck, ClipboardList, RefreshCw, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/admin/stat-card';
import { api } from '@/lib/api';
import { bookingStatusLabel } from '@/lib/booking-utils';
import type { DashboardReport } from '@/types/api';

export default function AdminReportsPage() {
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
      setError(err instanceof Error ? err.message : 'Could not load reports');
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
        <Skeleton className="h-9 w-48" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-destructive/30 p-8 text-center">
        <p className="text-sm text-destructive">{error || 'Reports unavailable'}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
          Try again
        </Button>
      </div>
    );
  }

  const { summary, charts } = data;
  const totalStatus = charts.statusDistribution.reduce((sum, entry) => sum + entry.count, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Booking activity only - the platform does not process or track money.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total bookings" value={summary.totalBookings} icon={ClipboardList} />
        <StatCard label="Today" value={summary.todayBookings} icon={CalendarCheck} tone="gold" />
        <StatCard label="Pending review" value={summary.pendingBookings} icon={Users} tone="warning" />
        <StatCard label="Confirmed" value={summary.confirmedBookings} icon={BarChart3} tone="success" />
        <StatCard label="Completed" value={summary.completedBookings} tone="success" />
        <StatCard label="Cancelled / rejected" value={summary.cancelledBookings} />
        <StatCard label="Upcoming Muhurat dates" value={summary.upcomingPujaDates} tone="gold" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card">
          <p className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Booking status breakdown
          </p>
          {charts.statusDistribution.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No bookings yet.</p>
          ) : (
            <ul className="divide-y">
              {charts.statusDistribution.map((entry) => (
                <li key={entry._id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span>{bookingStatusLabel(entry._id, 'en')}</span>
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-gold"
                        style={{ width: `${totalStatus ? Math.round((entry.count / totalStatus) * 100) : 0}%` }}
                      />
                    </span>
                    <span className="w-8 text-right font-medium">{entry.count}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border bg-card">
          <p className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Bookings by puja
          </p>
          {charts.pujaDistribution.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No bookings yet.</p>
          ) : (
            <ul className="divide-y">
              {charts.pujaDistribution.map((entry, index) => (
                <li key={index} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span>{entry.name?.en ?? entry.name?.hi ?? 'Unknown puja'}</span>
                  <span className="font-medium">{entry.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
