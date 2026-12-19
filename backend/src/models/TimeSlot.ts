import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualSchema } from './common';

const timeSlotSchema = new Schema(
  {
    muhuratDate: { type: Schema.Types.ObjectId, ref: 'MuhuratDate', required: true, index: true },
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    label: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    capacity: { type: Number, default: 1, min: 1 },
    bookedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

timeSlotSchema.index({ muhuratDate: 1, startTime: 1 }, { unique: true });

export const TimeSlot = model('TimeSlot', timeSlotSchema);
