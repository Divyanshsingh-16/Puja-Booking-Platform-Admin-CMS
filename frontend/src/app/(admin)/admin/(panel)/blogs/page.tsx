'use client';

import { ResourceManager, labelFromName, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Blog Article',
  description: 'Write and publish bilingual articles. Hindi translations are never auto-published.',
  endpoint: '/blogs',
  searchable: true,
  fields: [
    { name: 'title', label: 'Title', type: 'bilingual', required: true },
    { name: 'slug', label: 'Slug', type: 'text' },
    { name: 'category', label: 'Category', type: 'select', optionsUrl: '/blog-categories/admin/all', optionLabel: labelFromName, required: true },
    { name: 'excerpt', label: 'Excerpt', type: 'bilingual-textarea' },
    { name: 'content', label: 'Content (Markdown)', type: 'bilingual-textarea', helper: 'Markdown is rendered safely without raw HTML.' },
    { name: 'authorName', label: 'Author name', type: 'text' },
    { name: 'tags', label: 'Tags', type: 'tags' },
    { name: 'readingMinutes', label: 'Reading minutes', type: 'number' },
    { name: 'publishedAt', label: 'Publish date', type: 'date' },
    { name: 'isFeatured', label: 'Featured', type: 'boolean' },
    { name: 'isPublished', label: 'Published', type: 'boolean' },
  ],
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'category.name', label: 'Category' },
    { key: 'isPublished', label: 'Published' },
    { key: 'publishedAt', label: 'Published at' },
  ],
};

export default function AdminBlogsPage() {
  return <ResourceManager config={config} />;
}
