import { Schema, model } from 'mongoose';
import { baseSchemaOptions } from './common';

const bookingHistorySchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    action: { type: String, required: true },
    fromStatus: { type: String, default: '' },
    toStatus: { type: String, default: '' },
    note: { type: String, default: '' },
    actor: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorLabel: { type: String, default: 'system' },
    metadata: { type: Schema.Types.Mixed, default: null },
  },
  baseSchemaOptions,
);

bookingHistorySchema.index({ booking: 1, createdAt: -1 });

export const BookingHistory = model('BookingHistory', bookingHistorySchema);
