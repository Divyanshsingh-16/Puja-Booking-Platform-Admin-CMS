import type { Request, Response } from 'express';
import { MuhuratDate } from '../models/MuhuratDate';
import { TimeSlot } from '../models/TimeSlot';
import { Booking } from '../models/Booking';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';
import { recordAudit } from '../utils/audit';
import { getCalendar, getMuhuratDetail, toDayStart } from '../services/availability.service';

export const getPublicCalendar = asyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year);
  const month = Number(req.query.month);
  const pujaId = typeof req.query.puja === 'string' ? req.query.puja : undefined;
  const days = await getCalendar(year, month, { pujaId, publicOnly: true });
  sendSuccess(res, days);
});

export const getPublicMuhurat = asyncHandler(async (req: Request, res: Response) => {
  const day = await getMuhuratDetail(String(req.params.id), true);
  sendSuccess(res, day);
});

/* --------------------------------- admin ---------------------------------- */

export const adminListMuhurats = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { isDeleted: false };
  if (req.query.year && req.query.month) {
    const year = Number(req.query.year);
    const month = Number(req.query.month);
    filter.date = { $gte: new Date(Date.UTC(year, month - 1, 1)), $lte: new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)) };
  }
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  if (req.query.published === 'true') filter.isPublished = true;
  if (req.query.published === 'false') filter.isPublished = false;

  const [items, total] = await Promise.all([
    MuhuratDate.find(filter).populate('supportedPujas', 'name slug').sort({ date: 1 }).skip(skip).limit(limit).lean(),
    MuhuratDate.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const adminGetMuhurat = asyncHandler(async (req: Request, res: Response) => {
  const muhurat = await MuhuratDate.findOne({ _id: req.params.id, isDeleted: false })
    .populate('supportedPujas', 'name slug')
    .lean();
  if (!muhurat) throw ApiError.notFound('Muhurat date not found');
  const slots = await TimeSlot.find({ muhuratDate: muhurat._id }).sort({ startTime: 1 }).lean();
  sendSuccess(res, { ...muhurat, slots });
});

export const createMuhurat = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown> & { date: Date };
  const date = toDayStart(body.date);
  const existing = await MuhuratDate.findOne({ date, isDeleted: false });
  if (existing) throw ApiError.conflict('A muhurat entry already exists for this date', 'DATE_EXISTS');
  const muhurat = await MuhuratDate.create({ ...body, date });
  await recordAudit(req, { action: 'create', resource: 'muhurat', resourceId: String(muhurat._id), after: muhurat.toObject() });
  sendSuccess(res, muhurat, { status: 201, message: 'Muhurat date created' });
});

export const updateMuhurat = asyncHandler(async (req: Request, res: Response) => {
  const before = await MuhuratDate.findOne({ _id: req.params.id, isDeleted: false }).lean();
  if (!before) throw ApiError.notFound('Muhurat date not found');
  const body = req.body as Record<string, unknown> & { date?: Date; capacity?: number };

  if (body.date) {
    const date = toDayStart(body.date);
    const clash = await MuhuratDate.exists({ date, _id: { $ne: before._id } });
    if (clash) throw ApiError.conflict('A muhurat entry already exists for this date', 'DATE_EXISTS');
    body.date = date;
  }
  if (body.capacity !== undefined && body.capacity < before.bookedCount) {
    throw ApiError.badRequest(`Capacity cannot be lower than the ${before.bookedCount} seats already booked`);
  }

  const muhurat = await MuhuratDate.findByIdAndUpdate(req.params.id, { $set: body }, { new: true, runValidators: true });
  if (!muhurat) throw ApiError.notFound('Muhurat date not found');
  await recordAudit(req, { action: 'update', resource: 'muhurat', resourceId: String(muhurat._id), before, after: muhurat.toObject() });
  sendSuccess(res, muhurat, { message: 'Muhurat date updated' });
});

