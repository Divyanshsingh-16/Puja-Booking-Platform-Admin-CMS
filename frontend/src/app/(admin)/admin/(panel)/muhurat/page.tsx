'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Muhurat Date',
  description:
    'Panchang details are entered manually after verification - never generated. Booked counts are managed by the booking engine.',
  endpoint: '/muhurat',
  listEndpoint: '/muhurat/admin/all',
  fields: [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'capacity', label: 'Daily capacity', type: 'number', required: true },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'available', label: 'Available' },
        { value: 'special', label: 'Special Muhurat' },
        { value: 'fully_booked', label: 'Fully booked' },
        { value: 'unavailable', label: 'Unavailable' },
      ],
    },
    { name: 'muhuratStart', label: 'Muhurat start', type: 'time' },
    { name: 'muhuratEnd', label: 'Muhurat end', type: 'time' },
    { name: 'tithi', label: 'Tithi', type: 'bilingual' },
    { name: 'nakshatra', label: 'Nakshatra', type: 'bilingual' },
    { name: 'festival', label: 'Festival / occasion', type: 'bilingual' },
    { name: 'isSpecial', label: 'Special date', type: 'boolean' },
    { name: 'isBlocked', label: 'Blocked', type: 'boolean' },
    { name: 'isPublished', label: 'Published', type: 'boolean' },
    { name: 'instructions', label: 'Instructions for devotees', type: 'bilingual-textarea' },
    { name: 'adminNotes', label: 'Internal notes', type: 'textarea' },
  ],
  columns: [
    { key: 'date', label: 'Date' },
    { key: 'tithi', label: 'Tithi' },
    { key: 'muhuratStart', label: 'Start' },
    { key: 'muhuratEnd', label: 'End' },
    { key: 'bookedCount', label: 'Booked' },
    { key: 'capacity', label: 'Capacity' },
    { key: 'status', label: 'Status' },
    { key: 'isPublished', label: 'Published' },
  ],
};

export default function AdminMuhuratPage() {
  return <ResourceManager config={config} />;
}
