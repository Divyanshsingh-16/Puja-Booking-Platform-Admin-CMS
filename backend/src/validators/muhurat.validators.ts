import { z } from 'zod';
import { MUHURAT_STATUSES } from '@pandit/shared';
import { bilingualSchema, objectIdSchema } from './common.validators';

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format');

export const calendarQuerySchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  puja: objectIdSchema.optional(),
});

export const createMuhuratSchema = z.object({
  date: z.coerce.date(),
  tithi: bilingualSchema.optional(),
  nakshatra: bilingualSchema.optional(),
  muhuratStart: timeSchema.or(z.literal('')).optional(),
  muhuratEnd: timeSchema.or(z.literal('')).optional(),
  status: z.enum(MUHURAT_STATUSES).optional(),
  isSpecial: z.boolean().optional(),
  isBlocked: z.boolean().optional(),
  festival: bilingualSchema.optional(),
  capacity: z.coerce.number().int().min(0).max(1000).optional(),
  supportedPujas: z.array(objectIdSchema).optional(),
  instructions: bilingualSchema.optional(),
  adminNotes: z.string().max(4000).optional(),
  isPublished: z.boolean().optional(),
});

export const updateMuhuratSchema = createMuhuratSchema.partial();

export const bulkImportMuhuratSchema = z.object({
  items: z.array(createMuhuratSchema).min(1).max(400),
  publish: z.boolean().default(false),
});

export const createTimeSlotSchema = z.object({
  muhuratDate: objectIdSchema,
  startTime: timeSchema,
  endTime: timeSchema,
  label: bilingualSchema.optional(),
  capacity: z.coerce.number().int().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
});

export const updateTimeSlotSchema = createTimeSlotSchema.partial().omit({ muhuratDate: true });
