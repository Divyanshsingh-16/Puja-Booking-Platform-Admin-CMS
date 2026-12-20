'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAdminI18n } from '@/lib/admin-i18n';

interface RefundRow {
  _id: string;
  amount: number;
  reason: string;
  status: string;
  createdAt: string;
  razorpayRefundId?: string | null;
  failureReason?: string;
  booking?: { bookingId?: string; devotee?: { name?: string } } | null;
  payment?: { amount?: number; razorpayPaymentId?: string } | null;
}

const STATUS_VARIANT: Record<string, 'warning' | 'success' | 'destructive' | 'muted' | 'gold'> = {
  requested: 'warning',
  approved: 'gold',
  processing: 'gold',
  processed: 'success',
  rejected: 'destructive',
  failed: 'destructive',
};

export default function AdminRefundsPage() {
  const { tr } = useAdminI18n();
  const [items, setItems] = useState<RefundRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<RefundRow[]>('/payments/refunds/admin/all?limit=50');
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load refunds');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(id: string, action: 'approve' | 'process' | 'reject', reason?: string) {
    setBusyId(id);
    try {
      if (action === 'approve') await api.post(`/payments/refunds/admin/${id}/approve`);
      if (action === 'process') await api.post(`/payments/refunds/admin/${id}/process`);
      if (action === 'reject') await api.post(`/payments/refunds/admin/${id}/reject`, { reason });
      toast.success(`Refund ${action === 'process' ? 'submitted to gateway' : action + 'd'}`);
      setRejectingId('');
      setRejectReason('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Refund action failed');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr('Refunds')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Refunds are only processed through the payment gateway when it is configured. Nothing is marked refunded manually.
          </p>
        </div>
        <Button variant="outline" size="icon" onClick={() => void load()} aria-label="Refresh">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-5 rounded-lg border bg-card">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10" />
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
          <p className="p-10 text-center text-sm text-muted-foreground">No refund requests yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((refund) => (
                <TableRow key={refund._id}>
                  <TableCell>
                    <span className="font-mono text-xs">{refund.booking?.bookingId ?? '—'}</span>
                    <p className="text-[10px] text-muted-foreground">{refund.booking?.devotee?.name}</p>
                  </TableCell>
                  <TableCell className="text-sm">{formatCurrency(refund.amount)}</TableCell>
                  <TableCell className="max-w-[240px] text-xs text-muted-foreground">
                    {refund.reason}
                    {refund.failureReason ? <p className="text-destructive">{refund.failureReason}</p> : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[refund.status] ?? 'muted'}>{refund.status}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{formatDate(refund.createdAt, 'en', 'd MMM yyyy')}</TableCell>
                  <TableCell className="text-right">
                    {rejectingId === refund._id ? (
                      <div className="flex items-center justify-end gap-1">
                        <Input
                          value={rejectReason}
                          onChange={(event) => setRejectReason(event.target.value)}
                          placeholder="Rejection reason"
                          className="h-8 w-40 text-xs"
                        />
                        <Button size="sm" variant="destructive" disabled={!rejectReason.trim() || busyId === refund._id} onClick={() => void act(refund._id, 'reject', rejectReason)}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-1">
                        {refund.status === 'requested' ? (
                          <>
                            <Button size="sm" variant="outline" disabled={busyId === refund._id} onClick={() => void act(refund._id, 'approve')}>
                              {busyId === refund._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Approve
                            </Button>
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setRejectingId(refund._id)}>
                              <X className="h-3.5 w-3.5" /> Reject
                            </Button>
                          </>
                        ) : null}
                        {refund.status === 'approved' ? (
                          <Button size="sm" disabled={busyId === refund._id} onClick={() => void act(refund._id, 'process')}>
                            {busyId === refund._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Process refund
                          </Button>
                        ) : null}
                        {refund.status === 'processed' ? (
                          <span className="font-mono text-[10px] text-muted-foreground">{refund.razorpayRefundId ?? 'done'}</span>
                        ) : null}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
