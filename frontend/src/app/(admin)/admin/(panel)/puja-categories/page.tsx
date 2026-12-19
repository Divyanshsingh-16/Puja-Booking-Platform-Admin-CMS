'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Puja Category',
  description: 'Group puja services into categories shown on the public website.',
  endpoint: '/puja-categories',
  fields: [
    { name: 'name', label: 'Name', type: 'bilingual', required: true },
    { name: 'slug', label: 'Slug', type: 'text', helper: 'Leave empty to generate from the English name.' },
    { name: 'description', label: 'Description', type: 'bilingual-textarea' },
    { name: 'sortOrder', label: 'Sort order', type: 'number' },
    { name: 'isActive', label: 'Active', type: 'boolean' },
  ],
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'slug', label: 'Slug' },
    { key: 'sortOrder', label: 'Order' },
    { key: 'isActive', label: 'Active' },
  ],
};

export default function AdminPujaCategoriesPage() {
  return <ResourceManager config={config} />;
}
