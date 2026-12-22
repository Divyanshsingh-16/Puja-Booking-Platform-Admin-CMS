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

async function createPaidPayment(bookingId: unknown, receipt: string) {
  const booking = await Booking.findById(bookingId);
  return Payment.create({
    booking: booking!._id,
    customer: booking!.customer,
    amount: 500,
    mode: 'advance',
    provider: 'manual',
    method: 'cash',
    reference: `ref-${receipt}`,
    receipt,
    status: 'paid',
    paidAt: new Date(),
  });
}

describe('payment ledger & refunds', () => {
  it('escapes HTML in receipts', async () => {
    const { booking } = await createBooking('<b>Evil</b>');
    const payment = await createPaidPayment(booking!._id, 'rcpt_escape_1');

    const res = await request(app).get(`/api/v1/payments/${payment._id}/receipt?phone=${encodeURIComponent('+919876543210')}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain('&lt;b&gt;Evil&lt;/b&gt;');
    expect(res.text).not.toContain('<b>Evil</b>');
  });

  it('protects receipts by owner phone or admin', async () => {
    const { booking } = await createBooking();
    const payment = await createPaidPayment(booking!._id, 'rcpt_access_1');

    expect((await request(app).get(`/api/v1/payments/${payment._id}/receipt`)).status).toBe(403);
    expect(
      (await request(app).get(`/api/v1/payments/${payment._id}/receipt?phone=${encodeURIComponent('+910000000000')}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get(`/api/v1/payments/${payment._id}/receipt?phone=${encodeURIComponent('+919876543210')}`)).status,
    ).toBe(200);
  });

  it('keeps the payment ledger admin-only', async () => {
    expect((await request(app).get('/api/v1/payments/admin/all')).status).toBe(401);
    const token = await adminToken(app);
    expect(
      (await request(app).get('/api/v1/payments/admin/all').set('Authorization', `Bearer ${token}`)).status,
    ).toBe(200);
  });

  it('no longer exposes online gateway endpoints', async () => {
    expect((await request(app).post('/api/v1/payments/create-order').send({})).status).toBe(404);
    expect((await request(app).post('/api/v1/payments/verify').send({})).status).toBe(404);
    expect((await request(app).post('/api/v1/payments/webhook').send({})).status).toBe(404);
  });

  it('rejects refunds without a captured payment', async () => {
    const { booking } = await createBooking();
    const token = await adminToken(app);
    const res = await request(app)
      .post('/api/v1/payments/refunds/admin')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingId: String(booking!._id), amount: 100, reason: 'Test refund' });
    expect(res.status).toBe(400);
  });

  it('records, approves and rejects refunds without claiming money moved', async () => {
    const { booking } = await createBooking();
    await createPaidPayment(booking!._id, 'rcpt_refund_1');
    const token = await adminToken(app);
    const auth = { Authorization: `Bearer ${token}` };

    const created = await request(app)
      .post('/api/v1/payments/refunds/admin')
      .set(auth)
      .send({ bookingId: String(booking!._id), amount: 100, reason: 'Test refund' });
    expect(created.status).toBe(201);
    const refundId = created.body.data._id as string;
    expect(created.body.data.status).toBe('requested');

    const approved = await request(app).post(`/api/v1/payments/refunds/admin/${refundId}/approve`).set(auth);
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('approved');

    // Gateway processing was removed - there is no endpoint that moves money.
    const process = await request(app).post(`/api/v1/payments/refunds/admin/${refundId}/process`).set(auth);
    expect(process.status).toBe(404);

    const second = await request(app)
      .post('/api/v1/payments/refunds/admin')
      .set(auth)
      .send({ bookingId: String(booking!._id), amount: 50, reason: 'Second refund' });
    const rejected = await request(app)
      .post(`/api/v1/payments/refunds/admin/${second.body.data._id}/reject`)
      .set(auth)
      .send({ reason: 'Not eligible' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.status).toBe('rejected');
  });
});
