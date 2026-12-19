'use client';

import { ReadOnlyTable } from '@/components/admin/read-only-table';

export default function AdminAuditLogsPage() {
  return (
    <ReadOnlyTable
      title="Audit Logs"
      description="Sensitive admin actions with actor, resource and redacted before/after snapshots."
      endpoint="/audit-logs"
      searchable
      columns={[
        { key: 'actorEmail', label: 'Actor' },
        { key: 'action', label: 'Action' },
        { key: 'resource', label: 'Resource' },
        { key: 'resourceId', label: 'Resource ID' },
        { key: 'ip', label: 'IP' },
        { key: 'createdAt', label: 'When' },
      ]}
      emptyMessage="No audit entries yet."
    />
  );
}
