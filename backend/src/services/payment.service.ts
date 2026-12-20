import crypto from 'node:crypto';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { Refund } from '../models/Refund';
import { BookingHistory } from '../models/BookingHistory';
import { WebhookEvent } from '../models/WebhookEvent';
import { ApiError } from '../utils/ApiError';
import {
  getRazorpay,
  isPaymentsConfigured,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../integrations/razorpay';
import { applyPaymentToBooking, releaseBookingCapacity } from './booking.service';
import { notifyBookingEvent } from './notification.service';
import { rupeesToPaise } from './pricing.service';

export interface CreateOrderInput {
  bookingId: string;
  mode: 'advance' | 'full';
  phone?: string;
  userId?: string;
}

export async function createPaymentOrder(input: CreateOrderInput) {
  const booking = await Booking.findOne({ _id: input.bookingId, isDeleted: false }).populate('puja', 'name');
  if (!booking) throw ApiError.notFound('Booking not found');

  const ownsBooking =
    (input.userId && booking.user && String(booking.user) === input.userId) ||
    (input.phone && input.phone === booking.devotee.phone);
  if (!ownsBooking) throw ApiError.forbidden('You cannot pay for this booking');

  if (['cancelled', 'rejected', 'refunded'].includes(booking.status)) {
    throw ApiError.badRequest('This booking can no longer be paid');
  }
  if (booking.paymentStatus === 'paid') throw ApiError.conflict('This booking is already fully paid', 'ALREADY_PAID');

  const outstandingAdvance = Math.max(0, booking.amount.advanceAmount - booking.amount.paidAmount);
  const amount = input.mode === 'full' ? booking.amount.balanceAmount : outstandingAdvance;

  if (amount <= 0) throw ApiError.conflict('Nothing is left to pay for this booking', 'NOTHING_DUE');

  const razorpay = getRazorpay();
  const receipt = `rcpt_${booking.bookingId}_${Date.now()}`.slice(0, 40);
  let order;
  try {
    order = await razorpay.orders.create({
      amount: rupeesToPaise(amount),
      currency: 'INR',
      receipt,
      notes: { bookingId: booking.bookingId },
    });
  } catch {
    throw new ApiError(502, 'PAYMENT_GATEWAY_ERROR', 'Could not start the payment. Please try again.');
  }

  const payment = await Payment.create({
    booking: booking._id,
    customer: booking.customer,
    amount,
    currency: 'INR',
    mode: input.mode,
    provider: 'razorpay',
    razorpayOrderId: order.id,
    receipt,
    status: 'created',
    notes: { orderId: order.id },
  });

  return {
    orderId: order.id,
    amount: rupeesToPaise(amount),
    currency: 'INR',
    keyId: env.RAZORPAY_KEY_ID,
    paymentId: String(payment._id),
    bookingId: booking.bookingId,
  };
}

async function notifyAfterPayment(bookingId: string, event: 'payment_success' | 'payment_failed' | 'refund_processed') {
  const booking = await Booking.findById(bookingId).populate('puja', 'name').lean();
  if (!booking) return;
  const puja = booking.puja as unknown as { name?: { en?: string } } | null;
  try {
    await notifyBookingEvent({
      event,
      locale: (booking.devotee?.locale as 'en' | 'hi') ?? 'en',
      customer: {
        id: String(booking.customer),
        name: booking.devotee?.name ?? '',
        email: booking.devotee?.email ?? '',
        phone: booking.devotee?.phone ?? '',
      },
      booking: { id: String(booking._id), bookingId: booking.bookingId },
      pujaName: puja?.name?.en ?? '',
      date: new Date(booking.pujaDate).toISOString().slice(0, 10),
      time: `${booking.slotStartTime ?? ''} - ${booking.slotEndTime ?? ''}`,
      amount: `₹${booking.amount?.totalAmount ?? 0}`,
    });
  } catch (error) {
    logger.warn('Payment notification failed', error instanceof Error ? { name: error.name } : undefined);
  }
}

export interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export async function verifyAndCapturePayment(input: VerifyPaymentInput) {
  const payment = await Payment.findOne({ razorpayOrderId: input.razorpayOrderId });
  if (!payment) throw ApiError.notFound('Payment order not found');
  if (payment.status === 'paid') return payment;

  if (!verifyPaymentSignature(input.razorpayOrderId, input.razorpayPaymentId, input.razorpaySignature)) {
    throw ApiError.badRequest('Payment verification failed', undefined, 'PAYMENT_VERIFICATION_FAILED');
  }

  let claimed;
  try {
    claimed = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $in: ['created', 'pending'] } },
      {
        $set: {
          status: 'paid',
          razorpayPaymentId: input.razorpayPaymentId,
          razorpaySignature: input.razorpaySignature,
          paidAt: new Date(),
        },
      },
      { new: true },
    );
  } catch (error) {
    const duplicate =
      typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
    if (duplicate) {
      const existing = await Payment.findOne({ razorpayOrderId: input.razorpayOrderId });
      if (existing?.status === 'paid') return existing;
    }
    throw error;
  }

  // Another request already captured this payment.
  if (!claimed) {
    const existing = await Payment.findById(payment._id);
    if (existing?.status === 'paid') return existing;
    throw ApiError.conflict('Payment is being processed', 'PAYMENT_IN_PROGRESS');
  }

  await applyPaymentToBooking(String(claimed.booking), claimed.amount, claimed.mode as 'advance' | 'full');
  await notifyAfterPayment(String(claimed.booking), 'payment_success');
  return claimed;
}

