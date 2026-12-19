'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Page',
  description: 'CMS pages such as privacy policy, terms and temple information.',
  endpoint: '/pages',
  searchable: true,
  fields: [
    { name: 'slug', label: 'Slug', type: 'text', required: true },
    { name: 'title', label: 'Title', type: 'bilingual', required: true },
    { name: 'content', label: 'Content (Markdown)', type: 'bilingual-textarea', required: true },
    { name: 'isPublished', label: 'Published', type: 'boolean' },
  ],
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'slug', label: 'Slug' },
    { key: 'isPublished', label: 'Published' },
    { key: 'updatedAt', label: 'Updated' },
  ],
};

export default function AdminPagesPage() {
  return <ResourceManager config={config} />;
}
