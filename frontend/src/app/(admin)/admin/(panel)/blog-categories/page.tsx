'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Blog Category',
  endpoint: '/blog-categories',
  fields: [
    { name: 'name', label: 'Name', type: 'bilingual', required: true },
    { name: 'slug', label: 'Slug', type: 'text' },
    { name: 'description', label: 'Description', type: 'bilingual-textarea' },
    { name: 'isActive', label: 'Active', type: 'boolean' },
  ],
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'slug', label: 'Slug' },
    { key: 'isActive', label: 'Active' },
  ],
};

export default function AdminBlogCategoriesPage() {
  return <ResourceManager config={config} />;
}
