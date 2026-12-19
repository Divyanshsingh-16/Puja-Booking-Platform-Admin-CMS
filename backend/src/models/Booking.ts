import { Schema, model } from 'mongoose';
import { BOOKING_STATUSES } from '@pandit/shared';
import { baseSchemaOptions, bilingualSchema, softDeleteFields } from './common';

const devoteeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    state: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    gotra: { type: String, default: '', trim: true },
    numberOfDevotees: { type: Number, default: 1, min: 1, max: 50 },
    requirements: { type: String, default: '', maxlength: 2000 },
    specialInstructions: { type: String, default: '', maxlength: 2000 },
    locale: { type: String, enum: ['en', 'hi'], default: 'en' },
  },
  { _id: false },
);

const amountSchema = new Schema(
  {
    pujaPrice: { type: Number, required: true, min: 0 },
    couponDiscount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    advanceAmount: { type: Number, default: 0, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    balanceAmount: { type: Number, default: 0, min: 0 },
    paymentMode: { type: String, enum: ['advance', 'full'], default: 'advance' },
    currency: { type: String, default: 'INR' },
  },
  { _id: false },
);

const bookingSchema = new Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    puja: { type: Schema.Types.ObjectId, ref: 'Puja', required: true, index: true },
    muhuratDate: { type: Schema.Types.ObjectId, ref: 'MuhuratDate', required: true, index: true },
    timeSlot: { type: Schema.Types.ObjectId, ref: 'TimeSlot', required: true, index: true },
    pujaDate: { type: Date, required: true, index: true },
    slotStartTime: { type: String, default: '' },
    slotEndTime: { type: String, default: '' },
    devotee: { type: devoteeSchema, required: true },
    amount: { type: amountSchema, required: true },
    coupon: { type: Schema.Types.ObjectId, ref: 'Coupon', default: null },
    status: { type: String, enum: BOOKING_STATUSES, default: 'new', index: true },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'advance_paid', 'paid', 'failed', 'refund_pending', 'refunded'],
      default: 'unpaid',
      index: true,
    },
    adminNotes: { type: String, default: '', maxlength: 4000 },
    cancelReason: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    rescheduleRequest: {
      requestedDate: { type: Date, default: null },
      requestedTimeSlot: { type: Schema.Types.ObjectId, ref: 'TimeSlot', default: null },
      reason: { type: String, default: '' },
      requestedAt: { type: Date, default: null },
      status: { type: String, enum: ['none', 'pending', 'approved', 'rejected'], default: 'none' },
    },
    source: { type: String, enum: ['website', 'admin', 'phone'], default: 'website' },
    capacityReleased: { type: Boolean, default: false },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ pujaDate: 1, status: 1 });
bookingSchema.index({ 'devotee.phone': 1, bookingId: 1 });
bookingSchema.index({ 'devotee.email': 1 });

export const Booking = model('Booking', bookingSchema);
