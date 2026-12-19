import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualRequiredSchema, mediaSchema, softDeleteFields } from './common';

const gallerySchema = new Schema(
  {
    title: { type: bilingualRequiredSchema, required: true },
    type: { type: String, enum: ['image', 'video'], default: 'image', index: true },
    category: {
      type: String,
      enum: ['puja', 'temple', 'pandit', 'videos', 'other'],
      default: 'other',
      index: true,
    },
    media: { type: mediaSchema, required: true },
    thumbnail: { type: mediaSchema, default: null },
    youtubeId: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false, index: true },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

gallerySchema.index({ isPublished: 1, type: 1, category: 1, sortOrder: 1 });

export const Gallery = model('Gallery', gallerySchema);
