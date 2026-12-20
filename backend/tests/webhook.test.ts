import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/integrations/razorpay', () => ({
  verifyWebhookSignature: () => true,
  verifyPaymentSignature: () => true,
  isPaymentsConfigured: () => true,
  getRazorpay: () => {
    throw new Error('gateway must not be called in webhook tests');
  },
}));

import request from 'supertest';
import { createApp } from '../src/app';
import { handlePaymentWebhook } from '../src/services/payment.service';
import { Payment } from '../src/models/Payment';
import { Booking } from '../src/models/Booking';
import { Refund } from '../src/models/Refund';
import { TimeSlot } from '../src/models/TimeSlot';
import { bookingPayload, createFixture } from './helpers';

const app = createApp();

function webhookBody(event: string, entity: Record<string, unknown>): Buffer {
  const key = event.startsWith('refund') ? 'refund' : 'payment';
  return Buffer.from(JSON.stringify({ event, payload: { [key]: { entity } } }));
}

describe('payment webhooks', () => {
  it('applies a captured payment exactly once', async () => {
    const fixture = await createFixture({ slotCapacity: 5 });
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const booking = await Booking.findOne({ bookingId: created.body.data.bookingId });
    await Payment.create({
      booking: booking!._id,
      customer: booking!.customer,
      amount: 500,
      mode: 'advance',
      provider: 'razorpay',
      razorpayOrderId: 'order_wh_1',
      receipt: 'rcpt_wh_1',
      status: 'created',
    });

    const raw = webhookBody('payment.captured', { order_id: 'order_wh_1', id: 'pay_wh_1' });
    const first = await handlePaymentWebhook(raw, 'signature', 'evt_captured_1');
    expect(first.status).toBe('processed');
    const afterFirst = await Booking.findById(booking!._id).lean();
    expect(afterFirst?.amount.paidAmount).toBe(500);

    const second = await handlePaymentWebhook(raw, 'signature', 'evt_captured_1');
    expect(second.status).toBe('duplicate');
    const afterSecond = await Booking.findById(booking!._id).lean();
    expect(afterSecond?.amount.paidAmount).toBe(500);
  });

  it('releases capacity when a refund is processed', async () => {
    const fixture = await createFixture({ slotCapacity: 5 });
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const booking = await Booking.findOne({ bookingId: created.body.data.bookingId });
    const payment = await Payment.create({
      booking: booking!._id,
      customer: booking!.customer,
      amount: 500,
      mode: 'advance',
      provider: 'razorpay',
      razorpayOrderId: 'order_wh_2',
      razorpayPaymentId: 'pay_wh_2',
      receipt: 'rcpt_wh_2',
      status: 'paid',
    });
    const refund = await Refund.create({
      payment: payment._id,
      booking: booking!._id,
      amount: 500,
      reason: 'Test refund',
      status: 'processing',
      razorpayRefundId: 'rfnd_wh_1',
    });

    const before = await TimeSlot.findById(fixture.timeSlotId).lean();
    expect(before?.bookedCount).toBe(1);

    const raw = webhookBody('refund.processed', { id: 'rfnd_wh_1' });
    const result = await handlePaymentWebhook(raw, 'signature', 'evt_refund_1');
    expect(result.status).toBe('processed');

    const after = await TimeSlot.findById(fixture.timeSlotId).lean();
    expect(after?.bookedCount).toBe(0);
    const updatedRefund = await Refund.findById(refund._id).lean();
    expect(updatedRefund?.status).toBe('processed');
    const updatedBooking = await Booking.findById(booking!._id).lean();
    expect(updatedBooking?.paymentStatus).toBe('refunded');
  });
});
