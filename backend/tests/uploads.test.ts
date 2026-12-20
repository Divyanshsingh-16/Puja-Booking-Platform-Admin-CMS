import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { adminToken } from './helpers';

const app = createApp();

describe('upload validation', () => {
  it('rejects files larger than 8 MB with a clear 400', async () => {
    const token = await adminToken(app);
    const res = await request(app)
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.alloc(8 * 1024 * 1024 + 1, 1), { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('UPLOAD_ERROR');
  });

  it('rejects unsupported mime types', async () => {
    const token = await adminToken(app);
    const res = await request(app)
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('hello'), { filename: 'note.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });

  it('requires an admin with content permission', async () => {
    const res = await request(app)
      .post('/api/v1/uploads')
      .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]), {
        filename: 'x.png',
        contentType: 'image/png',
      });
    expect(res.status).toBe(401);
  });
});
