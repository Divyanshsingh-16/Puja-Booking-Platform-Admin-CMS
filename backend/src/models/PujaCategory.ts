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

const pujaCategorySchema = new Schema(
  {
    name: { type: bilingualRequiredSchema, required: true },
    slug: { type: String, required: true, unique: true, match: SLUG_PATTERN, lowercase: true, trim: true },
    description: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    image: { type: mediaSchema, default: null },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

export const PujaCategory = model('PujaCategory', pujaCategorySchema);
