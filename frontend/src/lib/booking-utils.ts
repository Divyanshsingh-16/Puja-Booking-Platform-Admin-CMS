import { BOOKING_STATUS_LABELS, pickTranslation, type BookingStatus, type Locale } from '@pandit/shared';

export function bookingStatusLabel(status: string, locale: string): string {
  const entry = BOOKING_STATUS_LABELS[status as BookingStatus];
  if (!entry) return status.replace(/_/g, ' ');
  return pickTranslation(entry, locale as Locale) || status.replace(/_/g, ' ');
}

export function bookingStatusVariant(status: string): 'success' | 'warning' | 'destructive' | 'gold' | 'muted' | 'secondary' {
  switch (status) {
    case 'confirmed':
      return 'success';
    case 'completed':
      return 'gold';
    case 'cancelled':
    case 'rejected':
      return 'destructive';
    case 'pending_verification':
    case 'new':
    case 'reschedule_requested':
      return 'warning';
    default:
      return 'secondary';
  }
}
