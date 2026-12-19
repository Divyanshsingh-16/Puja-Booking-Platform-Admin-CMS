import { Schema, model, type InferSchemaType } from 'mongoose';
import { baseSchemaOptions, softDeleteFields } from './common';

const customerSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    state: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    gotra: { type: String, default: '', trim: true },
    notes: { type: String, default: '' },
    totalBookings: { type: Number, default: 0, min: 0 },
    lastBookingAt: { type: Date, default: null },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

customerSchema.index({ email: 1, phone: 1 });
customerSchema.index({ phone: 1 }, { unique: true });
customerSchema.index({ name: 'text', email: 'text', phone: 'text' });

export type CustomerDoc = InferSchemaType<typeof customerSchema>;
export const Customer = model('Customer', customerSchema);
