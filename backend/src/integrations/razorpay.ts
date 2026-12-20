import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export function isPaymentsConfigured(): boolean {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

let client: Razorpay | null = null;

export function getRazorpay(): Razorpay {
  if (!isPaymentsConfigured()) {
    throw new ApiError(
      503,
      'PAYMENTS_DISABLED',
      'Online payments are not configured yet. Please contact us to complete your booking.',
    );
  }
  if (!client) {
    client = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
  }
  return client;
}

export function computePaymentSignature(orderId: string, paymentId: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

export function computeWebhookSignature(rawBody: Buffer | string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

function safeEqual(expected: string, received: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Server-side verification of a Razorpay checkout response. Never trust the client. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!isPaymentsConfigured()) return false;
  const expected = computePaymentSignature(orderId, paymentId, env.RAZORPAY_KEY_SECRET);
  return safeEqual(expected, signature);
}

/** Verifies the `x-razorpay-signature` header against the raw request body. */
export function verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = computeWebhookSignature(rawBody, env.RAZORPAY_WEBHOOK_SECRET);
  return safeEqual(expected, signature);
}