export const deleteMuhurat = asyncHandler(async (req: Request, res: Response) => {
  const muhurat = await MuhuratDate.findOne({ _id: req.params.id, isDeleted: false });
  if (!muhurat) throw ApiError.notFound('Muhurat date not found');
  const bookings = await Booking.countDocuments({ muhuratDate: muhurat._id, isDeleted: false });
  if (bookings > 0 || muhurat.bookedCount > 0) {
    throw ApiError.conflict('This date has bookings and cannot be deleted. Block it instead.', 'DATE_HAS_BOOKINGS');
  }
  muhurat.isDeleted = true;
  muhurat.deletedAt = new Date();
  muhurat.isPublished = false;
  await muhurat.save();
  await TimeSlot.deleteMany({ muhuratDate: muhurat._id, bookedCount: 0 });
  await recordAudit(req, { action: 'delete', resource: 'muhurat', resourceId: String(muhurat._id), before: muhurat.toObject() });
  sendSuccess(res, { id: String(muhurat._id) }, { message: 'Muhurat date deleted' });
});

export const bulkImportMuhurats = asyncHandler(async (req: Request, res: Response) => {
  const { items, publish } = req.body as { items: Record<string, unknown>[]; publish: boolean };
  let created = 0;
  let updated = 0;
  for (const item of items) {
    const date = toDayStart(item.date as Date);
    const existing = await MuhuratDate.findOne({ date, isDeleted: false });
    const data = { ...item, date, ...(publish ? { isPublished: true } : {}) };
    delete (data as Record<string, unknown>).date;
    if (existing) {
      await MuhuratDate.updateOne({ _id: existing._id }, { $set: data }, { runValidators: true });
      updated += 1;
    } else {
      await MuhuratDate.create({ ...data, date });
      created += 1;
    }
  }
  await recordAudit(req, {
    action: 'bulk_import',
    resource: 'muhurat',
    after: { created, updated, publish },
  });
  sendSuccess(res, { created, updated }, { message: `Imported ${created + updated} muhurat dates` });
});

/* -------------------------------- time slots ------------------------------ */

export const listTimeSlots = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.muhuratDate === 'string' && req.query.muhuratDate) filter.muhuratDate = req.query.muhuratDate;
  const slots = await TimeSlot.find(filter).sort({ startTime: 1 }).lean();
  sendSuccess(res, slots);
});

export const createTimeSlot = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    muhuratDate: string;
    startTime: string;
    endTime: string;
    capacity?: number;
    label?: { en: string; hi: string };
    isActive?: boolean;
  };
  const muhurat = await MuhuratDate.findOne({ _id: body.muhuratDate, isDeleted: false }).lean();
  if (!muhurat) throw ApiError.badRequest('Muhurat date does not exist');
  if (body.startTime >= body.endTime) throw ApiError.badRequest('End time must be after start time');

  const slot = await TimeSlot.create(body);
  await recordAudit(req, { action: 'create', resource: 'time_slot', resourceId: String(slot._id), after: slot.toObject() });
  sendSuccess(res, slot, { status: 201, message: 'Time slot created' });
});

export const updateTimeSlot = asyncHandler(async (req: Request, res: Response) => {
  const before = await TimeSlot.findById(req.params.id).lean();
  if (!before) throw ApiError.notFound('Time slot not found');
  const body = req.body as Record<string, unknown> & { startTime?: string; endTime?: string; capacity?: number };
  const start = body.startTime ?? before.startTime;
  const end = body.endTime ?? before.endTime;
  if (start >= end) throw ApiError.badRequest('End time must be after start time');
  if (body.capacity !== undefined && body.capacity < before.bookedCount) {
    throw ApiError.badRequest(`Capacity cannot be lower than ${before.bookedCount} existing bookings`);
  }
  const slot = await TimeSlot.findByIdAndUpdate(req.params.id, { $set: body }, { new: true, runValidators: true });
  await recordAudit(req, { action: 'update', resource: 'time_slot', resourceId: String(slot?._id), before, after: slot?.toObject() });
  sendSuccess(res, slot, { message: 'Time slot updated' });
});

export const deleteTimeSlot = asyncHandler(async (req: Request, res: Response) => {
  const slot = await TimeSlot.findById(req.params.id);
  if (!slot) throw ApiError.notFound('Time slot not found');
  if (slot.bookedCount > 0) {
    throw ApiError.conflict('This slot has bookings. Deactivate it instead.', 'SLOT_HAS_BOOKINGS');
  }
  await slot.deleteOne();
  await recordAudit(req, { action: 'delete', resource: 'time_slot', resourceId: String(slot._id) });
  sendSuccess(res, { id: String(slot._id) }, { message: 'Time slot deleted' });
});
