'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Enquiry',
  endpoint: '/enquiries',
  listEndpoint: '/enquiries/admin/all',
  itemEndpoint: (id) => `/enquiries/admin/${id}`,
  canCreate: false,
  fields: [
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'new', label: 'New' },
        { value: 'read', label: 'Read' },
        { value: 'replied', label: 'Replied' },
        { value: 'closed', label: 'Closed' },
      ],
    },
    { name: 'adminNotes', label: 'Internal notes', type: 'textarea' },
  ],
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'subject', label: 'Subject' },
    { key: 'status', label: 'Status' },
    { key: 'createdAt', label: 'Received' },
  ],
};

export default function AdminEnquiriesPage() {
  return <ResourceManager config={config} />;
}
