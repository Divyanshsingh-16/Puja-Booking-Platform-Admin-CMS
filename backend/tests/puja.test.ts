import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { adminToken, createFixture, createUser, login } from './helpers';
import { Puja } from '../src/models/Puja';

const app = createApp();

describe('puja API', () => {
  it('lists only published pujas publicly', async () => {
    await createFixture({ published: true });
    await createFixture({ published: false });
    const res = await request(app).get('/api/v1/pujas');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });

  it('filters pujas by search and category', async () => {
    const fixture = await createFixture();
    const byCategory = await request(app).get(`/api/v1/puja-categories`);
    expect(byCategory.body.data.length).toBeGreaterThan(0);
    const categorySlug = byCategory.body.data[0].slug;
    const filtered = await request(app).get(`/api/v1/pujas?category=${categorySlug}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data[0]._id).toBe(fixture.pujaId);

    const empty = await request(app).get('/api/v1/pujas?search=zzzz-no-match');
    expect(empty.body.data).toHaveLength(0);
  });

  it('returns a puja by slug and 404 for drafts', async () => {
    const fixture = await createFixture();
    const puja = await Puja.findById(fixture.pujaId).lean();
    const res = await request(app).get(`/api/v1/pujas/${puja?.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(fixture.pujaId);

    await Puja.updateOne({ _id: fixture.pujaId }, { $set: { isPublished: false } });
    const draft = await request(app).get(`/api/v1/pujas/${puja?.slug}`);
    expect(draft.status).toBe(404);
  });

  it('allows an authorised admin to create, update and archive a puja', async () => {
    const token = await adminToken(app);
    const category = await request(app)
      .post('/api/v1/puja-categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: { en: 'New Category', hi: 'नई श्रेणी' } });
    expect(category.status).toBe(201);

    const created = await request(app)
      .post('/api/v1/pujas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: { en: 'Test Puja', hi: 'परीक्षण पूजा' },
        category: category.body.data._id,
        shortDescription: { en: 'Short', hi: '' },
        description: { en: 'Long', hi: '' },
        durationMinutes: 60,
        price: 2100,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.slug).toBe('test-puja');

    const updated = await request(app)
      .patch(`/api/v1/pujas/${created.body.data._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isPublished: true, isFeatured: true });
    expect(updated.status).toBe(200);
    expect(updated.body.data.isPublished).toBe(true);

    const archived = await request(app)
      .delete(`/api/v1/pujas/${created.body.data._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(archived.status).toBe(200);

    const publicList = await request(app).get('/api/v1/pujas');
    expect(publicList.body.data).toHaveLength(0);
  });

  it('rejects a puja with a non-existent category', async () => {
    const token = await adminToken(app);
    const res = await request(app)
      .post('/api/v1/pujas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: { en: 'Bad Category', hi: '' },
        category: '000000000000000000000000',
        shortDescription: { en: 'Short', hi: '' },
        description: { en: 'Long', hi: '' },
        durationMinutes: 60,
        price: 100,
      });
    expect(res.status).toBe(400);
  });

  it('requires the puja write permission', async () => {
    const { email, password } = await createUser('booking_manager');
    const session = await login(app, email, password, 'admin');
    const res = await request(app)
      .post('/api/v1/puja-categories')
      .set('Authorization', `Bearer ${session.body.data.accessToken}`)
      .send({ name: { en: 'Forbidden', hi: '' } });
    expect(res.status).toBe(403);
  });

  it('rejects anonymous writes', async () => {
    const res = await request(app).post('/api/v1/pujas').send({});
    expect(res.status).toBe(401);
  });
});
