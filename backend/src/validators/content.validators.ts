import { z } from 'zod';
import {
  safeLinkSchema,
  bilingualRequiredSchema,
  bilingualSchema,
  emailSchema,
  mediaSchema,
  objectIdSchema,
  phoneSchema,
  seoSchema,
  slugSchema,
} from './common.validators';

/* ---------------------------------- blog ---------------------------------- */

export const createBlogCategorySchema = z.object({
  name: bilingualRequiredSchema,
  slug: slugSchema.optional(),
  description: bilingualSchema.optional(),
  isActive: z.boolean().optional(),
});

export const updateBlogCategorySchema = createBlogCategorySchema.partial();

export const createBlogSchema = z.object({
  title: bilingualRequiredSchema,
  slug: slugSchema.optional(),
  excerpt: bilingualSchema.optional(),
  content: bilingualSchema.optional(),
  featuredImage: mediaSchema.nullable().optional(),
  category: objectIdSchema,
  authorName: z.string().max(120).optional(),
  tags: z.array(z.string()).optional(),
  seo: seoSchema.optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  readingMinutes: z.coerce.number().int().min(1).max(120).optional(),
});

export const updateBlogSchema = createBlogSchema.partial();

/* -------------------------------- gallery --------------------------------- */

export const createGallerySchema = z.object({
  title: bilingualRequiredSchema,
  type: z.enum(['image', 'video']).optional(),
  category: z.enum(['puja', 'temple', 'pandit', 'videos', 'other']).optional(),
  media: mediaSchema,
  thumbnail: mediaSchema.nullable().optional(),
  youtubeId: z.string().max(30).optional(),
  sortOrder: z.coerce.number().int().optional(),
  isPublished: z.boolean().optional(),
});

export const updateGallerySchema = createGallerySchema.partial();

/* ----------------------------------- faq ---------------------------------- */

export const createFaqSchema = z.object({
  question: bilingualRequiredSchema,
  answer: bilingualRequiredSchema,
  category: z.string().max(60).optional(),
  sortOrder: z.coerce.number().int().optional(),
  isPublished: z.boolean().optional(),
});

export const updateFaqSchema = createFaqSchema.partial();

/* ----------------------------------- page --------------------------------- */

export const createPageSchema = z.object({
  slug: slugSchema,
  title: bilingualRequiredSchema,
  content: bilingualRequiredSchema,
  seo: seoSchema.optional(),
  isPublished: z.boolean().optional(),
  isSystem: z.boolean().optional(),
});

export const updatePageSchema = createPageSchema.partial();

/* ----------------------------------- menu --------------------------------- */

export const menuItemSchema = z.object({
  label: bilingualRequiredSchema,
  url: safeLinkSchema,
  isExternal: z.boolean().optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export const updateMenuSchema = z.object({
  items: z.array(menuItemSchema).max(50),
});

/* ------------------------------- testimonial ------------------------------ */

export const submitTestimonialSchema = z.object({
  name: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  message: z.string().trim().min(10).max(2000),
  locale: z.enum(['en', 'hi']).optional(),
  bookingId: z.string().trim().max(40).optional(),
});

export const moderateTestimonialSchema = z.object({
  isApproved: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

/** Whitelists editable fields - verification and booking linkage stay server-controlled. */
export const adminUpdateTestimonialSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  location: z.string().trim().max(120).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  message: bilingualSchema.optional(),
  isApproved: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

/* ---------------------------------- coupon -------------------------------- */

export const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(40),
  description: bilingualSchema.optional(),
  discountType: z.enum(['percent', 'fixed']),
  value: z.coerce.number().positive(),
  maxDiscount: z.coerce.number().min(0).optional(),
  minAmount: z.coerce.number().min(0).optional(),
  usageLimit: z.coerce.number().int().min(0).optional(),
  perUserLimit: z.coerce.number().int().min(1).optional(),
  validFrom: z.coerce.date().optional(),
  validTo: z.coerce.date().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateCouponSchema = createCouponSchema.partial();

/* --------------------------------- enquiry -------------------------------- */

export const createEnquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: phoneSchema,
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().min(10).max(4000),
  locale: z.enum(['en', 'hi']).optional(),
});

export const updateEnquirySchema = z.object({
  status: z.enum(['new', 'read', 'replied', 'closed']).optional(),
  adminNotes: z.string().max(2000).optional(),
});
