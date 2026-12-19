'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'FAQ',
  description: 'Manage frequently asked questions shown across the website.',
  endpoint: '/faqs',
  fields: [
    { name: 'question', label: 'Question', type: 'bilingual', required: true },
    { name: 'answer', label: 'Answer', type: 'bilingual-textarea', required: true },
    { name: 'category', label: 'Category key', type: 'text', helper: 'e.g. booking, puja, travel, payments' },
    { name: 'sortOrder', label: 'Sort order', type: 'number' },
    { name: 'isPublished', label: 'Published', type: 'boolean' },
  ],
  columns: [
    { key: 'question', label: 'Question' },
    { key: 'category', label: 'Category' },
    { key: 'sortOrder', label: 'Order' },
    { key: 'isPublished', label: 'Published' },
  ],
};

export default function AdminFaqsPage() {
  return <ResourceManager config={config} />;
}
