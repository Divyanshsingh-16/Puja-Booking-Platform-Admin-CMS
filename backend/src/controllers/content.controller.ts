import type { Request, Response } from 'express';
import { Blog, BlogCategory } from '../models/Blog';
import { Gallery } from '../models/Gallery';
import { FAQ } from '../models/FAQ';
import { Page } from '../models/Page';
import { Menu } from '../models/Menu';
import { Testimonial } from '../models/Testimonial';
import { Coupon } from '../models/Coupon';
import { Enquiry } from '../models/Enquiry';
import { Booking } from '../models/Booking';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { createCrudControllers, createPublicDetailHandler, createPublicListHandler } from '../utils/crud';
import { checkCoupon, calculatePricing } from '../services/pricing.service';

/* ---------------------------------- blogs --------------------------------- */

export const blogAdmin = createCrudControllers({
  model: Blog,
  resource: 'blog',
  searchFields: ['title.en', 'title.hi'],
  populate: 'category',
});

export const publicBlogs = createPublicListHandler({
  model: Blog,
  baseFilter: { isPublished: true, isDeleted: false },
  populate: 'category',
  defaultSort: { publishedAt: -1 },
  searchFields: ['title.en', 'title.hi', 'excerpt.en'],
  extraFilter: (req) =>
    typeof req.query.category === 'string' && req.query.category ? { category: req.query.category } : {},
});

export const publicBlogDetail = createPublicDetailHandler({
  model: Blog,
  baseFilter: { isPublished: true, isDeleted: false },
  populate: 'category',
});

export const blogCategoryAdmin = createCrudControllers({
  model: BlogCategory,
  resource: 'blog_category',
  searchFields: ['name.en', 'name.hi'],
});

export const publicBlogCategories = createPublicListHandler({
  model: BlogCategory,
  baseFilter: { isActive: true, isDeleted: false },
  defaultSort: { name: 1 },
});

/* --------------------------------- gallery -------------------------------- */

export const galleryAdmin = createCrudControllers({
  model: Gallery,
  resource: 'gallery',
  searchFields: ['title.en', 'title.hi'],
});

export const publicGallery = createPublicListHandler({
  model: Gallery,
  baseFilter: { isPublished: true, isDeleted: false },
  defaultSort: { sortOrder: 1, createdAt: -1 },
  extraFilter: (req) => {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.type === 'string' && ['image', 'video'].includes(req.query.type)) filter.type = req.query.type;
    if (typeof req.query.category === 'string' && req.query.category) filter.category = req.query.category;
    return filter;
  },
});

/* ----------------------------------- faqs --------------------------------- */

export const faqAdmin = createCrudControllers({
  model: FAQ,
  resource: 'faq',
  searchFields: ['question.en', 'question.hi'],
  defaultSort: { sortOrder: 1 },
});

export const publicFaqs = createPublicListHandler({
  model: FAQ,
  baseFilter: { isPublished: true, isDeleted: false },
  defaultSort: { sortOrder: 1 },
  extraFilter: (req) => (typeof req.query.category === 'string' && req.query.category ? { category: req.query.category } : {}),
});

/* ---------------------------------- pages --------------------------------- */

export const pageAdmin = createCrudControllers({ model: Page, resource: 'page', searchFields: ['title.en', 'slug'] });

export const publicPage = createPublicDetailHandler({
  model: Page,
  baseFilter: { isPublished: true, isDeleted: false },
});

/* ---------------------------------- menus --------------------------------- */

export async function getMenu(req: Request, res: Response): Promise<void> {
  const menu = await Menu.findOne({ location: String(req.params.location) }).lean();
  if (!menu) throw ApiError.notFound('Menu not found');
  res.json({
    success: true,
    data: (menu.items as { isActive?: boolean }[]).filter((item) => item.isActive !== false),
  });
}

