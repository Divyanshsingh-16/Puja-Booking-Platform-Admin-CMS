'use client';

import { useCallback, useEffect, useState } from 'react';
import { BarChart3, IndianRupee, ReceiptText, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/admin/stat-card';
import { api } from '@/lib/api';
import { useAdminI18n } from '@/lib/admin-i18n';
import { formatCurrency } from '@/lib/utils';

interface RevenueReport {
  payments: { _id: string; count: number; amount: number }[];
  refunds: { _id: string; count: number; amount: number }[];
  byPuja: { puja?: { en?: string; hi?: string }; amount: number; count: number }[];
}

export default function AdminReportsPage() {
  const { tr } = useAdminI18n();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<RevenueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const { data } = await api.get<RevenueReport>(`/reports/revenue?${params.toString()}`);
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load report');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const collected = (report?.payments ?? []).reduce((sum, entry) => sum + entry.amount, 0);
  const refundRelated = (report?.refunds ?? []).reduce((sum, entry) => sum + entry.amount, 0);
  const maxPuja = Math.max(1, ...(report?.byPuja ?? []).map((entry) => entry.amount));

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr('Reports')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Revenue figures are based on recorded gateway/manual payments - not estimates.</p>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">From</Label>
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="w-40" />
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">To</Label>
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="w-40" />
        </div>
        <Button variant="outline" onClick={() => void load()}>
          Apply
        </Button>
        <Button variant="ghost" onClick={() => { setFrom(''); setTo(''); }}>
          Clear
        </Button>
      </div>

      {loading ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : error ? (
        <p className="mt-5 rounded-md border border-destructive/30 p-4 text-sm text-destructive">{error}</p>
      ) : (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <StatCard label="Collected on paid bookings" value={formatCurrency(collected)} icon={IndianRupee} tone="gold" />
            <StatCard label="Bookings in refund status" value={formatCurrency(refundRelated)} icon={RotateCcw} tone="warning" hint="Not necessarily refunded yet" />
            <StatCard label="Pujas with revenue" value={(report?.byPuja ?? []).length} icon={BarChart3} tone="success" />
          </div>

          <div className="mt-6 rounded-lg border bg-card">
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <ReceiptText className="h-4 w-4 text-gold" />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Revenue by puja</p>
            </div>
            {!report || report.byPuja.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No paid bookings in this period.</p>
            ) : (
              <ul className="divide-y">
                {report.byPuja.map((entry, index) => (
                  <li key={index} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span>{entry.puja?.en ?? entry.puja?.hi ?? 'Unknown puja'}</span>
                      <span className="font-medium">{formatCurrency(entry.amount)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${Math.round((entry.amount / maxPuja) * 100)}%` }} />
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">{entry.count} booking(s)</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
