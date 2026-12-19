import { Schema, model } from 'mongoose';
import { PAYMENT_MODES, PAYMENT_STATUSES } from '@pandit/shared';
import { baseSchemaOptions } from './common';

/**
 * Payment records store only gateway references and non-sensitive metadata.
 * Raw card data is never received or stored by this application.
 */
const paymentSchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR' },
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    provider: { type: String, enum: ['razorpay', 'manual', 'none'], default: 'razorpay' },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, default: null, select: false },
    receipt: { type: String, required: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'created', index: true },
    method: { type: String, default: '' },
    failureReason: { type: String, default: '' },
    refundedAmount: { type: Number, default: 0, min: 0 },
    notes: { type: Schema.Types.Mixed, default: null },
    paidAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

// Partial unique indexes: a gateway id may only ever belong to one payment.
paymentSchema.index(
  { razorpayOrderId: 1 },
  { unique: true, partialFilterExpression: { razorpayOrderId: { $type: 'string' } } },
);
paymentSchema.index(
  { razorpayPaymentId: 1 },
  { unique: true, partialFilterExpression: { razorpayPaymentId: { $type: 'string' } } },
);
paymentSchema.index({ booking: 1, status: 1 });

export const Payment = model('Payment', paymentSchema);
