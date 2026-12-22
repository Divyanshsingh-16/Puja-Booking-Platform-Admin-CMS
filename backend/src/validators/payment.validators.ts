import { z } from 'zod';
import { objectIdSchema, phoneSchema } from './common.validators';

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
