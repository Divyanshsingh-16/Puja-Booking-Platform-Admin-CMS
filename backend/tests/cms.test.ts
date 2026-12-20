import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { adminToken } from './helpers';
import { Testimonial } from '../src/models/Testimonial';
import { PujaCategory } from '../src/models/PujaCategory';

const app = createApp();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('CMS input safety', () => {
  it('rejects unsafe menu URLs and accepts relative paths', async () => {
    const token = await adminToken(app);
    const bad = await request(app)
      .put('/api/v1/menus/header')
      .set(auth(token))
      .send({ items: [{ label: { en: 'Bad', hi: '' }, url: 'javascript:alert(1)' }] });
    expect(bad.status).toBe(422);

    const good = await request(app)
      .put('/api/v1/menus/header')
      .set(auth(token))
      .send({ items: [{ label: { en: 'Pujas', hi: 'पूजा' }, url: '/puja-services' }] });
    expect(good.status).toBe(200);
  });

  it('rejects unsafe settings links', async () => {
    const token = await adminToken(app);
    const badMap = await request(app)
      .put('/api/v1/settings')
      .set(auth(token))
      .send({ business: { mapsUrl: 'javascript:alert(1)' } });
    expect(badMap.status).toBe(422);

    const badAnnouncement = await request(app)
      .put('/api/v1/settings')
      .set(auth(token))
      .send({ announcement: { link: 'javascript:alert(1)' } });
    expect(badAnnouncement.status).toBe(422);

    const good = await request(app)
      .put('/api/v1/settings')
      .set(auth(token))
      .send({
        business: { mapsUrl: 'https://maps.google.com/place/Trimbakeshwar' },
        announcement: { link: '/puja-dates' },
      });
    expect(good.status).toBe(200);
  });

  it('rejects unsafe media URLs', async () => {
    const token = await adminToken(app);
    const category = await PujaCategory.create({ name: { en: 'Media Cat', hi: '' }, slug: 'media-cat' });
    const bad = await request(app)
      .post('/api/v1/pujas')
      .set(auth(token))
      .send({
        name: { en: 'Media Puja', hi: '' },
        category: String(category._id),
        shortDescription: { en: 's', hi: '' },
        description: { en: 'd', hi: '' },
        durationMinutes: 60,
        price: 100,
        featuredImage: { url: 'javascript:alert(1)' },
      });
    expect(bad.status).toBe(422);
  });

  it('does not let admins mark testimonials as verified', async () => {
    const token = await adminToken(app);
    const testimonial = await Testimonial.create({
      name: 'Real Devotee',
      rating: 5,
      message: { en: 'A genuine experience', hi: '' },
      isApproved: false,
      isVerified: false,
    });

    const res = await request(app)
      .patch(`/api/v1/testimonials/admin/${testimonial._id}`)
      .set(auth(token))
      .send({ isApproved: true, isVerified: true });
    expect(res.status).toBe(200);

    const after = await Testimonial.findById(testimonial._id).lean();
    expect(after?.isApproved).toBe(true);
    expect(after?.isVerified).toBe(false);

    const publicList = await request(app).get('/api/v1/testimonials');
    const publicEntry = publicList.body.data.find((entry: { _id: string }) => entry._id === String(testimonial._id));
    expect(publicEntry.name).toBe('Real Devotee');
    expect(publicEntry.booking).toBeUndefined();
    expect(publicEntry.approvedBy).toBeUndefined();

    const deleted = await request(app)
      .delete(`/api/v1/testimonials/admin/${testimonial._id}`)
      .set(auth(token));
    expect(deleted.status).toBe(200);
    expect(await Testimonial.findById(testimonial._id)).toBeNull();
  });

  it('supports editing and deleting coupons', async () => {
    const token = await adminToken(app);
    const created = await request(app)
      .post('/api/v1/coupons')
      .set(auth(token))
      .send({ code: 'AUDIT10', discountType: 'percent', value: 10 });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .patch(`/api/v1/coupons/${created.body.data._id}`)
      .set(auth(token))
      .send({ isActive: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.isActive).toBe(false);

    const deleted = await request(app).delete(`/api/v1/coupons/${created.body.data._id}`).set(auth(token));
    expect(deleted.status).toBe(200);
  });
});
