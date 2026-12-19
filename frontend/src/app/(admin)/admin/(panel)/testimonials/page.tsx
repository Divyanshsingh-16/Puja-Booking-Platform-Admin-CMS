'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Testimonial',
  description: 'Moderate devotee testimonials. Only approved entries are public; verified labels require a real booking.',
  endpoint: '/testimonials',
  listEndpoint: '/testimonials/admin/all',
  itemEndpoint: (id) => `/testimonials/admin/${id}`,
  canCreate: false,
  fields: [
    { name: 'name', label: 'Devotee name', type: 'text' },
    { name: 'rating', label: 'Rating (1-5)', type: 'number' },
    { name: 'message', label: 'Message', type: 'bilingual-textarea' },
    { name: 'isApproved', label: 'Approved (public)', type: 'boolean' },
    { name: 'isFeatured', label: 'Featured', type: 'boolean' },
  ],
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'message', label: 'Message' },
    { key: 'rating', label: 'Rating' },
    { key: 'isVerified', label: 'Verified' },
    { key: 'isApproved', label: 'Approved' },
    { key: 'isFeatured', label: 'Featured' },
  ],
};

export default function AdminTestimonialsPage() {
  return <ResourceManager config={config} />;
}
