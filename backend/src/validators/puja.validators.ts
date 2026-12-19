import { z } from 'zod';
import { bilingualRequiredSchema, bilingualSchema, mediaSchema, objectIdSchema, seoSchema, slugSchema } from './common.validators';

export const listPujasQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(200).optional(),
  category: z.string().trim().optional(),
  featured: z.enum(['true', 'false']).optional(),
  published: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'oldest', 'price_asc', 'price_desc', 'order']).optional(),
});

const faqItemSchema = z.object({
  question: bilingualRequiredSchema,
  answer: bilingualRequiredSchema,
});

export const createPujaSchema = z.object({
  name: bilingualRequiredSchema,
  slug: slugSchema.optional(),
  category: objectIdSchema,
  shortDescription: bilingualRequiredSchema,
  description: bilingualRequiredSchema,
  significance: bilingualSchema.optional(),
  benefits: z.array(bilingualSchema).max(20).optional(),
  vidhi: z.array(bilingualSchema).max(30).optional(),
  samagri: z.array(bilingualSchema).max(50).optional(),
  preparation: bilingualSchema.optional(),
  durationMinutes: z.coerce.number().int().min(15).max(1440),
  price: z.coerce.number().min(0),
  advanceAmount: z.coerce.number().min(0).optional(),
  priceOnRequest: z.boolean().optional(),
  featuredImage: mediaSchema.nullable().optional(),
  gallery: z.array(mediaSchema).optional(),
  faqs: z.array(faqItemSchema).optional(),
  seo: seoSchema.optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.coerce.number().int().optional(),
});

export const updatePujaSchema = createPujaSchema.partial();

export const createCategorySchema = z.object({
  name: bilingualRequiredSchema,
  slug: slugSchema.optional(),
  description: bilingualSchema.optional(),
  image: mediaSchema.nullable().optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();
