'use client';

import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReadOnlyTable } from '@/components/admin/read-only-table';
import { openReceipt } from '@/lib/receipt';
import { formatCurrency } from '@/lib/utils';

export default function AdminPaymentsPage() {
  return (
    <ReadOnlyTable
      title="Payments"
      description="Gateway transactions. Receipts are generated from captured payment records."
      endpoint="/payments/admin/all"
      columns={[
        {
          key: 'booking.bookingId',
          label: 'Booking',
          render: (item) => (
            <span className="font-mono text-xs">{String((item.booking as { bookingId?: string } | null)?.bookingId ?? '—')}</span>
          ),
        },
        {
          key: 'customer.name',
          label: 'Customer',
          render: (item) => String((item.customer as { name?: string } | null)?.name ?? '—'),
        },
        { key: 'amount', label: 'Amount', render: (item) => formatCurrency(Number(item.amount ?? 0)) },
        { key: 'mode', label: 'Mode' },
        { key: 'status', label: 'Status' },
        { key: 'razorpayPaymentId', label: 'Gateway payment' },
        { key: 'createdAt', label: 'Created' },
        {
          key: 'receipt',
          label: 'Receipt',
          render: (item) => (
            <Button variant="outline" size="sm" onClick={() => void openReceipt(String(item._id))}>
              <Download className="h-3.5 w-3.5" /> Receipt
            </Button>
          ),
        },
      ]}
      emptyMessage="No payments recorded yet."
    />
  );
}
