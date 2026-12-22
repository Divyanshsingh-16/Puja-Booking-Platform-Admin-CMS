import type { Request, Response } from 'express';
import { Customer } from '../models/Customer';
import { Booking } from '../models/Booking';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';
import { recordAudit } from '../utils/audit';

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { isDeleted: false };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
      { phone: { $regex: safe, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Customer.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const getCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await Customer.findOne({ _id: req.params.id, isDeleted: false }).lean();
  if (!customer) throw ApiError.notFound('Customer not found');
  const bookings = await Booking.find({ customer: customer._id, isDeleted: false })
    .populate('puja', 'name slug')
    .select('bookingId status pujaDate slotStartTime slotEndTime createdAt')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  sendSuccess(res, { ...customer, bookings });
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as { notes?: string; city?: string; state?: string; gotra?: string };
  const before = await Customer.findOne({ _id: req.params.id, isDeleted: false }).lean();
  if (!before) throw ApiError.notFound('Customer not found');
  const customer = await Customer.findByIdAndUpdate(req.params.id, { $set: body }, { new: true, runValidators: true });
  await recordAudit(req, { action: 'update', resource: 'customer', resourceId: String(customer?._id), before, after: body });
  sendSuccess(res, customer, { message: 'Customer updated' });
});
