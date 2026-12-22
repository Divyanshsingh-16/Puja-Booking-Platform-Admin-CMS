import { Schema, model } from 'mongoose';
import { baseSchemaOptions } from './common';

/** Refund request/decision record. Money movement happens outside this platform. */
const refundSchema = new Schema(
  {
    payment: { type: Schema.Types.ObjectId, ref: 'Payment', required: true, index: true },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'processing', 'processed', 'failed'],
      default: 'requested',
      index: true,
    },
    /** External reference entered by staff after an off-platform refund. */
    externalReference: { type: String, default: '' },
    processedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    processedAt: { type: Date, default: null },
    failureReason: { type: String, default: '' },
    requestedByCustomer: { type: Boolean, default: false },
  },
  baseSchemaOptions,
);

refundSchema.index({ booking: 1, status: 1 });

export const Refund = model('Refund', refundSchema);
