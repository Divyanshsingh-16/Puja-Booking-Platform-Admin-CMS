'use client';

import { ResourceManager, labelFromName, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Puja Service',
  description: 'Create and publish puja services with bilingual content, pricing and duration.',
  endpoint: '/pujas',
  searchable: true,
  fields: [
    { name: 'name', label: 'Name', type: 'bilingual', required: true },
    { name: 'slug', label: 'Slug', type: 'text', helper: 'Leave empty to generate from the English name.' },
    { name: 'category', label: 'Category', type: 'select', optionsUrl: '/puja-categories/admin/all', optionLabel: labelFromName, required: true },
    { name: 'shortDescription', label: 'Short description', type: 'bilingual-textarea', required: true },
    { name: 'description', label: 'Description', type: 'bilingual-textarea', required: true },
    { name: 'significance', label: 'Significance', type: 'bilingual-textarea' },
    { name: 'preparation', label: 'Preparation instructions', type: 'bilingual-textarea' },
    { name: 'durationMinutes', label: 'Duration (minutes)', type: 'number', required: true },
    { name: 'price', label: 'Price (₹)', type: 'number', required: true },
    { name: 'advanceAmount', label: 'Advance amount (₹)', type: 'number', helper: '0 uses the global advance percentage.' },
    { name: 'priceOnRequest', label: 'Price on request', type: 'boolean' },
    { name: 'isFeatured', label: 'Featured', type: 'boolean' },
    { name: 'isPublished', label: 'Published', type: 'boolean' },
    { name: 'sortOrder', label: 'Sort order', type: 'number' },
  ],
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'category.name', label: 'Category' },
    { key: 'durationMinutes', label: 'Duration' },
    {
      key: 'price',
      label: 'Price',
      render: (item) => (item.priceOnRequest ? 'On request' : `₹${String(item.price ?? 0)}`),
    },
    { key: 'isPublished', label: 'Published' },
    { key: 'isFeatured', label: 'Featured' },
  ],
};

export default function AdminPujasPage() {
  return <ResourceManager config={config} />;
}
