import { Schema, model } from 'mongoose';
import { baseSchemaOptions } from './common';

/** Idempotency ledger for payment gateway webhooks. */
const webhookEventSchema = new Schema(
  {
    provider: { type: String, required: true, index: true },
    eventId: { type: String, required: true },
    eventType: { type: String, required: true },
    payloadHash: { type: String, required: true },
    status: { type: String, enum: ['processing', 'processed', 'failed', 'ignored'], default: 'processing', index: true },
    error: { type: String, default: '' },
    processedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

export const WebhookEvent = model('WebhookEvent', webhookEventSchema);
