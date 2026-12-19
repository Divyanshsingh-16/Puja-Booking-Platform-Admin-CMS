import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualSchema } from './common';

/**
 * Outbox for email / WhatsApp / in-app notifications. A record is only marked
 * `sent` when the provider accepted it - never simulated.
 */
const notificationSchema = new Schema(
  {
    channel: { type: String, enum: ['email', 'whatsapp', 'in_app'], required: true, index: true },
    event: { type: String, required: true, index: true },
    recipient: { type: String, required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    locale: { type: String, enum: ['en', 'hi'], default: 'en' },
    subject: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    body: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
    status: {
      type: String,
      enum: ['queued', 'sent', 'failed', 'skipped'],
      default: 'queued',
      index: true,
    },
    providerMessageId: { type: String, default: '' },
    error: { type: String, default: '' },
    readAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

notificationSchema.index({ status: 1, createdAt: -1 });

export const Notification = model('Notification', notificationSchema);
