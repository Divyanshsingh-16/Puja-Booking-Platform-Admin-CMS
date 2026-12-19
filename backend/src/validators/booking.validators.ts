import { z } from 'zod';
import { BOOKING_STATUSES } from '@pandit/shared';
import { emailSchema, objectIdSchema, phoneSchema } from './common.validators';

export const devoteeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: phoneSchema,
  country: z.string().trim().max(80).default('India'),
  state: z.string().trim().max(120).default(''),
  city: z.string().trim().max(120).default(''),
  gotra: z.string().trim().max(120).default(''),
  numberOfDevotees: z.coerce.number().int().min(1).max(50).default(1),
  requirements: z.string().max(2000).default(''),
  specialInstructions: z.string().max(2000).default(''),
  locale: z.enum(['en', 'hi']).default('en'),
});

export const createBookingSchema = z.object({
  pujaId: objectIdSchema,
  muhuratDateId: objectIdSchema,
  timeSlotId: objectIdSchema,
  devotee: devoteeSchema,
  paymentMode: z.enum(['advance', 'full']).default('advance'),
  couponCode: z.string().trim().max(40).optional(),
  termsAccepted: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms and cancellation policy' }) }),
});

export const lookupBookingSchema = z.object({
  bookingId: z.string().trim().min(4).max(40),
  phone: phoneSchema,
});

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(200).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
  paymentStatus: z.enum(['unpaid', 'advance_paid', 'paid', 'failed', 'refund_pending', 'refunded']).optional(),
  puja: objectIdSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  note: z.string().max(2000).optional(),
});

export const updateBookingNotesSchema = z.object({
  adminNotes: z.string().max(4000),
});

export const cancelBookingSchema = z.object({
  phone: phoneSchema,
  reason: z.string().trim().min(3).max(2000),
});

export const rescheduleRequestSchema = z.object({
  phone: phoneSchema,
  requestedDate: z.coerce.date().optional(),
  requestedTimeSlot: objectIdSchema.optional(),
  reason: z.string().trim().min(3).max(1000),
});

export const approveRescheduleSchema = z.object({
  timeSlotId: objectIdSchema,
  note: z.string().max(1000).optional(),
});
