import type { Request, Response } from 'express';
import { Booking } from '../models/Booking';
import { BookingHistory } from '../models/BookingHistory';
import { Payment } from '../models/Payment';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';
import {
  approveReschedule,
  createBooking,
  rejectReschedule,
  requestCancellation,
  requestReschedule,
  toPublicBooking,
  updateBookingStatus,
  type CreateBookingInput,
} from '../services/booking.service';
import { recordAudit } from '../utils/audit';
import type { BookingStatus } from '@pandit/shared';

export const createBookingHandler = asyncHandler(async (req: Request, res: Response) => {
  const booking = await createBooking(req.body as CreateBookingInput, req.user?.id);
  const populated = await Booking.findById(booking._id).populate('puja', 'name slug price advanceAmount durationMinutes').lean();
  sendSuccess(res, toPublicBooking(populated as unknown as Record<string, unknown>), {
    status: 201,
    message: 'Booking request received. It is not confirmed until reviewed.',
  });
});

export const lookupBooking = asyncHandler(async (req: Request, res: Response) => {
  const { bookingId, phone } = req.body as { bookingId: string; phone: string };
  const booking = await Booking.findOne({
    bookingId: bookingId.toUpperCase(),
    'devotee.phone': phone,
    isDeleted: false,
  })
    .populate('puja', 'name slug price durationMinutes')
    .lean();
  if (!booking) throw ApiError.notFound('Booking not found. Check your booking ID and phone number.');
  sendSuccess(res, toPublicBooking(booking as unknown as Record<string, unknown>));
});

export const myBookings = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { isDeleted: false, $or: [{ user: req.user.id }, { 'devotee.email': req.user.email }] };
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('puja', 'name slug price durationMinutes featuredImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);
  sendSuccess(res, items.map((item) => toPublicBooking(item as unknown as Record<string, unknown>)), {
    meta: buildPaginationMeta(page, limit, total),
  });
});

export const myBookingDetail = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const booking = await Booking.findOne({
    _id: req.params.id,
    isDeleted: false,
    $or: [{ user: req.user.id }, { 'devotee.email': req.user.email }],
  })
    .populate('puja', 'name slug price durationMinutes featuredImage')
    .lean();
  if (!booking) throw ApiError.notFound('Booking not found');
  const payments = await Payment.find({ booking: booking._id, status: 'paid' })
    .select('amount mode status receipt paidAt createdAt')
    .sort({ createdAt: -1 })
    .lean();
  sendSuccess(res, { ...toPublicBooking(booking as unknown as Record<string, unknown>), payments });
});

export const cancelBookingRequest = asyncHandler(async (req: Request, res: Response) => {
  const { phone, reason } = req.body as { phone: string; reason: string };
  const booking = await requestCancellation(String(req.params.id), phone, reason);
  sendSuccess(res, { bookingId: booking.bookingId }, {
    message: 'Cancellation request received. Our team will contact you.',
  });
});

export const rescheduleBookingRequest = asyncHandler(async (req: Request, res: Response) => {
  const { phone, reason, requestedDate, requestedTimeSlot } = req.body as {
    phone: string;
    reason: string;
    requestedDate?: Date;
    requestedTimeSlot?: string;
  };
  const booking = await requestReschedule(String(req.params.id), phone, { reason, requestedDate, requestedTimeSlot });
  sendSuccess(res, { bookingId: booking.bookingId, status: booking.status }, {
    message: 'Reschedule request received. Our team will contact you.',
  });
});

/* --------------------------------- admin ---------------------------------- */

export const adminListBookings = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { isDeleted: false };
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  if (typeof req.query.paymentStatus === 'string' && req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (typeof req.query.puja === 'string' && req.query.puja) filter.puja = req.query.puja;
  if (req.query.from || req.query.to) {
    filter.pujaDate = {
      ...(req.query.from ? { $gte: new Date(String(req.query.from)) } : {}),
      ...(req.query.to ? { $lte: new Date(String(req.query.to)) } : {}),
    };
  }
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { bookingId: { $regex: safe, $options: 'i' } },
      { 'devotee.name': { $regex: safe, $options: 'i' } },
      { 'devotee.phone': { $regex: safe, $options: 'i' } },
      { 'devotee.email': { $regex: safe, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('puja', 'name slug')
      .populate('customer', 'name phone email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const adminGetBooking = asyncHandler(async (req: Request, res: Response) => {
  const booking = await Booking.findOne({ _id: req.params.id, isDeleted: false })
    .populate('puja', 'name slug price advanceAmount durationMinutes')
    .populate('customer', 'name phone email totalBookings')
    .populate('muhuratDate', 'date muhuratStart muhuratEnd')
    .populate('timeSlot', 'startTime endTime')
    .lean();
  if (!booking) throw ApiError.notFound('Booking not found');
  const [history, payments] = await Promise.all([
    BookingHistory.find({ booking: booking._id }).sort({ createdAt: -1 }).lean(),
    Payment.find({ booking: booking._id }).select('-razorpaySignature').sort({ createdAt: -1 }).lean(),
  ]);
  sendSuccess(res, { ...booking, history, payments });
});

export const adminUpdateBookingStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status, note } = req.body as { status: BookingStatus; note?: string };
  const booking = await updateBookingStatus(
    String(req.params.id),
    status,
    { id: req.user?.id, label: req.user?.email ?? 'admin' },
    note ?? '',
  );
  await recordAudit(req, {
    action: 'status_change',
    resource: 'booking',
    resourceId: String(booking._id),
    after: { status },
  });
  sendSuccess(res, booking, { message: 'Booking status updated' });
});

export const adminUpdateBookingNotes = asyncHandler(async (req: Request, res: Response) => {
  const { adminNotes } = req.body as { adminNotes: string };
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, isDeleted: false },
    { $set: { adminNotes } },
    { new: true },
  );
  if (!booking) throw ApiError.notFound('Booking not found');
  await recordAudit(req, { action: 'update_notes', resource: 'booking', resourceId: String(booking._id) });
  sendSuccess(res, booking, { message: 'Internal notes saved' });
});

export const adminApproveReschedule = asyncHandler(async (req: Request, res: Response) => {
  const { timeSlotId, note } = req.body as { timeSlotId: string; note?: string };
  const booking = await approveReschedule(
    String(req.params.id),
    timeSlotId,
    { id: req.user?.id, label: req.user?.email ?? 'admin' },
    note ?? '',
  );
  await recordAudit(req, { action: 'reschedule_approve', resource: 'booking', resourceId: String(booking._id) });
  sendSuccess(res, booking, { message: 'Reschedule approved' });
});

export const adminRejectReschedule = asyncHandler(async (req: Request, res: Response) => {
  const { note } = req.body as { note?: string };
  const booking = await rejectReschedule(
    String(req.params.id),
    { id: req.user?.id, label: req.user?.email ?? 'admin' },
    note ?? '',
  );
  await recordAudit(req, { action: 'reschedule_reject', resource: 'booking', resourceId: String(booking._id) });
  sendSuccess(res, booking, { message: 'Reschedule request rejected' });
});
