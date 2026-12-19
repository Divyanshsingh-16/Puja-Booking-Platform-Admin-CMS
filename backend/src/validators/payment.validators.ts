import { z } from 'zod';
import { objectIdSchema, phoneSchema } from './common.validators';

export const createOrderSchema = z.object({
  bookingId: objectIdSchema,
  mode: z.enum(['advance', 'full']).default('advance'),
  phone: phoneSchema.optional(),
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(4),
  razorpayPaymentId: z.string().min(4),
  razorpaySignature: z.string().min(10),
});

export const createRefundSchema = z.object({
  bookingId: objectIdSchema,
  amount: z.coerce.number().positive(),
  reason: z.string().trim().min(3).max(2000),
});

export const customerRefundRequestSchema = createRefundSchema.extend({
  phone: phoneSchema,
});

export const rejectRefundSchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});
