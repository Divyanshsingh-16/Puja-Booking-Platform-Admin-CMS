import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app';
import { Booking } from '../src/models/Booking';
import { adminToken, bookingPayload, createFixture } from './helpers';

const app = createApp();

describe('payment functionality removal', () => {
  it('no longer exposes payment, refund or coupon API routes', async () => {
    const checks: [string, string][] = [
      ['post', '/api/v1/payments/create-order'],
      ['post', '/api/v1/payments/verify'],
      ['post', '/api/v1/payments/webhook'],
      ['get', '/api/v1/payments/admin/all'],
      ['get', '/api/v1/payments/refunds/admin/all'],
      ['post', '/api/v1/payments/refunds/admin'],
      ['get', '/api/v1/coupons/admin/all'],
      ['post', '/api/v1/coupons/validate'],
    ];
    for (const [method, path] of checks) {
      const res = method === 'get' ? await request(app).get(path) : await request(app).post(path).send({});
      expect(res.status, `${method.toUpperCase()} ${path}`).toBe(404);
    }
  });

  it('creates a booking without any payment data or payment records', async () => {
    const fixture = await createFixture();
    const res = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending_verification');
    for (const field of ['amount', 'paymentStatus', 'payments', 'coupon']) {
      expect(res.body.data[field]).toBeUndefined();
    }

    const stored = (await Booking.findOne({ bookingId: res.body.data.bookingId }).lean()) as Record<string, unknown>;
    expect(stored).toBeTruthy();
    for (const field of ['amount', 'paymentStatus', 'coupon']) expect(stored[field]).toBeUndefined();

    const paymentDocs = await mongoose.connection.collection('payments').countDocuments();
    expect(paymentDocs).toBe(0);
  });

  it('keeps existing bookings accessible after the schema change', async () => {
    const fixture = await createFixture();
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const lookup = await request(app)
      .post('/api/v1/bookings/lookup')
      .send({ bookingId: created.body.data.bookingId, phone: '+919876543210' });
    expect(lookup.status).toBe(200);
    expect(lookup.body.data.bookingId).toBe(created.body.data.bookingId);
  });

  it('exposes no payment fields in public settings', async () => {
    const res = await request(app).get('/api/v1/settings/public');
    expect(res.status).toBe(200);
    expect(res.body.data.integrations.payments).toBeUndefined();
    expect(res.body.data.booking.advancePercentage).toBeUndefined();
  });

  it('supports admin booking management without payment', async () => {
    const fixture = await createFixture();
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const booking = await Booking.findOne({ bookingId: created.body.data.bookingId });
    const token = await adminToken(app);
    const confirmed = await request(app)
      .patch(`/api/v1/bookings/admin/${booking?._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed', note: 'Verified by phone' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe('confirmed');
  });
});
