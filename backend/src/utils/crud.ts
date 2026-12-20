import type { Request, RequestHandler } from 'express';
import type { FilterQuery, Model } from 'mongoose';
import { asyncHandler } from './asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from './apiResponse';
import { ApiError } from './ApiError';
import { recordAudit } from './audit';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface CrudOptions {
  model: Model<any>;
  resource: string;
  searchFields?: string[];
  populate?: string | string[];
  defaultSort?: Record<string, 1 | -1>;
  /** Additional filter applied to every query (e.g. published only). */
  baseFilter?: Record<string, unknown>;
  softDelete?: boolean;
}

function buildFilter(req: Request, options: CrudOptions, extra: Record<string, unknown> = {}): FilterQuery<any> {
  const filter: FilterQuery<any> = { ...(options.baseFilter ?? {}), ...extra };
  if (options.softDelete !== false) filter.isDeleted = false;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search && options.searchFields?.length) {
    filter.$or = options.searchFields.map((field) => ({ [field]: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }));
  }
  return filter;
}

interface CrudControllers {
  list: RequestHandler;
  get: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
}

/**
 * Reusable admin CRUD handlers for CMS collections. Public read routes are
 * mounted separately with a `baseFilter` that hides unpublished content.
 */
export function createCrudControllers(options: CrudOptions): CrudControllers {
  const { model, resource } = options;

  const list = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = buildFilter(req, options);
    const sort = options.defaultSort ?? { createdAt: -1 };
    const query = model.find(filter).sort(sort).skip(skip).limit(limit);
    if (options.populate) query.populate(options.populate);
    const [items, total] = await Promise.all([query.lean(), model.countDocuments(filter)]);
    sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
  });

  const get = asyncHandler(async (req, res) => {
    const filter: FilterQuery<any> = { _id: req.params.id, ...(options.baseFilter ?? {}) };
    if (options.softDelete !== false) filter.isDeleted = false;
    const query = model.findOne(filter);
    if (options.populate) query.populate(options.populate);
    const item = await query.lean();
    if (!item) throw ApiError.notFound(`${resource} not found`);
    sendSuccess(res, item);
  });

  const create = asyncHandler(async (req, res) => {
    const item = await model.create(req.body);
    await recordAudit(req, { action: 'create', resource, resourceId: String(item._id), after: item.toObject() });
    sendSuccess(res, item, { status: 201, message: `${resource} created` });
  });

  const update = asyncHandler(async (req, res) => {
    const before = await model.findOne({ _id: req.params.id, ...(options.softDelete !== false ? { isDeleted: false } : {}) }).lean();
    if (!before) throw ApiError.notFound(`${resource} not found`);
    const item = await model.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!item) throw ApiError.notFound(`${resource} not found`);
    await recordAudit(req, { action: 'update', resource, resourceId: String(item._id), before, after: item.toObject() });
    sendSuccess(res, item, { message: `${resource} updated` });
  });

  const remove = asyncHandler(async (req, res) => {
    const before = await model.findOne({ _id: req.params.id, ...(options.softDelete !== false ? { isDeleted: false } : {}) }).lean();
    if (!before) throw ApiError.notFound(`${resource} not found`);
    if (options.softDelete === false) {
      await model.deleteOne({ _id: req.params.id });
    } else {
      await model.updateOne({ _id: req.params.id }, { $set: { isDeleted: true, deletedAt: new Date() } });
    }
    await recordAudit(req, { action: 'delete', resource, resourceId: req.params.id, before });
    sendSuccess(res, { id: req.params.id }, { message: `${resource} deleted` });
  });

  return { list, get, create, update, remove };
}

/** Public list handler that only exposes documents matching baseFilter. */
export function createPublicListHandler(options: {
  model: Model<any>;
  baseFilter: Record<string, unknown>;
  populate?: string | string[];
  defaultSort?: Record<string, 1 | -1>;
  searchFields?: string[];
  extraFilter?: (req: Request) => Record<string, unknown>;
  /** Restricts fields returned publicly (privacy). */
  select?: string;
}): RequestHandler {
  return asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter: FilterQuery<any> = { ...options.baseFilter, ...(options.extraFilter ? options.extraFilter(req) : {}) };
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search && options.searchFields?.length) {
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = options.searchFields.map((field) => ({ [field]: { $regex: safe, $options: 'i' } }));
    }
    const query = options.model.find(filter).sort(options.defaultSort ?? { createdAt: -1 }).skip(skip).limit(limit);
    if (options.select) query.select(options.select);
    if (options.populate) query.populate(options.populate);
    const [items, total] = await Promise.all([query.lean(), options.model.countDocuments(filter)]);
    sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
  });
}

export function createPublicDetailHandler(options: {
  model: Model<any>;
  baseFilter: Record<string, unknown>;
  key?: string;
  populate?: string | string[];
}): RequestHandler {
  const key = options.key ?? 'slug';
  return asyncHandler(async (req, res) => {
    const query = options.model.findOne({ [key]: req.params[key], ...options.baseFilter });
    if (options.populate) query.populate(options.populate);
    const item = await query.lean();
    if (!item) throw ApiError.notFound('Content not found');
    sendSuccess(res, item);
  });
}
