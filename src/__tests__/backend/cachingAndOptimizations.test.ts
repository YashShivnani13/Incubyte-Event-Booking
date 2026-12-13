// @vitest-environment node
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../../server/app.ts';
import { CachedAppStore } from '../../server/repositories/CachedAppStore.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';
import { BookingService } from '../../server/services/BookingService.ts';

describe('Server-Side Caching & Firestore Read Optimizations (TDD)', () => {
  let baseStore: LocalJsonStore;
  const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

  beforeEach(async () => {
    baseStore = new LocalJsonStore({ filePath: null });
    await baseStore.seedAdmin({
      email: 'admin@stagepass.local',
      displayName: 'Stagepass Admin',
      passwordPlain: 'Admin@123',
    });
  });

  it('caches listEvents, getEventById, getUserById, and invalidates affected caches on mutations', async () => {
    const listEventsSpy = vi.spyOn(baseStore, 'listEvents');
    const getEventByIdSpy = vi.spyOn(baseStore, 'getEventById');
    const getUserByIdSpy = vi.spyOn(baseStore, 'getUserById');

    const cached = new CachedAppStore(baseStore, {
      eventsTtlMs: 30_000,
      userTtlMs: 60_000,
      bookingsTtlMs: 15_000,
    });

    const admin = (await baseStore.getUserByEmail('admin@stagepass.local'))!;

    const evt = await cached.createEvent(admin.uid, {
      eventCode: 'OPT-100',
      title: 'Optimized Concert',
      venue: 'Mumbai Arena',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'concert',
      description: 'Testing server cache behavior.',
      imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
      dateTimeIso: futureIso(5),
      ticketPricePaise: 120000,
      ticketTiers: [
        { id: 'silver', name: 'Silver Standard', pricePaise: 120000 },
      ],
      totalSeats: 50,
    });

    // Repeated listEvents & concurrent calls share a single underlying store read
    const [a, b] = await Promise.all([cached.listEvents(), cached.listEvents()]);
    const c = await cached.listEvents();
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(1);
    expect(c).toHaveLength(1);
    expect(listEventsSpy).toHaveBeenCalledTimes(1);

    // createEvent & listEvents warmed events:item cache -> 0 reads; after clear, 2 calls -> 1 read
    await cached.getEventById(evt.id);
    expect(getEventByIdSpy).toHaveBeenCalledTimes(0);
    cached.clear();
    await cached.getEventById(evt.id);
    await cached.getEventById(evt.id);
    expect(getEventByIdSpy).toHaveBeenCalledTimes(1);

    // getUserById is cached across calls
    await cached.getUserById(admin.uid);
    await cached.getUserById(admin.uid);
    await cached.getUserById(admin.uid);
    expect(getUserByIdSpy).toHaveBeenCalledTimes(1);

    // Seat adjustment invalidates events:list and warms events:item with fresh seats
    await cached.adjustSeats(evt.id, 10);
    const updatedList = await cached.listEvents();
    expect(updatedList[0]?.seatsAvailable).toBe(60);
    expect(listEventsSpy).toHaveBeenCalledTimes(2);

    const updatedEvt = await cached.getEventById(evt.id);
    expect(updatedEvt?.seatsAvailable).toBe(60);
    expect(getEventByIdSpy).toHaveBeenCalledTimes(1);

    // Booking invalidates event & user booking caches immediately
    const attendee = await cached.createUser({
      email: 'attendee@example.com',
      displayName: 'Test Attendee',
      role: 'user',
      passwordHash: 'hash',
    });
    const booking = await cached.createBookingAtomic(attendee, evt.id, 4, 'silver');
    expect(booking.shortPassCode).toBe(booking.id.replace(/^bkg_/, '').slice(0, 8).toLowerCase());

    const postBookEvents = await cached.listEvents();
    expect(postBookEvents[0]?.seatsAvailable).toBe(56);
    expect(listEventsSpy).toHaveBeenCalledTimes(3);

    // Profile update invalidates user cache and refreshes it
    await cached.updateUserProfile(attendee.uid, { displayName: 'Updated Attendee' });
    const refreshedAttendee = await cached.getUserById(attendee.uid);
    expect(refreshedAttendee?.displayName).toBe('Updated Attendee');
  });

  it('eliminates duplicate users/{uid} reads in auth middleware, /me, admin routes, and booking routes', async () => {
    const getUserByIdSpy = vi.spyOn(baseStore, 'getUserById');
    const listUpcomingSpy = vi.spyOn(baseStore, 'listUpcomingEvents');

    const cachedStore = new CachedAppStore(baseStore);
    const app = createApiApp({
      store: cachedStore,
      sessionSecret: 'test-secret',
      storageBackendLabel: 'local-json',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@stagepass.local',
      password: 'Admin@123',
    });
    const adminToken = adminLogin.body.token as string;

    // Login warmed user:id cache -> 0 reads on /api/auth/me
    getUserByIdSpy.mockClear();
    const warmedMeRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(warmedMeRes.status).toBe(200);
    expect(getUserByIdSpy).toHaveBeenCalledTimes(0);

    // Even on a completely cold cache, GET /api/auth/me triggers at most 1 getUserById read (not 2!)
    cachedStore.clear();
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('admin@stagepass.local');
    expect(getUserByIdSpy).toHaveBeenCalledTimes(1);

    // Subsequent admin actions & overview reuse the cached user (0 extra getUserById reads)
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'NODUP-1',
        title: 'Zero Duplicate User Reads',
        venue: 'Delhi Auditorium',
        category: 'conference',
        description: 'Testing deduplicated middleware + admin checks.',
        dateTimeIso: futureIso(6),
        ticketPricePaise: 50000,
        totalSeats: 30,
      });
    expect(createRes.status).toBe(201);
    expect(getUserByIdSpy).toHaveBeenCalledTimes(1);

    // Repeated /api/events calls hit the server cache (only 1 underlying listUpcomingEvents read)
    await request(app).get('/api/events');
    await request(app).get('/api/events');
    await request(app).get('/api/events');
    expect(listUpcomingSpy).toHaveBeenCalledTimes(1);
  });

  it('verifies short PASS-codes via targeted findBookingByShortCode without calling listAllBookings', async () => {
    const admin = (await baseStore.getUserByEmail('admin@stagepass.local'))!;
    const bookingService = new BookingService(baseStore, baseStore, baseStore);

    const evt = await baseStore.createEvent(admin.uid, {
      eventCode: 'PASS-99',
      title: 'Pass Code Check',
      venue: 'Pune Hall',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'concert',
      description: 'Testing indexed short pass lookup.',
      imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
      dateTimeIso: futureIso(4),
      ticketPricePaise: 70000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 70000 }],
      totalSeats: 20,
    });

    const user = await baseStore.createUser({
      email: 'passuser@example.com',
      displayName: 'Pass Holder',
      role: 'user',
      passwordHash: 'hash',
    });

    const booking = await baseStore.createBookingAtomic(user, evt.id, 2, 'silver');
    const shortCode = `PASS-${booking.id.replace(/^bkg_/, '').slice(0, 8).toUpperCase()}`;

    const listAllSpy = vi.spyOn(baseStore, 'listAllBookings');
    const findShortSpy = vi.spyOn(baseStore, 'findBookingByShortCode');

    const result = await bookingService.verifyAndCheckInQr(admin.uid, shortCode, false);
    expect(result.valid).toBe(true);
    expect(result.status).toBe('valid');
    expect(result.booking?.id).toBe(booking.id);
    expect(findShortSpy).toHaveBeenCalledTimes(1);
    expect(listAllSpy).not.toHaveBeenCalled();
  });

  it('provides O(1) hasAnyEvents check for startup seeding', async () => {
    expect(await baseStore.hasAnyEvents()).toBe(false);
    const admin = (await baseStore.getUserByEmail('admin@stagepass.local'))!;
    await baseStore.createEvent(admin.uid, {
      eventCode: 'HAS-1',
      title: 'First Event',
      venue: 'Venue 1',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'sports',
      description: 'Has event check.',
      imageUrl: '/src/assets/images/stadium_delhi_match_1797074065263.jpg',
      dateTimeIso: futureIso(3),
      ticketPricePaise: 40000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 40000 }],
      totalSeats: 15,
    });
    expect(await baseStore.hasAnyEvents()).toBe(true);
  });
});
