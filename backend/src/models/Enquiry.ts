import { Schema, model } from 'mongoose';
import { baseSchemaOptions } from './common';

const enquirySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, default: '', trim: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 4000 },
    locale: { type: String, enum: ['en', 'hi'], default: 'en' },
    status: { type: String, enum: ['new', 'read', 'replied', 'closed'], default: 'new', index: true },
    adminNotes: { type: String, default: '' },
    ip: { type: String, default: '' },
  },
  baseSchemaOptions,
);

enquirySchema.index({ status: 1, createdAt: -1 });

export const Enquiry = model('Enquiry', enquirySchema);
