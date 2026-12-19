'use client';

import { ReadOnlyTable } from '@/components/admin/read-only-table';

export default function AdminCustomersPage() {
  return (
    <ReadOnlyTable
      title="Customers"
      description="Devotee records created from bookings and registrations."
      endpoint="/customers"
      searchable
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'phone', label: 'Phone' },
        { key: 'email', label: 'Email' },
        { key: 'city', label: 'City' },
        { key: 'totalBookings', label: 'Bookings' },
        { key: 'lastBookingAt', label: 'Last booking' },
        { key: 'createdAt', label: 'Created' },
      ]}
      emptyMessage="No customers yet."
    />
  );
}
