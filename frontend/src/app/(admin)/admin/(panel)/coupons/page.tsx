'use client';

import { ResourceManager, type ResourceConfig } from '@/components/admin/resource-manager';

const config: ResourceConfig = {
  title: 'Coupon',
  endpoint: '/coupons',
  fields: [
    { name: 'code', label: 'Code', type: 'text', required: true },
    { name: 'discountType', label: 'Discount type', type: 'select', options: [{ value: 'percent', label: 'Percent' }, { value: 'fixed', label: 'Fixed amount' }], required: true },
    { name: 'value', label: 'Value', type: 'number', required: true },
    { name: 'maxDiscount', label: 'Maximum discount (₹)', type: 'number' },
    { name: 'minAmount', label: 'Minimum booking amount (₹)', type: 'number' },
    { name: 'usageLimit', label: 'Total usage limit (0 = unlimited)', type: 'number' },
    { name: 'validTo', label: 'Valid until', type: 'date' },
    { name: 'isActive', label: 'Active', type: 'boolean' },
  ],
  columns: [
    { key: 'code', label: 'Code' },
    { key: 'discountType', label: 'Type' },
    { key: 'value', label: 'Value' },
    { key: 'usedCount', label: 'Used' },
    { key: 'isActive', label: 'Active' },
  ],
};

export default function AdminCouponsPage() {
  return <ResourceManager config={config} />;
}
