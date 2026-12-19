'use client';

import { ReadOnlyTable } from '@/components/admin/read-only-table';

export default function AdminNotificationsPage() {
  return (
    <ReadOnlyTable
      title="Notifications"
      description="Outbox for email and WhatsApp messages. 'Skipped' means the provider is not configured - delivery was not simulated."
      endpoint="/notifications"
      columns={[
        { key: 'channel', label: 'Channel' },
        { key: 'event', label: 'Event' },
        { key: 'recipient', label: 'Recipient' },
        { key: 'status', label: 'Status' },
        { key: 'error', label: 'Error' },
        { key: 'createdAt', label: 'Created' },
      ]}
      emptyMessage="No notifications yet."
    />
  );
}
