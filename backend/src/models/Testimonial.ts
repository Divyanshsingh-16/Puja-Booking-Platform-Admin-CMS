import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualRequiredSchema } from './common';

/**
 * Testimonials are only published after human moderation. `isVerified` must
 * only be set true when a real booking reference backs the review.
 */
const testimonialSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, default: '', trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    message: { type: bilingualRequiredSchema, required: true },
    locale: { type: String, enum: ['en', 'hi'], default: 'en' },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    isVerified: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

testimonialSchema.index({ isApproved: 1, isFeatured: 1, createdAt: -1 });

export const Testimonial = model('Testimonial', testimonialSchema);
