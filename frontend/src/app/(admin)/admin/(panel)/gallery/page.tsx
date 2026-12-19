'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Gallery Item',
  description: 'Publish images and YouTube videos. Media URLs come from the Media Library or Cloudinary.',
  endpoint: '/gallery',
  fields: [
    { name: 'title', label: 'Title', type: 'bilingual', required: true },
    { name: 'type', label: 'Type', type: 'select', options: [{ value: 'image', label: 'Image' }, { value: 'video', label: 'Video' }] },
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      options: [
        { value: 'puja', label: 'Puja' },
        { value: 'temple', label: 'Temple' },
        { value: 'pandit', label: 'Pandit Ji' },
        { value: 'videos', label: 'Videos' },
        { value: 'other', label: 'Other' },
      ],
    },
    { name: 'media.url', label: 'Media URL', type: 'text', required: true, helper: 'Upload a file in Media Library, then paste its URL.' },
    { name: 'media.alt.en', label: 'Alt text (English)', type: 'text' },
    { name: 'media.alt.hi', label: 'Alt text (Hindi)', type: 'text' },
    { name: 'youtubeId', label: 'YouTube video ID', type: 'text', helper: 'For video items, e.g. dQw4w9WgXcQ.' },
    { name: 'sortOrder', label: 'Sort order', type: 'number' },
    { name: 'isPublished', label: 'Published', type: 'boolean' },
  ],
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'type', label: 'Type' },
    { key: 'category', label: 'Category' },
    { key: 'media.url', label: 'Media' },
    { key: 'isPublished', label: 'Published' },
  ],
};

export default function AdminGalleryPage() {
  return <ResourceManager config={config} />;
}
