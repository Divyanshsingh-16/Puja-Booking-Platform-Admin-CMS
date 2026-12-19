import { Schema } from 'mongoose';

export const SENSITIVE_FIELDS = ['passwordHash', 'refreshTokenHash', 'passwordResetTokenHash', 'passwordResetExpiresAt'];

export const baseSchemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      for (const field of SENSITIVE_FIELDS) delete ret[field];
      return ret;
    },
  },
  toObject: { virtuals: true, versionKey: false },
};

/** Bilingual content: English is the fallback locale, Hindi may be empty until reviewed. */
export const bilingualSchema = new Schema(
  {
    en: { type: String, default: '', trim: true },
    hi: { type: String, default: '', trim: true },
  },
  { _id: false },
);

export const bilingualRequiredSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    hi: { type: String, default: '', trim: true },
  },
  { _id: false },
);

export const seoSchema = new Schema(
  {
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    keywords: { type: [String], default: [] },
    ogImage: { type: String, default: '' },
    canonical: { type: String, default: '' },
  },
  { _id: false },
);

export const mediaSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { en: { type: String, default: '' }, hi: { type: String, default: '' } },
    width: Number,
    height: Number,
  },
  { _id: false },
);

export const softDeleteFields = {
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
};

export function softDelete(doc: Record<string, unknown>, at = new Date()): void {
  doc.isDeleted = true;
  doc.deletedAt = at;
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