export const updateMenu = asyncHandler(async (req: Request, res: Response) => {
  const { location } = req.params as { location: string };
  if (!['header', 'footer', 'footer_legal'].includes(location)) throw ApiError.badRequest('Invalid menu location');
  const menu = await Menu.findOneAndUpdate(
    { location },
    { $set: { items: req.body.items } },
    { new: true, upsert: true, runValidators: true },
  ).lean();
  sendSuccess(res, menu, { message: 'Menu saved' });
});

/* ------------------------------- testimonials ----------------------------- */

export const testimonialAdmin = createCrudControllers({ model: Testimonial, resource: 'testimonial', softDelete: false });

export const publicTestimonials = createPublicListHandler({
  model: Testimonial,
  baseFilter: { isApproved: true },
  defaultSort: { isFeatured: -1, createdAt: -1 },
  // Never expose booking/admin references publicly.
  select: 'name location rating message isVerified isFeatured createdAt',
});

export const submitTestimonial = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    name: string;
    location?: string;
    rating: number;
    message: string;
    locale?: 'en' | 'hi';
    bookingId?: string;
  };

  let bookingId: unknown = null;
  let isVerified = false;
  if (body.bookingId) {
    const booking = await Booking.findOne({ bookingId: body.bookingId.toUpperCase(), isDeleted: false }).lean();
    if (booking && booking.devotee.name.trim().toLowerCase() === body.name.trim().toLowerCase()) {
      bookingId = booking._id;
      isVerified = true;
    }
  }

  const testimonial = await Testimonial.create({
    name: body.name,
    location: body.location ?? '',
    rating: body.rating,
    // Stored in the language the devotee wrote it in - never auto-translated.
    message: body.locale === 'hi' ? { en: '', hi: body.message } : { en: body.message, hi: '' },
    locale: body.locale ?? 'en',
    booking: bookingId,
    isVerified,
    isApproved: false,
  });

  sendSuccess(res, { id: String(testimonial._id), isVerified }, {
    status: 201,
    message: 'Thank you. Your testimonial will appear after moderation.',
  });
});

export const moderateTestimonial = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const body = req.body as { isApproved?: boolean; isFeatured?: boolean };
  const update: Record<string, unknown> = { ...body };
  if (body.isApproved === true) {
    update.approvedBy = req.user.id;
    update.approvedAt = new Date();
  }
  const testimonial = await Testimonial.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
  if (!testimonial) throw ApiError.notFound('Testimonial not found');
  sendSuccess(res, testimonial, { message: 'Testimonial moderated' });
});

/* --------------------------------- coupons -------------------------------- */

export const couponAdmin = createCrudControllers({ model: Coupon, resource: 'coupon', searchFields: ['code'], softDelete: false });

export const validateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { code, amount } = req.body as { code: string; amount: number };
  const coupon = await Coupon.findOne({ code: code.toUpperCase() }).lean();
  if (!coupon) throw ApiError.badRequest('Coupon code is invalid');
  const check = checkCoupon(coupon);
  if (!check.valid) throw ApiError.badRequest(`Coupon cannot be applied (${check.reason})`);
  if ((coupon.minAmount ?? 0) > amount) {
    throw ApiError.badRequest(`Coupon requires a minimum booking amount of ₹${coupon.minAmount}`);
  }
  const pricing = calculatePricing({ pujaPrice: amount, paymentMode: 'full', coupon });
  sendSuccess(res, {
    code: coupon.code,
    discount: pricing.couponDiscount,
    totalAfterDiscount: pricing.totalAmount,
    description: coupon.description,
  });
});

/* -------------------------------- enquiries ------------------------------- */

export const createEnquiry = asyncHandler(async (req: Request, res: Response) => {
  const enquiry = await Enquiry.create({ ...req.body, ip: req.ip ?? '' });
  sendSuccess(res, { id: String(enquiry._id) }, { status: 201, message: 'Your message has been sent' });
});

export const enquiryAdmin = createCrudControllers({
  model: Enquiry,
  resource: 'enquiry',
  searchFields: ['name', 'email', 'phone', 'subject'],
  defaultSort: { createdAt: -1 },
  softDelete: false,
});
