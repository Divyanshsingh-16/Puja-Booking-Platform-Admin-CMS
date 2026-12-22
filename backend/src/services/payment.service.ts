import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { Refund } from '../models/Refund';
import { ApiError } from '../utils/ApiError';

export interface CreateRefundInput {
  bookingId: string;
  amount: number;
  reason: string;
  requestedByCustomer?: boolean;
}

/**
 * Records a refund request against the latest captured payment.
 * Money movement is handled outside this platform; no gateway is integrated.
 */
export async function createRefund(input: CreateRefundInput) {
  const booking = await Booking.findOne({ _id: input.bookingId, isDeleted: false });
  if (!booking) throw ApiError.notFound('Booking not found');

  const payment = await Payment.findOne({ booking: booking._id, status: 'paid' }).sort({ createdAt: -1 });
  if (!payment) throw ApiError.badRequest('No captured payment exists for this booking');

  const alreadyRefunded = await Refund.aggregate([
    { $match: { payment: payment._id, status: { $in: ['approved', 'processing', 'processed'] } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const refunded = (alreadyRefunded[0]?.total as number | undefined) ?? 0;
  if (input.amount > payment.amount - refunded) {
    throw ApiError.badRequest('Refund amount exceeds the paid amount');
  }

  return Refund.create({
    payment: payment._id,
    booking: booking._id,
    amount: input.amount,
    reason: input.reason,
    status: 'requested',
    requestedByCustomer: input.requestedByCustomer ?? false,
  });
}

export async function rejectRefund(refundId: string, actorId: string, reason: string) {
  const refund = await Refund.findById(refundId);
  if (!refund) throw ApiError.notFound('Refund not found');
  if (!['requested', 'approved'].includes(refund.status)) {
    throw ApiError.badRequest('Refund cannot be rejected now');
  }
  refund.status = 'rejected';
  refund.failureReason = reason;
  refund.processedBy = actorId as never;
  await refund.save();
  return refund;
}
