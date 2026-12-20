import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier');

export const bilingualSchema = z.object({
  en: z.string().max(20_000).default(''),
  hi: z.string().max(20_000).default(''),
});

export const bilingualRequiredSchema = z.object({
  en: z.string().trim().min(1, 'English content is required').max(20_000),
  hi: z.string().max(20_000).default(''),
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may contain lowercase letters, numbers and dashes');

export const phoneSchema = z
  .string()
  .trim()
  .min(7, 'Enter a valid phone number')
  .max(20)
  .regex(/^[+0-9()\-\s]+$/, 'Enter a valid phone number');

export const emailSchema = z.string().trim().toLowerCase().email();

/** Password policy shared by customer and staff accounts. */
export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[0-9]/, 'Password must include a number');

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const RELATIVE_OR_HTTP = /^(\/(?!\/)|https?:\/\/)/i;

/** Allows relative paths (single leading slash) or absolute http(s) URLs. */
export const safeLinkSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((value) => RELATIVE_OR_HTTP.test(value), {
    message: 'Use a relative path or an http(s) URL',
  });

export const optionalSafeLinkSchema = z.union([z.literal(''), safeLinkSchema]).optional();

/** Allows an empty string or an absolute http(s) URL (social links, map links). */
export const safeExternalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === '' || /^https?:\/\//i.test(value), {
    message: 'Use an http(s) URL',
  });

export const seoSchema = z.object({
  title: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  keywords: z.array(z.string()).optional(),
  ogImage: z.string().url().or(z.literal('')).optional(),
  canonical: z.string().url().or(z.literal('')).optional(),
});

export const mediaSchema = z.object({
  url: safeLinkSchema,
  publicId: z.string().optional(),
  alt: z.object({ en: z.string().default(''), hi: z.string().default('') }).optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});

export const dateOnlySchema = z.coerce.date();
