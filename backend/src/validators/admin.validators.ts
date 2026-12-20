import { z } from 'zod';
import { ADMIN_ROLES } from '@pandit/shared';
import { bilingualSchema, emailSchema, optionalSafeLinkSchema, safeExternalUrlSchema, strongPasswordSchema } from './common.validators';

export const createAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  password: strongPasswordSchema,
  role: z.enum(ADMIN_ROLES),
  phone: z.string().trim().max(20).optional(),
});

export const updateAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(ADMIN_ROLES).optional(),
  status: z.enum(['active', 'disabled']).optional(),
  phone: z.string().trim().max(20).optional(),
});

export const resetAdminPasswordSchema = z.object({
  password: strongPasswordSchema,
});

export const updateSettingsSchema = z
  .object({
    business: z
      .object({
        name: bilingualSchema.optional(),
        tagline: bilingualSchema.optional(),
        phone: z.string().max(30).optional(),
        whatsapp: z.string().max(30).optional(),
        email: z.string().max(200).optional(),
        address: bilingualSchema.optional(),
        mapsUrl: safeExternalUrlSchema.optional(),
        workingHours: bilingualSchema.optional(),
        social: z
          .object({
            facebook: safeExternalUrlSchema.optional(),
            instagram: safeExternalUrlSchema.optional(),
            youtube: safeExternalUrlSchema.optional(),
            twitter: safeExternalUrlSchema.optional(),
          })
          .partial()
          .optional(),
      })
      .partial()
      .optional(),
    announcement: z
      .object({
        enabled: z.boolean().optional(),
        text: bilingualSchema.optional(),
        link: optionalSafeLinkSchema,
      })
      .partial()
      .optional(),
    booking: z
      .object({
        advancePercentage: z.coerce.number().min(0).max(100).optional(),
        allowGuestCheckout: z.boolean().optional(),
        requireAdminApproval: z.boolean().optional(),
        maxDevoteesPerBooking: z.coerce.number().int().min(1).max(50).optional(),
        cancellationPolicy: bilingualSchema.optional(),
        termsVersion: z.string().max(20).optional(),
      })
      .partial()
      .optional(),
    analytics: z
      .object({
        googleAnalyticsId: z
          .string()
          .max(60)
          .regex(/^(G-[A-Z0-9]+)?$/, 'Use a GA4 measurement ID like G-XXXXXXX')
          .optional(),
        searchConsoleVerification: z.string().max(300).optional(),
      })
      .partial()
      .optional(),
  })
  .strict();

export const reportRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  action: z.string().max(60).optional(),
  resource: z.string().max(60).optional(),
  actor: z.string().max(200).optional(),
});
