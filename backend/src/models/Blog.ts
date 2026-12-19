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

const blogCategorySchema = new Schema(
  {
    name: { type: bilingualRequiredSchema, required: true },
    slug: { type: String, required: true, unique: true, match: SLUG_PATTERN, lowercase: true, trim: true },
    description: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    isActive: { type: Boolean, default: true, index: true },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

export const BlogCategory = model('BlogCategory', blogCategorySchema);

const blogSchema = new Schema(
  {
    title: { type: bilingualRequiredSchema, required: true },
    slug: { type: String, required: true, unique: true, match: SLUG_PATTERN, lowercase: true, trim: true },
    excerpt: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    content: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    featuredImage: { type: mediaSchema, default: null },
    category: { type: Schema.Types.ObjectId, ref: 'BlogCategory', required: true, index: true },
    authorName: { type: String, default: 'Pandit Ji' },
    author: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    tags: { type: [String], default: [] },
    seo: { type: seoSchema, default: () => ({}) },
    isPublished: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null, index: true },
    readingMinutes: { type: Number, default: 3, min: 1 },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

blogSchema.index({ isPublished: 1, publishedAt: -1 });

export const Blog = model('Blog', blogSchema);
