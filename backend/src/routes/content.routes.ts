import { Router } from 'express';
import { PERMISSIONS } from '@pandit/shared';
import { protect, requireAdmin, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { enquiryRateLimiter } from '../middleware/rateLimit';
import {
  blogAdmin,
  blogCategoryAdmin,
  createEnquiry,
  enquiryAdmin,
  faqAdmin,
  galleryAdmin,
  getMenu,
  moderateTestimonial,
  pageAdmin,
  publicBlogCategories,
  publicBlogDetail,
  publicBlogs,
  publicFaqs,
  publicGallery,
  publicPage,
  publicTestimonials,
  submitTestimonial,
  testimonialAdmin,
  updateMenu,
} from '../controllers/content.controller';
import { listNotifications } from '../controllers/notification.controller';
import {
  createBlogCategorySchema,
  createBlogSchema,
  createEnquirySchema,
  createFaqSchema,
  createGallerySchema,
  createPageSchema,
  moderateTestimonialSchema,
  submitTestimonialSchema,
  updateBlogCategorySchema,
  updateBlogSchema,
  updateEnquirySchema,
  updateFaqSchema,
  updateGallerySchema,
  updateMenuSchema,
  adminUpdateTestimonialSchema,
  updatePageSchema,
} from '../validators/content.validators';
import { z } from 'zod';
import { bilingualSchema } from '../validators/common.validators';

const contentRead = [protect, requireAdmin, requirePermission(PERMISSIONS.CONTENT_READ)];
const contentWrite = [protect, requireAdmin, requirePermission(PERMISSIONS.CONTENT_WRITE)];

/* ---------------------------------- blogs --------------------------------- */

export const blogRouter = Router();
blogRouter.get('/admin/all', ...contentRead, blogAdmin.list);
blogRouter.get('/admin/:id', ...contentRead, blogAdmin.get);
blogRouter.post('/', ...contentWrite, validate({ body: createBlogSchema }), blogAdmin.create);
blogRouter.patch('/:id', ...contentWrite, validate({ body: updateBlogSchema }), blogAdmin.update);
blogRouter.delete('/:id', ...contentWrite, blogAdmin.remove);
blogRouter.get('/', publicBlogs);
blogRouter.get('/:slug', publicBlogDetail);

export const blogCategoryRouter = Router();
blogCategoryRouter.get('/admin/all', ...contentRead, blogCategoryAdmin.list);
blogCategoryRouter.post('/', ...contentWrite, validate({ body: createBlogCategorySchema }), blogCategoryAdmin.create);
blogCategoryRouter.patch('/:id', ...contentWrite, validate({ body: updateBlogCategorySchema }), blogCategoryAdmin.update);
blogCategoryRouter.delete('/:id', ...contentWrite, blogCategoryAdmin.remove);
blogCategoryRouter.get('/', publicBlogCategories);

/* --------------------------------- gallery -------------------------------- */

export const galleryRouter = Router();
galleryRouter.get('/admin/all', ...contentRead, galleryAdmin.list);
galleryRouter.post('/', ...contentWrite, validate({ body: createGallerySchema }), galleryAdmin.create);
galleryRouter.patch('/:id', ...contentWrite, validate({ body: updateGallerySchema }), galleryAdmin.update);
galleryRouter.delete('/:id', ...contentWrite, galleryAdmin.remove);
galleryRouter.get('/', publicGallery);

/* ----------------------------------- faq ---------------------------------- */

export const faqRouter = Router();
faqRouter.get('/admin/all', ...contentRead, faqAdmin.list);
faqRouter.post('/', ...contentWrite, validate({ body: createFaqSchema }), faqAdmin.create);
faqRouter.patch('/:id', ...contentWrite, validate({ body: updateFaqSchema }), faqAdmin.update);
faqRouter.delete('/:id', ...contentWrite, faqAdmin.remove);
faqRouter.get('/', publicFaqs);

/* ---------------------------------- pages --------------------------------- */

export const pageRouter = Router();
pageRouter.get('/admin/all', ...contentRead, pageAdmin.list);
pageRouter.get('/admin/:id', ...contentRead, pageAdmin.get);
pageRouter.post('/', ...contentWrite, validate({ body: createPageSchema }), pageAdmin.create);
pageRouter.patch('/:id', ...contentWrite, validate({ body: updatePageSchema }), pageAdmin.update);
pageRouter.delete('/:id', ...contentWrite, pageAdmin.remove);
pageRouter.get('/:slug', publicPage);

/* ---------------------------------- menus --------------------------------- */

export const menuRouter = Router();
menuRouter.put('/:location', ...contentWrite, validate({ body: updateMenuSchema }), updateMenu);
menuRouter.get('/:location', getMenu);

/* ------------------------------- testimonials ----------------------------- */

export const testimonialRouter = Router();
testimonialRouter.get('/admin/all', ...contentRead, testimonialAdmin.list);
testimonialRouter.patch('/admin/:id/moderate', ...contentRead, validate({ body: moderateTestimonialSchema }), moderateTestimonial);
testimonialRouter.patch('/admin/:id', ...contentRead, validate({ body: adminUpdateTestimonialSchema }), testimonialAdmin.update);
testimonialRouter.delete('/admin/:id', ...contentWrite, testimonialAdmin.remove);
testimonialRouter.post('/', validate({ body: submitTestimonialSchema }), submitTestimonial);
testimonialRouter.get('/', publicTestimonials);

/* -------------------------------- enquiries ------------------------------- */

export const enquiryRouter = Router();
enquiryRouter.get('/admin/all', ...contentRead, enquiryAdmin.list);
enquiryRouter.patch('/admin/:id', ...contentRead, validate({ body: updateEnquirySchema }), enquiryAdmin.update);
enquiryRouter.delete('/admin/:id', ...contentWrite, enquiryAdmin.remove);
enquiryRouter.post('/', enquiryRateLimiter, validate({ body: createEnquirySchema }), createEnquiry);

/* ------------------------------ notifications ----------------------------- */

export const notificationRouter = Router();
notificationRouter.get('/', ...contentRead, listNotifications);

// Reserved for future localized notification preferences.
export const notificationPreferenceSchema = z.object({
  email: z.boolean().optional(),
  whatsapp: z.boolean().optional(),
  locale: bilingualSchema.optional(),
});
