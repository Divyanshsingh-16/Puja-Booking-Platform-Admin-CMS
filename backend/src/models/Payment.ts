import { Schema, model } from 'mongoose';
import { PAYMENT_MODES, PAYMENT_STATUSES } from '@pandit/shared';
import { baseSchemaOptions } from './common';

/**
 * Generic payment ledger. Card data is never received or stored.
 * Records may reference off-platform (cash/UPI) collections entered by staff.
 */
const paymentSchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR' },
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    /** Free-form: 'manual', 'cash', 'upi' … no gateway is integrated. */
    provider: { type: String, default: 'manual' },
    reference: { type: String, default: '' },
    receipt: { type: String, required: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
    method: { type: String, default: '' },
    failureReason: { type: String, default: '' },
    refundedAmount: { type: Number, default: 0, min: 0 },
    notes: { type: Schema.Types.Mixed, default: null },
    paidAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

paymentSchema.index({ booking: 1, status: 1 });

export const Payment = model('Payment', paymentSchema);
