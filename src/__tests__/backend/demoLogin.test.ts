// @vitest-environment node
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../server/app.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';

describe('Server Demo User Login Endpoint (TDD)', () => {
  let store: LocalJsonStore;

  beforeEach(async () => {
    store = new LocalJsonStore({ filePath: null });
    const admin = await store.seedAdmin({
      email: 'admin@stagepass.local',
      displayName: 'Stagepass Admin',
      passwordPlain: 'Admin@123',
    });
    await store.createEvent(admin.uid, {
      eventCode: 'DEMO-1',
      title: 'Demo Showcase Concert',
      venue: 'Mumbai Hall',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'concert',
      description: 'Showcase event.',
      imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
      dateTimeIso: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      ticketPricePaise: 100000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 100000 }],
      totalSeats: 100,
    });
  });

  it('logs in strictly as standard Demo User via POST /api/auth/demo even if role: admin is passed', async () => {
    const app = createApiApp({
      store,
      sessionSecret: 'test-secret',
      storageBackendLabel: 'local-json',
    });

    const userRes = await request(app).post('/api/auth/demo').send({});
    expect(userRes.status).toBe(200);
    expect(userRes.body.user.role).toBe('user');
    expect(userRes.body.token).toBeTruthy();

    // Even if someone tampers with the request body, it never grants admin access
    const tamperedRes = await request(app).post('/api/auth/demo').send({ role: 'admin' });
    expect(tamperedRes.status).toBe(200);
    expect(tamperedRes.body.user.role).toBe('user');

    // Demo User cannot access admin routes
    const adminCheck = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${userRes.body.token}`);
    expect(adminCheck.status).toBe(403);
  });
});
