import type { Request, Response } from 'express';
import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { Refund } from '../models/Refund';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';
import { recordAudit } from '../utils/audit';
import { createRefund, rejectRefund } from '../services/payment.service';
import { escapeHtml } from '../utils/escapeHtml';

/* --------------------------------- admin ---------------------------------- */

export const adminListPayments = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  if (typeof req.query.mode === 'string' && req.query.mode) filter.mode = req.query.mode;
  const [items, total] = await Promise.all([
    Payment.find(filter)
      .populate('booking', 'bookingId status devotee.name')
      .populate('customer', 'name phone email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const adminListRefunds = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Refund.find(filter)
      .populate('booking', 'bookingId devotee.name')
      .populate('payment', 'amount receipt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Refund.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const adminCreateRefund = asyncHandler(async (req: Request, res: Response) => {
  const { bookingId, amount, reason } = req.body as { bookingId: string; amount: number; reason: string };
  const refund = await createRefund({ bookingId, amount, reason });
  await recordAudit(req, { action: 'create', resource: 'refund', resourceId: String(refund._id), after: refund.toObject() });
  sendSuccess(res, refund, { status: 201, message: 'Refund request created' });
});

export const customerCreateRefund = asyncHandler(async (req: Request, res: Response) => {
  const { bookingId, amount, reason, phone } = req.body as {
    bookingId: string;
    amount: number;
    reason: string;
    phone: string;
  };
  const booking = await Booking.findOne({ _id: bookingId, isDeleted: false, 'devotee.phone': phone });
  if (!booking) throw ApiError.notFound('Booking not found');
  const refund = await createRefund({ bookingId, amount, reason, requestedByCustomer: true });
  sendSuccess(res, { id: String(refund._id), status: refund.status }, {
    status: 201,
    message: 'Refund request received. Our team will review it.',
  });
});

export const adminApproveRefund = asyncHandler(async (req: Request, res: Response) => {
  const refund = await Refund.findById(req.params.id);
  if (!refund) throw ApiError.notFound('Refund not found');
  if (refund.status !== 'requested') throw ApiError.badRequest('Only requested refunds can be approved');
  refund.status = 'approved';
  await refund.save();
  await recordAudit(req, { action: 'approve', resource: 'refund', resourceId: String(refund._id) });
  sendSuccess(res, refund, { message: 'Refund approved' });
});

export const adminRejectRefund = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const { reason } = req.body as { reason: string };
  const refund = await rejectRefund(String(req.params.id), req.user.id, reason);
  await recordAudit(req, { action: 'reject', resource: 'refund', resourceId: String(refund._id), after: { reason } });
  sendSuccess(res, refund, { message: 'Refund rejected' });
});

export const getReceipt = asyncHandler(async (req: Request, res: Response) => {
  const payment = await Payment.findById(req.params.id)
    .populate('booking', 'bookingId devotee pujaDate slotStartTime slotEndTime amount')
    .populate('customer', 'name email phone')
    .lean();
  if (!payment) throw ApiError.notFound('Payment not found');

  const booking = payment.booking as unknown as {
    bookingId: string;
    devotee: { name: string; email: string; phone: string };
    pujaDate: Date;
    slotStartTime: string;
    slotEndTime: string;
  } | null;

  const isAdmin = req.user && req.user.role !== 'customer';
  const ownsBooking = req.user?.email && booking?.devotee.email === req.user.email;
  const phoneMatches = typeof req.query.phone === 'string' && booking?.devotee.phone === req.query.phone;
  if (!isAdmin && !ownsBooking && !phoneMatches) throw ApiError.forbidden('You cannot access this receipt');

  const rows = [
    ['Receipt', payment.receipt],
    ['Booking ID', booking?.bookingId ?? '-'],
    ['Devotee', booking?.devotee.name ?? '-'],
    ['Puja date', booking ? new Date(booking.pujaDate).toISOString().slice(0, 10) : '-'],
    ['Time', booking ? `${booking.slotStartTime} - ${booking.slotEndTime}` : '-'],
    ['Amount', `INR ${payment.amount}`],
    ['Payment mode', payment.mode],
    ['Status', payment.status],
    ['Method', payment.method || '-'],
    ['Reference', payment.reference || '-'],
    ['Paid at', payment.paidAt ? new Date(payment.paidAt).toISOString() : '-'],
  ];

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${escapeHtml(payment.receipt)}</title>
<style>body{font-family:Georgia,serif;color:#2B1D12;background:#FAF6EF;padding:32px}main{max-width:640px;margin:0 auto;background:#FFFDF9;border:1px solid #E8DCC8;padding:32px}h1{color:#E66A12;font-size:24px}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px 0;border-bottom:1px solid #F3ECE0;font-size:14px}td:last-child{text-align:right}@media print{body{background:#fff;padding:0}}</style>
</head><body><main><h1>Payment Receipt</h1><p>Pandit Ji Puja Services, Trimbakeshwar</p>
<table>${rows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}</table>
<p style="font-size:12px;color:#6E5A49;margin-top:24px">This is a computer-generated receipt. Offline payment references are recorded by our team.</p>
</main></body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});
