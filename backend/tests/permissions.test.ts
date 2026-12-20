import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@pandit/shared';
import { createApp } from '../src/app';
import { adminToken, createUser, login } from './helpers';

const app = createApp();

describe('role based access control', () => {
  it('grants the expected permission matrix', () => {
    expect(ROLE_PERMISSIONS.super_admin).toContain(PERMISSIONS.ADMINS_MANAGE);
    expect(ROLE_PERMISSIONS.booking_manager).toContain(PERMISSIONS.BOOKINGS_WRITE);
    expect(ROLE_PERMISSIONS.booking_manager).not.toContain(PERMISSIONS.SETTINGS_WRITE);
    expect(ROLE_PERMISSIONS.content_manager).toContain(PERMISSIONS.CONTENT_WRITE);
    expect(ROLE_PERMISSIONS.content_manager).not.toContain(PERMISSIONS.PAYMENTS_READ);
    expect(ROLE_PERMISSIONS.calendar_manager).toContain(PERMISSIONS.CALENDAR_WRITE);
    expect(ROLE_PERMISSIONS.finance_manager).toContain(PERMISSIONS.PAYMENTS_WRITE);
    expect(ROLE_PERMISSIONS.finance_manager).not.toContain(PERMISSIONS.CONTENT_WRITE);
  });

  it('rejects anonymous access to admin endpoints', async () => {
    const res = await request(app).get('/api/v1/settings');
    expect(res.status).toBe(401);
  });

  it('rejects customers from admin endpoints', async () => {
    const { email, password } = await createUser('customer');
    const session = await login(app, email, password);
    const res = await request(app)
      .get('/api/v1/settings')
      .set('Authorization', `Bearer ${session.body.data.accessToken}`);
    expect(res.status).toBe(403);
  });

  it('enforces permissions per role on the API', async () => {
    const bookingManager = await adminToken(app, 'booking_manager');
    expect((await request(app).get('/api/v1/settings').set('Authorization', `Bearer ${bookingManager}`)).status).toBe(403);
    expect(
      (await request(app).get('/api/v1/bookings/admin/all').set('Authorization', `Bearer ${bookingManager}`)).status,
    ).toBe(200);

    const finance = await adminToken(app, 'finance_manager');
    expect((await request(app).get('/api/v1/payments/admin/all').set('Authorization', `Bearer ${finance}`)).status).toBe(200);
    expect((await request(app).get('/api/v1/settings').set('Authorization', `Bearer ${finance}`)).status).toBe(403);

    const content = await adminToken(app, 'content_manager');
    expect((await request(app).get('/api/v1/faqs/admin/all').set('Authorization', `Bearer ${content}`)).status).toBe(200);
    expect((await request(app).get('/api/v1/payments/admin/all').set('Authorization', `Bearer ${content}`)).status).toBe(403);
  });

  it('enforces strong passwords for staff accounts', async () => {
    const token = await adminToken(app);
    const weak = await request(app)
      .post('/api/v1/admin-users')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Weak Admin', email: 'weak@example.com', password: 'password', role: 'booking_manager' });
    expect(weak.status).toBe(422);

    const strong = await request(app)
      .post('/api/v1/admin-users')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Strong Admin', email: 'strong@example.com', password: 'StrongPass123!', role: 'booking_manager' });
    expect(strong.status).toBe(201);
  });

  it('gives the super admin unrestricted access', async () => {
    const token = await adminToken(app, 'super_admin');
    expect((await request(app).get('/api/v1/settings').set('Authorization', `Bearer ${token}`)).status).toBe(200);
    expect((await request(app).get('/api/v1/audit-logs').set('Authorization', `Bearer ${token}`)).status).toBe(200);
    expect((await request(app).get('/api/v1/admin-users').set('Authorization', `Bearer ${token}`)).status).toBe(200);
  });

  it('does not reflect unknown CORS origins', async () => {
    const res = await request(app).get('/api/v1/pujas').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sets security headers and hides the framework', async () => {
    const res = await request(app).get('/api/v1/pujas');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-frame-options']).toBeTruthy();
  });
});
