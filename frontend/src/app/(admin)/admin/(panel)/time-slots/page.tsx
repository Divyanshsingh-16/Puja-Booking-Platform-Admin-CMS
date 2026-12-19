'use client';

import { ResourceManager, labelFromDate, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Time Slot',
  description: 'Slots belong to a Muhurat date. Capacity is enforced atomically during booking.',
  endpoint: '/time-slots',
  listEndpoint: '/time-slots',
  fields: [
    { name: 'muhuratDate', label: 'Muhurat date', type: 'select', optionsUrl: '/muhurat/admin/all?limit=100', optionLabel: labelFromDate, required: true },
    { name: 'startTime', label: 'Start time', type: 'time', required: true },
    { name: 'endTime', label: 'End time', type: 'time', required: true },
    { name: 'capacity', label: 'Capacity', type: 'number' },
    { name: 'isActive', label: 'Active', type: 'boolean' },
  ],
  columns: [
    { key: 'muhuratDate', label: 'Muhurat date' },
    { key: 'startTime', label: 'Start' },
    { key: 'endTime', label: 'End' },
    { key: 'capacity', label: 'Capacity' },
    { key: 'bookedCount', label: 'Booked' },
    { key: 'isActive', label: 'Active' },
  ],
};

export default function AdminTimeSlotsPage() {
  return <ResourceManager config={config} />;
}
