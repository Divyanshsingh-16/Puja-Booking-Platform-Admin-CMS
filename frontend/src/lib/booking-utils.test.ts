import { describe, expect, it } from 'vitest';
import { bookingStatusLabel, bookingStatusVariant } from './booking-utils';

describe('booking utils', () => {
  it('returns translated status labels with English fallback', () => {
    expect(bookingStatusLabel('confirmed', 'en')).toBe('Confirmed');
    expect(bookingStatusLabel('confirmed', 'hi')).toBe('पुष्ट');
    expect(bookingStatusLabel('pending_payment', 'hi')).toBe('भुगतान लंबित');
  });

  it('falls back gracefully for unknown statuses', () => {
    expect(bookingStatusLabel('some_new_status', 'en')).toBe('some new status');
  });

  it('maps statuses to badge variants', () => {
    expect(bookingStatusVariant('confirmed')).toBe('success');
    expect(bookingStatusVariant('cancelled')).toBe('destructive');
    expect(bookingStatusVariant('pending_payment')).toBe('warning');
    expect(bookingStatusVariant('completed')).toBe('gold');
  });
});
