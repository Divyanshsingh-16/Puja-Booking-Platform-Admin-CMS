import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { adminToken } from './helpers';

const app = createApp();

function futureDate(days = 20): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

describe('muhurat and calendar API', () => {
  it('lets a calendar manager create a date and slot, then exposes it publicly', async () => {
    const token = await adminToken(app, 'calendar_manager');
    const date = futureDate();
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));

    const created = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date,
        capacity: 4,
        status: 'available',
        isPublished: true,
        muhuratStart: '08:00',
        muhuratEnd: '12:00',
      });
    expect(created.status).toBe(201);

    const slot = await request(app)
      .post('/api/v1/time-slots')
      .set('Authorization', `Bearer ${token}`)
      .send({ muhuratDate: created.body.data._id, startTime: '08:00', endTime: '10:00', capacity: 2 });
    expect(slot.status).toBe(201);

    const calendar = await request(app).get(`/api/v1/calendar?year=${year}&month=${month}`);
    expect(calendar.status).toBe(200);
    const day = calendar.body.data.find((item: { date: string }) => item.date.startsWith(date));
    expect(day).toBeTruthy();
    expect(day.displayStatus).toBe('available');
    expect(day.bookable).toBe(true);
    expect(day.slots[0].remaining).toBe(2);
  });

  it('rejects duplicate dates and invalid slots', async () => {
    const token = await adminToken(app);
    const date = futureDate(25);
    const first = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date, capacity: 2, status: 'available', isPublished: true });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date, capacity: 2 });
    expect(duplicate.status).toBe(409);

    const badSlot = await request(app)
      .post('/api/v1/time-slots')
      .set('Authorization', `Bearer ${token}`)
      .send({ muhuratDate: first.body.data._id, startTime: '10:00', endTime: '09:00' });
    expect(badSlot.status).toBe(400);
  });

  it('hides unpublished dates from the public calendar', async () => {
    const token = await adminToken(app);
    const date = futureDate(30);
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));
    const created = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date, capacity: 2, status: 'available', isPublished: false });
    expect(created.status).toBe(201);

    const calendar = await request(app).get(`/api/v1/calendar?year=${year}&month=${month}`);
    expect(calendar.body.data.some((item: { date: string }) => item.date.startsWith(date))).toBe(false);

    const adminList = await request(app)
      .get('/api/v1/muhurat/admin/all')
      .set('Authorization', `Bearer ${token}`);
    expect(adminList.body.data.some((item: { _id: string }) => item._id === created.body.data._id)).toBe(true);
  });

  it('shows blocked dates as unavailable', async () => {
    const token = await adminToken(app);
    const date = futureDate(35);
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));
    await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date, capacity: 2, status: 'available', isPublished: true, isBlocked: true });

    const calendar = await request(app).get(`/api/v1/calendar?year=${year}&month=${month}`);
    const day = calendar.body.data.find((item: { date: string }) => item.date.startsWith(date));
    expect(day.displayStatus).toBe('unavailable');
    expect(day.bookable).toBe(false);
  });

  it('bulk imports dates', async () => {
    const token = await adminToken(app);
    const res = await request(app)
      .post('/api/v1/muhurat/bulk-import')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ date: futureDate(40), capacity: 3, status: 'special', isSpecial: true }, { date: futureDate(41), capacity: 3 }], publish: true });
    expect(res.status).toBe(200);
    expect(res.body.data.created).toBe(2);
  });

  it('requires calendar permissions', async () => {
    const token = await adminToken(app, 'content_manager');
    const res = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: futureDate(45), capacity: 2 });
    expect(res.status).toBe(403);
  });

  it('validates calendar query params', async () => {
    const res = await request(app).get('/api/v1/calendar?year=abc&month=13');
    expect(res.status).toBe(422);
  });

  it('allows recreating a date after soft deletion', async () => {
    const token = await adminToken(app);
    const date = futureDate(60);
    const created = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date, capacity: 2, status: 'available' });
    expect(created.status).toBe(201);

    const deleted = await request(app)
      .delete(`/api/v1/muhurat/${created.body.data._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);

    const again = await request(app)
      .post('/api/v1/muhurat')
      .set('Authorization', `Bearer ${token}`)
      .send({ date, capacity: 2, status: 'available' });
    expect(again.status).toBe(201);
  });
});