export interface WebhookResult {
  status: 'processed' | 'duplicate' | 'ignored';
  eventType: string;
}

/**
 * Handles Razorpay webhooks idempotently. The raw body must be passed exactly as
 * received so the HMAC signature check is valid.
 */
export async function handlePaymentWebhook(
  rawBody: Buffer,
  signature: string,
  eventIdHeader?: string,
): Promise<WebhookResult> {
  if (!verifyWebhookSignature(rawBody, signature)) {
    throw ApiError.unauthorized('Invalid webhook signature', 'WEBHOOK_SIGNATURE_INVALID');
  }

  let payload: {
    event?: string;
    payload?: Record<string, { entity?: Record<string, unknown> }>;
  };
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    throw ApiError.badRequest('Malformed webhook payload');
  }

  const eventType = payload.event ?? 'unknown';
  const payloadHash = crypto.createHash('sha256').update(rawBody).digest('hex');
  const eventId = eventIdHeader || payloadHash;

  let ledger;
  try {
    ledger = await WebhookEvent.create({
      provider: 'razorpay',
      eventId,
      eventType,
      payloadHash,
      status: 'processing',
    });
  } catch (error) {
    const duplicate =
      typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
    if (!duplicate) throw error;
    const existing = await WebhookEvent.findOne({ provider: 'razorpay', eventId });
    if (existing && (existing.status === 'processed' || existing.status === 'ignored')) {
      return { status: 'duplicate', eventType };
    }
    if (existing) {
      existing.status = 'processing';
      existing.error = '';
      await existing.save();
      ledger = existing;
    }
  }

  try {
    if (eventType === 'payment.captured' || eventType === 'payment.failed') {
      const entity = payload.payload?.payment?.entity as
        | { order_id?: string; id?: string; error_description?: string }
        | undefined;
      if (!entity?.order_id) {
        if (ledger) {
          ledger.status = 'ignored';
          ledger.processedAt = new Date();
          await ledger.save();
        }
        return { status: 'ignored', eventType };
      }
      const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
      if (!payment) {
        if (ledger) {
          ledger.status = 'ignored';
          ledger.processedAt = new Date();
          await ledger.save();
        }
        return { status: 'ignored', eventType };
      }
      if (eventType === 'payment.captured' && payment.status !== 'paid') {
        const claimed = await Payment.findOneAndUpdate(
          { _id: payment._id, status: { $in: ['created', 'pending'] } },
          {
            $set: {
              status: 'paid',
              razorpayPaymentId: entity.id ?? null,
              paidAt: new Date(),
            },
          },
          { new: true },
        );
        if (claimed) {
          await applyPaymentToBooking(String(claimed.booking), claimed.amount, claimed.mode as 'advance' | 'full');
          await notifyAfterPayment(String(claimed.booking), 'payment_success');
        }
      } else if (eventType === 'payment.failed' && payment.status !== 'paid') {
        payment.status = 'failed';
        payment.failureReason = entity.error_description ?? 'payment_failed';
        await payment.save();
        await notifyAfterPayment(String(payment.booking), 'payment_failed');
      }
    } else if (eventType === 'refund.processed') {
      const entity = payload.payload?.refund?.entity as { id?: string } | undefined;
      if (entity?.id) {
        const refund = await Refund.findOne({ razorpayRefundId: entity.id });
        if (refund && refund.status !== 'processed') {
          refund.status = 'processed';
          refund.processedAt = new Date();
          await refund.save();
          await releaseBookingCapacity(String(refund.booking));
          const booking = await Booking.findByIdAndUpdate(
            refund.booking,
            { $set: { paymentStatus: 'refunded', status: 'refunded' } },
            { new: true },
          );
          await BookingHistory.create({
            booking: refund.booking,
            action: 'refund_processed',
            fromStatus: '',
            toStatus: booking?.status ?? 'refunded',
            note: `₹${refund.amount}`,
            actorLabel: 'razorpay',
          });
          await Payment.updateOne({ _id: refund.payment }, { $inc: { refundedAmount: refund.amount } });
          await notifyAfterPayment(String(refund.booking), 'refund_processed');
        }
      }
    }

    if (ledger) {
      ledger.status = 'processed';
      ledger.processedAt = new Date();
      await ledger.save();
    }
    return { status: 'processed', eventType };
  } catch (error) {
    if (ledger) {
      ledger.status = 'failed';
      ledger.error = error instanceof Error ? error.name : 'unknown';
      await ledger.save();
    }
    throw error;
  }
}

