import { Schema, model } from 'mongoose';
import { MUHURAT_STATUSES } from '@pandit/shared';
import { baseSchemaOptions, bilingualSchema, softDeleteFields } from './common';

/**
 * A Muhurat date is managed manually by the calendar manager. Panchang fields
 * are never generated automatically - they must be verified and entered by a
 * human. One document per calendar date.
 */
const muhuratDateSchema = new Schema(
  {
    date: { type: Date, required: true },
    tithi: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    nakshatra: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    muhuratStart: { type: String, default: '' },
    muhuratEnd: { type: String, default: '' },
    status: { type: String, enum: MUHURAT_STATUSES, default: 'unavailable', index: true },
    isSpecial: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    festival: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    capacity: { type: Number, default: 0, min: 0 },
    bookedCount: { type: Number, default: 0, min: 0 },
    supportedPujas: [{ type: Schema.Types.ObjectId, ref: 'Puja' }],
    instructions: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    adminNotes: { type: String, default: '' },
    isPublished: { type: Boolean, default: false, index: true },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

muhuratDateSchema.index({ isPublished: 1, date: 1 });
// Soft-deleted dates must not block re-creating the same calendar date.
muhuratDateSchema.index({ date: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });

export const MuhuratDate = model('MuhuratDate', muhuratDateSchema);
