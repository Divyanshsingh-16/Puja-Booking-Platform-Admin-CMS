import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualRequiredSchema, softDeleteFields } from './common';

const faqSchema = new Schema(
  {
    question: { type: bilingualRequiredSchema, required: true },
    answer: { type: bilingualRequiredSchema, required: true },
    category: { type: String, default: 'general', index: true },
    sortOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false, index: true },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

faqSchema.index({ isPublished: 1, category: 1, sortOrder: 1 });

export const FAQ = model('FAQ', faqSchema);
