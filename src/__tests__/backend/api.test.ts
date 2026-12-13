// @vitest-environment node
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../server/app.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';

describe('Express API Integration Tests (Supertest TDD)', () => {
  let store: LocalJsonStore;
  let app: ReturnType<typeof createApiApp>;

  const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

  beforeEach(async () => {
    store = new LocalJsonStore({ filePath: null });
    await store.seedAdmin({
      email: 'admin@stagepass.local',
      displayName: 'Stagepass Admin',
      passwordPlain: 'Admin@123',
    });
    app = createApiApp({
      store,
      sessionSecret: 'supertest-secret',
      storageBackendLabel: 'local-json',
    });
  });

  it('requires authentication for protected resources and never exposes password hashes', async () => {
    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toBeNull();

    const bookingsRes = await request(app).get('/api/bookings/me');
    expect(bookingsRes.status).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send({
      displayName: 'Riya Gupta',
      email: 'riya@example.com',
      password: 'Password123',
      role: 'admin', // Attempt privilege escalation must be ignored!
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('user');
    expect(regRes.body.user.passwordHash).toBeUndefined();
    expect(regRes.body.token).toBeTypeOf('string');

    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    expect(adminRes.status).toBe(403);
  });

  it('completes full admin event + seat adjustment and user booking/cancellation flow over HTTP', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@stagepass.local',
      password: 'Admin@123',
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');
    const adminToken = adminLogin.body.token as string;

    const createEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'IPL-FINAL',
        title: 'T20 Championship Night',
        venue: 'Wankhede Stadium, Mumbai',
        category: 'sports',
        description: 'Floodlit final match.',
        dateTimeIso: futureIso(12),
        ticketPricePaise: 250000,
        totalSeats: 40,
      });
    expect(createEvt.status).toBe(201);
    const eventId = createEvt.body.event.id as string;

    // Increase and decrease seats
    const addSeats = await request(app)
      .post(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ delta: 15 });
    expect(addSeats.status).toBe(200);
    expect(addSeats.body.event.seatsAvailable).toBe(55);

    const reduceSeats = await request(app)
      .post(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ delta: -5 });
    expect(reduceSeats.status).toBe(200);
    expect(reduceSeats.body.event.seatsAvailable).toBe(50);

    // Register normal attendee and book 3 tickets
    const userReg = await request(app).post('/api/auth/register').send({
      displayName: 'Dev Patel',
      email: 'dev@example.com',
      password: 'Password123',
    });
    const userToken = userReg.body.token as string;

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, tickets: 3 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.tickets).toBe(3);
    expect(bookRes.body.booking.totalPricePaise).toBe(750000);

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    const evtDetail = await request(app).get(`/api/events/${eventId}`);
    expect(evtDetail.status).toBe(200);
    expect(evtDetail.body.event.seatsAvailable).toBe(50);
  });

  it('supports authenticated profile updates and server-authoritative tier pricing on HTTP routes', async () => {
    const unauthPatch = await request(app).patch('/api/auth/profile').send({
      displayName: 'Hacker',
      email: 'hacker@example.com',
    });
    expect(unauthPatch.status).toBe(401);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@stagepass.local',
      password: 'Admin@123',
    });
    const adminToken = adminLogin.body.token as string;

    const createEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'TIER-50',
        title: 'Live Jazz Quartet',
        venue: 'Blue Frog',
        category: 'concert',
        description: 'Evening jazz.',
        dateTimeIso: futureIso(7),
        ticketPricePaise: 100000,
        totalSeats: 25,
      });
    const eventId = createEvt.body.event.id as string;

    const userReg = await request(app).post('/api/auth/register').send({
      displayName: 'Neha Singh',
      email: 'neha@example.com',
      password: 'Password123',
    });
    const userToken = userReg.body.token as string;

    const profileRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        displayName: 'Neha Verma',
        email: 'neha.verma@example.com', // Must be ignored
        role: 'admin', // Must be ignored
      });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.displayName).toBe('Neha Verma');
    expect(profileRes.body.user.email).toBe('neha@example.com');
    expect(profileRes.body.user.role).toBe('user');

    const goldBook = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, tickets: 2, tier: 'gold' });
    expect(goldBook.status).toBe(201);
    expect(goldBook.body.booking.tier).toBe('gold');
    expect(goldBook.body.booking.unitPricePaise).toBe(150000);
    expect(goldBook.body.booking.totalPricePaise).toBe(300000);
    expect(goldBook.body.booking.entryQrPayload).toContain('TIER-50');
    expect(goldBook.body.booking.entryQrPayload).toContain('GOLD');
  });

  it('enforces admin booking prohibition, supports custom tiers + Google Maps links, event attendee lists, and QR check-in', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@stagepass.local',
      password: 'Admin@123',
    });
    const adminToken = adminLogin.body.token as string;

    const createEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'MAPS-99',
        title: 'Terrace Vinyl Night',
        venue: 'Bandstand Amphitheatre',
        googleMapsUrl: 'https://maps.google.com/?q=Bandstand+Mumbai',
        category: 'concert',
        description: 'Sunset vinyl showcase.',
        dateTimeIso: futureIso(6),
        ticketPricePaise: 80000,
        ticketTiers: [
          { id: 'standing', name: 'Standing Patio', pricePaise: 80000 },
          { id: 'cabana', name: 'VIP Cabana', pricePaise: 320000 },
        ],
        totalSeats: 30,
      });
    expect(createEvt.status).toBe(201);
    expect(createEvt.body.event.googleMapsUrl).toBe('https://maps.google.com/?q=Bandstand+Mumbai');
    expect(createEvt.body.event.ticketTiers).toHaveLength(2);
    const eventId = createEvt.body.event.id as string;

    // Admin attempting to book is rejected with 403
    const adminBook = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventId, tickets: 1, tier: 'standing' });
    expect(adminBook.status).toBe(403);
    expect(adminBook.body.code).toBe('ADMIN_CANNOT_BOOK');

    // Normal user books VIP Cabana
    const userReg = await request(app).post('/api/auth/register').send({
      displayName: 'Sanya Kapoor',
      email: 'sanya@example.com',
      password: 'Password123',
    });
    const userToken = userReg.body.token as string;

    const userBook = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, tickets: 2, tier: 'cabana' });
    expect(userBook.status).toBe(201);
    expect(userBook.body.booking.tierName).toBe('VIP Cabana');
    expect(userBook.body.booking.totalPricePaise).toBe(640000);

    // Event bookings route requires admin
    const userListEventBookings = await request(app)
      .get(`/api/events/${eventId}/bookings`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userListEventBookings.status).toBe(403);

    const adminListEventBookings = await request(app)
      .get(`/api/events/${eventId}/bookings`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminListEventBookings.status).toBe(200);
    expect(adminListEventBookings.body.bookings).toHaveLength(1);
    expect(adminListEventBookings.body.bookings[0].userName).toBe('Sanya Kapoor');

    // QR verification requires admin
    const qrPayload = userBook.body.booking.entryQrPayload as string;
    const userQrAttempt = await request(app)
      .post('/api/bookings/verify-qr')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ payload: qrPayload, markCheckedIn: true });
    expect(userQrAttempt.status).toBe(403);

    const adminCheckIn = await request(app)
      .post('/api/bookings/verify-qr')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ payload: qrPayload, markCheckedIn: true });
    expect(adminCheckIn.status).toBe(200);
    expect(adminCheckIn.body.status).toBe('checked_in');

    const duplicateScan = await request(app)
      .post('/api/bookings/verify-qr')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ payload: qrPayload, markCheckedIn: true });
    expect(duplicateScan.status).toBe(200);
    expect(duplicateScan.body.status).toBe('already_checked_in');
  });

  it('sets appropriate Cache-Control headers for public event endpoints and private user/admin endpoints', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@stagepass.local',
      password: 'Admin@123',
    });
    const adminToken = adminLogin.body.token as string;

    const createEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CACHE-1',
        title: 'Cached Event',
        venue: 'City Hall',
        category: 'conference',
        description: 'Testing cache headers.',
        dateTimeIso: futureIso(5),
        ticketPricePaise: 50000,
        totalSeats: 20,
      });
    const eventId = createEvt.body.event.id as string;

    const listRes = await request(app).get('/api/events');
    expect(listRes.status).toBe(200);
    expect(listRes.headers['cache-control']).toMatch(/max-age=15/);

    const detailRes = await request(app).get(`/api/events/${eventId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.headers['cache-control']).toMatch(/max-age=15/);

    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.headers['cache-control']).toMatch(/no-store/);
  });
});