export async function createRefund(input: {
  bookingId: string;
  amount: number;
  reason: string;
  requestedByCustomer?: boolean;
}) {
  const booking = await Booking.findOne({ _id: input.bookingId, isDeleted: false });
  if (!booking) throw ApiError.notFound('Booking not found');
  const payment = await Payment.findOne({ booking: booking._id, status: 'paid' }).sort({ createdAt: -1 });
  if (!payment) throw ApiError.badRequest('No captured payment exists for this booking');
  const alreadyRefunded = await Refund.aggregate([
    { $match: { payment: payment._id, status: { $in: ['approved', 'processing', 'processed'] } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const refunded = alreadyRefunded[0]?.total ?? 0;
  if (input.amount > payment.amount - refunded) throw ApiError.badRequest('Refund amount exceeds the paid amount');

  return Refund.create({
    payment: payment._id,
    booking: booking._id,
    amount: input.amount,
    reason: input.reason,
    status: 'requested',
    requestedByCustomer: input.requestedByCustomer ?? false,
  });
}

export async function processRefund(refundId: string, actorId: string) {
  const refund = await Refund.findById(refundId);
  if (!refund) throw ApiError.notFound('Refund not found');
  if (!['approved', 'processing'].includes(refund.status)) {
    throw ApiError.badRequest('Refund must be approved before processing');
  }
  if (!isPaymentsConfigured()) {
    throw new ApiError(503, 'PAYMENTS_DISABLED', 'Payment gateway is not configured; refund cannot be processed automatically');
  }
  const payment = await Payment.findById(refund.payment);
  if (!payment?.razorpayPaymentId) throw ApiError.badRequest('Captured gateway payment not found');

  refund.status = 'processing';
  await refund.save();

  try {
    const refundResult = (await getRazorpay().payments.refund(payment.razorpayPaymentId, {
      amount: rupeesToPaise(refund.amount),
      notes: { bookingId: String(refund.booking), reason: refund.reason.slice(0, 200) },
    })) as unknown as { id: string };
    refund.razorpayRefundId = refundResult.id;
    refund.status = 'processed';
    refund.processedBy = actorId as never;
    refund.processedAt = new Date();
    await refund.save();
    await releaseBookingCapacity(String(refund.booking));
    await Booking.updateOne({ _id: refund.booking }, { $set: { paymentStatus: 'refunded' } });
    await Payment.updateOne({ _id: payment._id }, { $inc: { refundedAmount: refund.amount } });
    return refund;
  } catch (error) {
    refund.status = 'failed';
    refund.failureReason = error instanceof Error ? error.name : 'refund_failed';
    await refund.save();
    throw new ApiError(502, 'REFUND_FAILED', 'The payment provider rejected the refund');
  }
}

export async function rejectRefund(refundId: string, actorId: string, reason: string) {
  const refund = await Refund.findById(refundId);
  if (!refund) throw ApiError.notFound('Refund not found');
  if (!['requested', 'approved'].includes(refund.status)) throw ApiError.badRequest('Refund cannot be rejected now');
  refund.status = 'rejected';
  refund.failureReason = reason;
  refund.processedBy = actorId as never;
  await refund.save();
  return refund;
}
