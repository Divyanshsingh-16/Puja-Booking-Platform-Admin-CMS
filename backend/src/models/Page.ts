import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualRequiredSchema, seoSchema, SLUG_PATTERN, softDeleteFields } from './common';

const pageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, match: SLUG_PATTERN, lowercase: true, trim: true },
    title: { type: bilingualRequiredSchema, required: true },
    content: { type: bilingualRequiredSchema, required: true },
    seo: { type: seoSchema, default: () => ({}) },
    isPublished: { type: Boolean, default: false, index: true },
    isSystem: { type: Boolean, default: false },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

export const Page = model('Page', pageSchema);
