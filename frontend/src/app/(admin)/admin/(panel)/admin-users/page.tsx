'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Admin User',
  description: 'Staff accounts and roles. Permissions are enforced by the API, not just the UI.',
  endpoint: '/admin-users',
  listEndpoint: '/admin-users',
  canDelete: false,
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'email', label: 'Email', type: 'text', required: true, createOnly: true },
    { name: 'password', label: 'Temporary password', type: 'password', createOnly: true, helper: 'Minimum 8 characters. The user should change it after signing in.' },
    {
      name: 'role',
      label: 'Role',
      type: 'select',
      required: true,
      options: [
        { value: 'super_admin', label: 'Super admin' },
        { value: 'booking_manager', label: 'Booking manager' },
        { value: 'content_manager', label: 'Content manager' },
        { value: 'calendar_manager', label: 'Calendar manager' },
        { value: 'finance_manager', label: 'Finance manager' },
      ],
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'disabled', label: 'Disabled' },
      ],
    },
    { name: 'phone', label: 'Phone', type: 'text' },
  ],
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role' },
    { key: 'status', label: 'Status' },
    { key: 'lastLoginAt', label: 'Last login' },
  ],
};

export default function AdminUsersPage() {
  return <ResourceManager config={config} />;
}
