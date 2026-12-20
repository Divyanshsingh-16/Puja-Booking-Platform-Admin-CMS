import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { adminToken, bookingPayload, createFixture } from './helpers';
import { Booking } from '../src/models/Booking';
import { Payment } from '../src/models/Payment';

const app = createApp();

async function createBooking(name = 'Test Devotee', phone = '+919876543210') {
  const fixture = await createFixture({ slotCapacity: 5 });
  const payload = bookingPayload(fixture);
  const response = await request(app)
    .post('/api/v1/bookings')
    .send({ ...payload, devotee: { ...payload.devotee, name, phone } });
  const booking = await Booking.findOne({ bookingId: response.body.data.bookingId });
  return { fixture, booking };
}

describe('payments & refunds', () => {
  it('escapes HTML in receipts', async () => {
    const { booking } = await createBooking('<b>Evil</b>');
    const payment = await Payment.create({
      booking: booking!._id,
      customer: booking!.customer,
      amount: 500,
      mode: 'advance',
      provider: 'razorpay',
      razorpayOrderId: 'order_receipt_1',
      receipt: 'rcpt_1',
      status: 'paid',
      paidAt: new Date(),
    });

    const res = await request(app).get(`/api/v1/payments/${payment._id}/receipt?phone=${encodeURIComponent('+919876543210')}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain('&lt;b&gt;Evil&lt;/b&gt;');
    expect(res.text).not.toContain('<b>Evil</b>');
  });

  it('protects receipts by owner phone or admin', async () => {
    const { booking } = await createBooking();
    const payment = await Payment.create({
      booking: booking!._id,
      customer: booking!.customer,
      amount: 500,
      mode: 'advance',
      provider: 'razorpay',
      razorpayOrderId: 'order_receipt_2',
      receipt: 'rcpt_2',
      status: 'paid',
    });

    expect((await request(app).get(`/api/v1/payments/${payment._id}/receipt`)).status).toBe(403);
    expect(
      (await request(app).get(`/api/v1/payments/${payment._id}/receipt?phone=${encodeURIComponent('+910000000000')}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get(`/api/v1/payments/${payment._id}/receipt?phone=${encodeURIComponent('+919876543210')}`)).status,
    ).toBe(200);
  });

  it('checks booking ownership before creating a payment order', async () => {
    const { booking } = await createBooking();
    const noPhone = await request(app)
      .post('/api/v1/payments/create-order')
      .send({ bookingId: String(booking!._id), mode: 'advance' });
    expect(noPhone.status).toBe(403);

    const wrongPhone = await request(app)
      .post('/api/v1/payments/create-order')
      .send({ bookingId: String(booking!._id), mode: 'advance', phone: '+919000000000' });
    expect(wrongPhone.status).toBe(403);

    const rightPhone = await request(app)
      .post('/api/v1/payments/create-order')
      .send({ bookingId: String(booking!._id), mode: 'advance', phone: '+919876543210' });
    expect(rightPhone.status).toBe(503);
    expect(rightPhone.body.error.code).toBe('PAYMENTS_DISABLED');
  });

  it('returns 404 for unknown orders and rejects unverified signatures', async () => {
    const unknown = await request(app)
      .post('/api/v1/payments/verify')
      .send({ razorpayOrderId: 'order_unknown', razorpayPaymentId: 'pay_unknown', razorpaySignature: 'x'.repeat(20) });
    expect(unknown.status).toBe(404);

    const { booking } = await createBooking();
    await Payment.create({
      booking: booking!._id,
      customer: booking!.customer,
      amount: 500,
      mode: 'advance',
      provider: 'razorpay',
      razorpayOrderId: 'order_verify_1',
      receipt: 'rcpt_verify_1',
      status: 'created',
    });
    const bad = await request(app)
      .post('/api/v1/payments/verify')
      .send({ razorpayOrderId: 'order_verify_1', razorpayPaymentId: 'pay_1', razorpaySignature: 'x'.repeat(20) });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('PAYMENT_VERIFICATION_FAILED');
  });

  it('enforces refund workflow guards', async () => {
    const { booking } = await createBooking();
    const token = await adminToken(app);
    const auth = { Authorization: `Bearer ${token}` };

    const noPayment = await request(app)
      .post('/api/v1/payments/refunds/admin')
      .set(auth)
      .send({ bookingId: String(booking!._id), amount: 100, reason: 'Test refund' });
    expect(noPayment.status).toBe(400);

    await Payment.create({
      booking: booking!._id,
      customer: booking!.customer,
      amount: 500,
      mode: 'advance',
      provider: 'razorpay',
      razorpayOrderId: 'order_refund_1',
      razorpayPaymentId: 'pay_refund_1',
      receipt: 'rcpt_refund_1',
      status: 'paid',
      paidAt: new Date(),
    });

    const created = await request(app)
      .post('/api/v1/payments/refunds/admin')
      .set(auth)
      .send({ bookingId: String(booking!._id), amount: 100, reason: 'Test refund' });
    expect(created.status).toBe(201);
    const refundId = created.body.data._id as string;

    const processBeforeApprove = await request(app).post(`/api/v1/payments/refunds/admin/${refundId}/process`).set(auth);
    expect(processBeforeApprove.status).toBe(400);

    const approved = await request(app).post(`/api/v1/payments/refunds/admin/${refundId}/approve`).set(auth);
    expect(approved.status).toBe(200);

    const process = await request(app).post(`/api/v1/payments/refunds/admin/${refundId}/process`).set(auth);
    expect(process.status).toBe(503);

    const second = await request(app)
      .post('/api/v1/payments/refunds/admin')
      .set(auth)
      .send({ bookingId: String(booking!._id), amount: 50, reason: 'Second refund' });
    const rejected = await request(app)
      .post(`/api/v1/payments/refunds/admin/${second.body.data._id}/reject`)
      .set(auth)
      .send({ reason: 'Not eligible' });
    expect(rejected.status).toBe(200);
  });
});
