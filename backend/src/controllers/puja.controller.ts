import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Puja } from '../models/Puja';
import { PujaCategory } from '../models/PujaCategory';
import { Booking } from '../models/Booking';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';
import { recordAudit } from '../utils/audit';
import { uniqueSlug } from '../utils/slug';

const SORTS: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  order: { sortOrder: 1, createdAt: -1 },
};

export const listPujas = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { isPublished: true, isDeleted: false };

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { 'name.en': { $regex: safe, $options: 'i' } },
      { 'name.hi': { $regex: safe, $options: 'i' } },
      { 'shortDescription.en': { $regex: safe, $options: 'i' } },
    ];
  }
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (typeof req.query.category === 'string' && req.query.category) {
    const category = await PujaCategory.findOne({ slug: req.query.category, isDeleted: false }).select('_id').lean();
    if (!category) throw ApiError.notFound('Puja category not found');
    filter.category = category._id;
  }

  const sort = SORTS[String(req.query.sort ?? 'order')] ?? SORTS.order;
  const [items, total] = await Promise.all([
    Puja.find(filter).populate('category', 'name slug').sort(sort).skip(skip).limit(limit).lean(),
    Puja.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const getPujaBySlug = asyncHandler(async (req: Request, res: Response) => {
  const puja = await Puja.findOne({ slug: String(req.params.slug), isPublished: true, isDeleted: false })
    .populate('category', 'name slug')
    .lean();
  if (!puja) throw ApiError.notFound('Puja service not found');
  sendSuccess(res, puja);
});

/* --------------------------------- admin ---------------------------------- */

export const adminListPujas = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { isDeleted: false };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ 'name.en': { $regex: safe, $options: 'i' } }, { 'name.hi': { $regex: safe, $options: 'i' } }];
  }
  if (req.query.published === 'true') filter.isPublished = true;
  if (req.query.published === 'false') filter.isPublished = false;
  if (typeof req.query.category === 'string' && req.query.category) {
    if (!Types.ObjectId.isValid(req.query.category)) throw ApiError.badRequest('Invalid category');
    filter.category = req.query.category;
  }

  const [items, total] = await Promise.all([
    Puja.find(filter).populate('category', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Puja.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const adminGetPuja = asyncHandler(async (req: Request, res: Response) => {
  const puja = await Puja.findOne({ _id: req.params.id, isDeleted: false }).populate('category', 'name slug').lean();
  if (!puja) throw ApiError.notFound('Puja service not found');
  sendSuccess(res, puja);
});

export const createPuja = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown> & { name?: { en?: string }; slug?: string; category?: string };
  const category = await PujaCategory.findOne({ _id: body.category, isDeleted: false }).lean();
  if (!category) throw ApiError.badRequest('Puja category does not exist');
  const slug = body.slug ?? (await uniqueSlug(Puja as never, body.name?.en ?? '', 'puja'));
  const puja = await Puja.create({ ...body, slug });
  await recordAudit(req, { action: 'create', resource: 'puja', resourceId: String(puja._id), after: puja.toObject() });
  sendSuccess(res, puja, { status: 201, message: 'Puja service created' });
});

export const updatePuja = asyncHandler(async (req: Request, res: Response) => {
  const before = await Puja.findOne({ _id: req.params.id, isDeleted: false }).lean();
  if (!before) throw ApiError.notFound('Puja service not found');
  const body = req.body as Record<string, unknown> & { slug?: string; category?: string };
  if (body.category) {
    const category = await PujaCategory.findOne({ _id: body.category, isDeleted: false }).lean();
    if (!category) throw ApiError.badRequest('Puja category does not exist');
  }
  if (body.slug && body.slug !== before.slug) {
    const clash = await Puja.exists({ slug: body.slug, _id: { $ne: before._id } });
    if (clash) throw ApiError.conflict('A puja with this slug already exists', 'SLUG_TAKEN');
  }
  const puja = await Puja.findByIdAndUpdate(req.params.id, { $set: body }, { new: true, runValidators: true });
  if (!puja) throw ApiError.notFound('Puja service not found');
  await recordAudit(req, { action: 'update', resource: 'puja', resourceId: String(puja._id), before, after: puja.toObject() });
  sendSuccess(res, puja, { message: 'Puja service updated' });
});

export const deletePuja = asyncHandler(async (req: Request, res: Response) => {
  const puja = await Puja.findOne({ _id: req.params.id, isDeleted: false });
  if (!puja) throw ApiError.notFound('Puja service not found');
  const futureBookings = await Booking.countDocuments({
    puja: puja._id,
    pujaDate: { $gte: new Date() },
    status: { $in: ['new', 'pending_verification', 'pending_payment', 'confirmed', 'reschedule_requested'] },
    isDeleted: false,
  });
  if (futureBookings > 0) {
    throw ApiError.conflict('This puja has upcoming bookings. Unpublish it instead of deleting.', 'PUJA_HAS_BOOKINGS');
  }
  puja.isDeleted = true;
  puja.deletedAt = new Date();
  puja.isPublished = false;
  await puja.save();
  await recordAudit(req, { action: 'delete', resource: 'puja', resourceId: String(puja._id), before: puja.toObject() });
  sendSuccess(res, { id: String(puja._id) }, { message: 'Puja service archived' });
});

/* ------------------------------- categories ------------------------------- */

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await PujaCategory.find({ isActive: true, isDeleted: false }).sort({ sortOrder: 1 }).lean();
  sendSuccess(res, categories);
});

export const adminListCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await PujaCategory.find({ isDeleted: false }).sort({ sortOrder: 1 }).lean();
  sendSuccess(res, categories);
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as { slug?: string; name: { en: string; hi: string } };
  const slug = body.slug ?? (await uniqueSlug(PujaCategory as never, body.name.en, 'category'));
  const category = await PujaCategory.create({ ...body, slug });
  await recordAudit(req, { action: 'create', resource: 'puja_category', resourceId: String(category._id), after: category.toObject() });
  sendSuccess(res, category, { status: 201, message: 'Category created' });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const before = await PujaCategory.findOne({ _id: req.params.id, isDeleted: false }).lean();
  if (!before) throw ApiError.notFound('Category not found');
  const body = req.body as Record<string, unknown>;
  if (body.slug && body.slug !== before.slug) {
    const clash = await PujaCategory.exists({ slug: body.slug, _id: { $ne: before._id } });
    if (clash) throw ApiError.conflict('A category with this slug already exists', 'SLUG_TAKEN');
  }
  const category = await PujaCategory.findByIdAndUpdate(
    req.params.id,
    { $set: body },
    { new: true, runValidators: true },
  );
  if (!category) throw ApiError.notFound('Category not found');
  await recordAudit(req, {
    action: 'update',
    resource: 'puja_category',
    resourceId: String(category._id),
    before,
    after: category.toObject(),
  });
  sendSuccess(res, category, { message: 'Category updated' });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await PujaCategory.findOne({ _id: req.params.id, isDeleted: false });
  if (!category) throw ApiError.notFound('Category not found');
  const pujas = await Puja.countDocuments({ category: category._id, isDeleted: false });
  if (pujas > 0) throw ApiError.conflict('Move or delete the pujas in this category first', 'CATEGORY_IN_USE');
  category.isDeleted = true;
  category.deletedAt = new Date();
  category.isActive = false;
  await category.save();
  await recordAudit(req, {
    action: 'delete',
    resource: 'puja_category',
    resourceId: String(category._id),
    before: category.toObject(),
  });
  sendSuccess(res, { id: String(category._id) }, { message: 'Category deleted' });
});
