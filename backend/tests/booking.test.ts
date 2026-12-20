import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { adminToken, bookingPayload, createFixture } from './helpers';
import { Booking } from '../src/models/Booking';
import { TimeSlot } from '../src/models/TimeSlot';
import { MuhuratDate } from '../src/models/MuhuratDate';
import { Coupon } from '../src/models/Coupon';

const app = createApp();

describe('booking API', () => {
  it('creates a booking, reserves capacity and never confirms it automatically', async () => {
    const fixture = await createFixture();
    const res = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending_verification');
    expect(res.body.data.bookingId).toMatch(/^PJ-\d{4}-[A-Z0-9]{6}$/);
    expect(res.body.data.amount.totalAmount).toBe(1100);
    expect(res.body.data.amount.advanceAmount).toBe(500);
    expect(res.body.data.amount.paidAmount).toBe(0);

    const slot = await TimeSlot.findById(fixture.timeSlotId).lean();
    expect(slot?.bookedCount).toBe(1);
    const day = await MuhuratDate.findById(fixture.muhuratDateId).lean();
    expect(day?.bookedCount).toBe(1);
  });

  it('applies a coupon and increments its usage', async () => {
    const fixture = await createFixture();
    await Coupon.create({
      code: 'SAVE10',
      discountType: 'percent',
      value: 10,
      maxDiscount: 100,
      usageLimit: 1,
      isActive: true,
    });

    const res = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture, { couponCode: 'save10' }));
    expect(res.status).toBe(201);
    expect(res.body.data.amount.couponDiscount).toBe(100);
    expect(res.body.data.amount.totalAmount).toBe(1000);

    const coupon = await Coupon.findOne({ code: 'SAVE10' }).lean();
    expect(coupon?.usedCount).toBe(1);

    const second = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture, { couponCode: 'SAVE10' }));
    expect(second.status).toBe(400);
  });

  it('rejects an unsupported puja on a restricted date', async () => {
    const fixture = await createFixture();
    const other = await createFixture({ daysFromNow: 10 });
    const res = await request(app)
      .post('/api/v1/bookings')
      .send(bookingPayload({ ...fixture, pujaId: other.pujaId }));
    expect(res.status).toBe(400);
  });

  it('rejects unavailable and past dates', async () => {
    const unavailable = await createFixture({ dateStatus: 'unavailable' });
    const res1 = await request(app).post('/api/v1/bookings').send(bookingPayload(unavailable));
    expect(res1.status).toBe(400);

    const past = await createFixture({ daysFromNow: -3 });
    const res2 = await request(app).post('/api/v1/bookings').send(bookingPayload(past));
    expect(res2.status).toBe(400);
    expect(res2.body.error.message).toMatch(/passed/i);
  });

  it('rejects bookings when the time slot is full', async () => {
    const fixture = await createFixture({ slotCapacity: 1 });
    const first = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    expect(first.status).toBe(201);
    const second = await request(app)
      .post('/api/v1/bookings')
      .send(bookingPayload(fixture, { devotee: { ...bookingPayload(fixture).devotee, phone: '+919876543211' } }));
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('SLOT_FULL');
  });

  it('prevents double booking when two requests race for the last slot', async () => {
    const fixture = await createFixture({ slotCapacity: 1 });
    const base = bookingPayload(fixture);
    const [a, b] = await Promise.all([
      request(app).post('/api/v1/bookings').send({ ...base, devotee: { ...base.devotee, phone: '+919876500001' } }),
      request(app).post('/api/v1/bookings').send({ ...base, devotee: { ...base.devotee, phone: '+919876500002' } }),
    ]);
    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 409]);
    const slot = await TimeSlot.findById(fixture.timeSlotId).lean();
    expect(slot?.bookedCount).toBe(1);
    const day = await MuhuratDate.findById(fixture.muhuratDateId).lean();
    expect(day?.bookedCount).toBe(1);
  });

  it('looks up a guest booking with booking ID and phone only', async () => {
    const fixture = await createFixture();
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const bookingId = created.body.data.bookingId;

    const ok = await request(app).post('/api/v1/bookings/lookup').send({ bookingId, phone: '+919876543210' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.bookingId).toBe(bookingId);
    expect(ok.body.data.adminNotes).toBeUndefined();

    const denied = await request(app).post('/api/v1/bookings/lookup').send({ bookingId, phone: '+910000000000' });
    expect(denied.status).toBe(404);
  });

  it('accepts a cancellation request and records it in history', async () => {
    const fixture = await createFixture();
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const booking = await Booking.findOne({ bookingId: created.body.data.bookingId }).lean();
    const res = await request(app)
      .post(`/api/v1/bookings/${booking?._id}/cancel-request`)
      .send({ phone: '+919876543210', reason: 'Schedule changed' });
    expect(res.status).toBe(200);
    const history = await request(app)
      .get(`/api/v1/bookings/admin/${booking?._id}`)
      .set('Authorization', `Bearer ${await adminToken(app)}`);
    expect(history.status).toBe(200);
    expect(history.body.data.history[0].action).toBe('cancellation_requested');
  });

  it('enforces admin status transitions and releases capacity on cancellation', async () => {
    const fixture = await createFixture();
    const created = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture));
    const booking = await Booking.findOne({ bookingId: created.body.data.bookingId });
    const token = await adminToken(app);

    const confirmed = await request(app)
      .patch(`/api/v1/bookings/admin/${booking?._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed', note: 'Approved' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe('confirmed');

    const invalid = await request(app)
      .patch(`/api/v1/bookings/admin/${booking?._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'pending_payment' });
    expect(invalid.status).toBe(400);

    const cancelled = await request(app)
      .patch(`/api/v1/bookings/admin/${booking?._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'cancelled', note: 'Customer request' });
    expect(cancelled.status).toBe(200);

    const slot = await TimeSlot.findById(fixture.timeSlotId).lean();
    expect(slot?.bookedCount).toBe(0);
    const day = await MuhuratDate.findById(fixture.muhuratDateId).lean();
    expect(day?.bookedCount).toBe(0);
  });

  it('validates required devotee fields and terms acceptance', async () => {
    const fixture = await createFixture();
    const missingTerms = await request(app)
      .post('/api/v1/bookings')
      .send({ ...bookingPayload(fixture), termsAccepted: false });
    expect(missingTerms.status).toBe(422);

    const badPhone = await request(app)
      .post('/api/v1/bookings')
      .send({ ...bookingPayload(fixture), devotee: { ...bookingPayload(fixture).devotee, phone: 'abc' } });
    expect(badPhone.status).toBe(422);
  });

  it('enforces per-devotee coupon limits', async () => {
    const fixture = await createFixture({ slotCapacity: 3 });
    await Coupon.create({
      code: 'ONCE',
      discountType: 'fixed',
      value: 50,
      perUserLimit: 1,
      usageLimit: 10,
      isActive: true,
    });
    const first = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture, { couponCode: 'ONCE' }));
    expect(first.status).toBe(201);
    const second = await request(app).post('/api/v1/bookings').send(bookingPayload(fixture, { couponCode: 'ONCE' }));
    expect(second.status).toBe(400);
    expect(second.body.error.code).toBe('COUPON_USER_LIMIT');
  });

  it('releases capacity exactly once under concurrent cancellation', async () => {
    const fixture = await createFixture({ slotCapacity: 5, dayCapacity: 5 });
    const base = bookingPayload(fixture);
    const first = await request(app)
      .post('/api/v1/bookings')
      .send({ ...base, devotee: { ...base.devotee, phone: '+919876511111' } });
    const second = await request(app)
      .post('/api/v1/bookings')
      .send({ ...base, devotee: { ...base.devotee, phone: '+919876522222' } });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const booking = await Booking.findOne({ bookingId: first.body.data.bookingId });
    const token = await adminToken(app);
    const cancel = () =>
      request(app)
        .patch(`/api/v1/bookings/admin/${booking?._id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'cancelled' });

    const [a, b] = await Promise.all([cancel(), cancel()]);
    expect([a.status, b.status]).toEqual([200, 200]);

    const slot = await TimeSlot.findById(fixture.timeSlotId).lean();
    expect(slot?.bookedCount).toBe(1);
  });
});
