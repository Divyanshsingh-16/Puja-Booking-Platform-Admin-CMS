import { Schema, model } from 'mongoose';
import {
  baseSchemaOptions,
  bilingualRequiredSchema,
  bilingualSchema,
  mediaSchema,
  seoSchema,
  SLUG_PATTERN,
  softDeleteFields,
} from './common';

const faqItemSchema = new Schema(
  {
    question: { type: bilingualRequiredSchema, required: true },
    answer: { type: bilingualRequiredSchema, required: true },
  },
  { _id: false },
);

const pujaSchema = new Schema(
  {
    name: { type: bilingualRequiredSchema, required: true },
    slug: { type: String, required: true, unique: true, match: SLUG_PATTERN, lowercase: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: 'PujaCategory', required: true, index: true },
    shortDescription: { type: bilingualRequiredSchema, required: true },
    description: { type: bilingualRequiredSchema, required: true },
    significance: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    benefits: { type: [bilingualSchema], default: [] },
    vidhi: { type: [bilingualSchema], default: [] },
    samagri: { type: [bilingualSchema], default: [] },
    preparation: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    durationMinutes: { type: Number, required: true, min: 15, max: 24 * 60 },
    price: { type: Number, required: true, min: 0 },
    advanceAmount: { type: Number, default: 0, min: 0 },
    priceOnRequest: { type: Boolean, default: false },
    featuredImage: { type: mediaSchema, default: null },
    gallery: { type: [mediaSchema], default: [] },
    faqs: { type: [faqItemSchema], default: [] },
    seo: { type: seoSchema, default: () => ({}) },
    isFeatured: { type: Boolean, default: false, index: true },
    isPublished: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, default: 0 },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

pujaSchema.index({ isPublished: 1, isFeatured: 1, sortOrder: 1 });
pujaSchema.index({ 'name.en': 'text', 'name.hi': 'text', 'shortDescription.en': 'text', 'shortDescription.hi': 'text' });

export const Puja = model('Puja', pujaSchema);
