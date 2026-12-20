import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createUser } from './helpers';
import { User } from '../src/models/User';

const app = createApp();

describe('auth API', () => {
  it('registers a customer and returns an access token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Devotee One', email: 'one@example.com', password: 'Password123!' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.role).toBe('customer');
    expect(res.headers['set-cookie']?.[0]).toContain('refreshToken=');
  });

  it('rejects weak passwords', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Weak', email: 'weak@example.com', password: 'short' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects duplicate emails', async () => {
    const payload = { name: 'Dup', email: 'dup@example.com', password: 'Password123!' };
    expect((await request(app).post('/api/v1/auth/register').send(payload)).status).toBe(201);
    const res = await request(app).post('/api/v1/auth/register').send(payload);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('logs in and rejects wrong credentials', async () => {
    const { email, password } = await createUser('customer');
    const ok = await request(app).post('/api/v1/auth/login').send({ email, password });
    expect(ok.status).toBe(200);
    expect(ok.body.data.accessToken).toBeTruthy();

    const bad = await request(app).post('/api/v1/auth/login').send({ email, password: 'WrongPass123!' });
    expect(bad.status).toBe(401);
  });

  it('blocks customers from the admin login scope', async () => {
    const { email, password } = await createUser('customer');
    const res = await request(app).post('/api/v1/auth/login').send({ email, password, scope: 'admin' });
    expect(res.status).toBe(403);
  });

  it('protects /me', async () => {
    const anon = await request(app).get('/api/v1/auth/me');
    expect(anon.status).toBe(401);

    const { email, password } = await createUser('super_admin');
    const login = await request(app).post('/api/v1/auth/login').send({ email, password, scope: 'admin' });
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(email);
    expect(me.body.data.passwordHash).toBeUndefined();
  });

  it('rotates refresh tokens and revokes them on logout', async () => {
    const agent = request.agent(app);
    const { email, password } = await createUser('customer');
    const login = await agent.post('/api/v1/auth/login').send({ email, password });
    expect(login.status).toBe(200);

    const refreshed = await agent.post('/api/v1/auth/refresh').send({});
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toBeTruthy();

    const logout = await agent.post('/api/v1/auth/logout').send({});
    expect(logout.status).toBe(200);
    const afterLogout = await agent.post('/api/v1/auth/refresh').send({});
    expect(afterLogout.status).toBe(401);
  });

  it('rejects tokens for soft-deleted accounts', async () => {
    const { user, email, password } = await createUser('customer');
    const session = await request(app).post('/api/v1/auth/login').send({ email, password });
    const token = session.body.data.accessToken;
    await User.updateOne({ _id: user._id }, { $set: { isDeleted: true, deletedAt: new Date() } });
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('returns a generic response for unknown password reset emails', async () => {
    const res = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.data.devToken).toBeUndefined();
  });

  it('resets a password with a valid dev token (email not configured)', async () => {
    const { email } = await createUser('customer');
    const forgot = await request(app).post('/api/v1/auth/forgot-password').send({ email });
    expect(forgot.status).toBe(200);
    const token = forgot.body.data.devToken;
    expect(token).toBeTruthy();

    const reset = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'NewPassword123!' });
    expect(reset.status).toBe(200);

    const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'NewPassword123!' });
    expect(login.status).toBe(200);
  });
});
