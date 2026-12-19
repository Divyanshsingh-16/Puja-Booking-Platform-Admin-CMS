import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualRequiredSchema } from './common';

const menuItemSchema = new Schema(
  {
    label: { type: bilingualRequiredSchema, required: true },
    url: { type: String, required: true },
    isExternal: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true },
);

const menuSchema = new Schema(
  {
    location: { type: String, enum: ['header', 'footer', 'footer_legal'], required: true, unique: true, index: true },
    items: { type: [menuItemSchema], default: [] },
  },
  baseSchemaOptions,
);

export const Menu = model('Menu', menuSchema);
