// @vitest-environment node
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, UnauthorizedError } from '../../shared/errors.ts';
import { createApiApp } from '../../server/app.ts';
import { CachedAppStore } from '../../server/repositories/CachedAppStore.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';
import { AuthService } from '../../server/services/AuthService.ts';
import { BookingService } from '../../server/services/BookingService.ts';
import { EventService } from '../../server/services/EventService.ts';
import type { IFirebaseAuthProvider } from '../../server/services/firebaseAuthProvider.ts';

describe('Admin Overview Aggregates/Pagination, Upcoming Split & Minor Cleanups (TDD)', () => {
  let baseStore: LocalJsonStore;
  let adminUid: string;

  const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  const pastIso = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

  beforeEach(async () => {
    baseStore = new LocalJsonStore({ filePath: null });
    const admin = await baseStore.seedAdmin({
      email: 'admin@stagepass.local',
      displayName: 'Stagepass Admin',
      passwordPlain: 'Admin@123',
    });
    adminUid = admin.uid;
  });

  it('uses getOverviewStats and cursor pagination in getAdminOverview instead of full 200-doc scans', async () => {
    const evt1 = await baseStore.createEvent(adminUid, {
      eventCode: 'PG-1',
      title: 'Event One',
      venue: 'Venue 1',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'concert',
      description: 'First event.',
      imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
      dateTimeIso: futureIso(2),
      ticketPricePaise: 50000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 50000 }],
      totalSeats: 40,
    });
    const evt2 = await baseStore.createEvent(adminUid, {
      eventCode: 'PG-2',
      title: 'Event Two',
      venue: 'Venue 2',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'conference',
      description: 'Second event.',
      imageUrl: '/src/assets/images/conference_bengaluru_hall_1797074064900.jpg',
      dateTimeIso: futureIso(4),
      ticketPricePaise: 70000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 70000 }],
      totalSeats: 50,
    });
    await baseStore.createEvent(adminUid, {
      eventCode: 'PG-3',
      title: 'Event Three',
      venue: 'Venue 3',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'sports',
      description: 'Third event.',
      imageUrl: '/src/assets/images/stadium_delhi_match_1797074065263.jpg',
      dateTimeIso: futureIso(6),
      ticketPricePaise: 90000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 90000 }],
      totalSeats: 60,
    });

    const user = await baseStore.createUser({
      email: 'buyer@example.com',
      displayName: 'Buyer',
      role: 'user',
      passwordHash: 'hash',
    });
    await baseStore.createBookingAtomic(user, evt1.id, 2, 'silver');
    await baseStore.createBookingAtomic(user, evt2.id, 1, 'silver');
    await baseStore.createBookingAtomic(user, evt2.id, 3, 'silver');

    const listEventsSpy = vi.spyOn(baseStore, 'listEvents');
    const listAllBookingsSpy = vi.spyOn(baseStore, 'listAllBookings');
    const getStatsSpy = vi.spyOn(baseStore, 'getOverviewStats');

    const app = createApiApp({
      store: baseStore,
      sessionSecret: 'test-secret',
      storageBackendLabel: 'local-json',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@stagepass.local',
      password: 'Admin@123',
    });
    const token = loginRes.body.token as string;

    const page1 = await request(app)
      .get('/api/admin/overview?eventsLimit=2&bookingsLimit=2')
      .set('Authorization', `Bearer ${token}`);
    expect(page1.status).toBe(200);
    expect(page1.body.stats).toEqual({
      totalEvents: 3,
      upcomingEvents: 3,
      totalBookings: 3,
      confirmedBookings: 3,
      ticketsSold: 6,
      confirmedRevenuePaise: 380000,
    });
    expect(page1.body.events).toHaveLength(2);
    expect(page1.body.eventsPagination).toMatchObject({
      pageSize: 2,
      hasMore: true,
    });
    expect(page1.body.bookings).toHaveLength(2);
    expect(page1.body.bookingsPagination).toMatchObject({
      pageSize: 2,
      hasMore: true,
    });
    expect(getStatsSpy).toHaveBeenCalledTimes(1);
    expect(listEventsSpy).not.toHaveBeenCalled();
    expect(listAllBookingsSpy).not.toHaveBeenCalled();

    const page2 = await request(app)
      .get(
        `/api/admin/overview?eventsLimit=2&eventsCursor=${encodeURIComponent(page1.body.eventsPagination.nextCursor)}&bookingsLimit=2&bookingsCursor=${encodeURIComponent(page1.body.bookingsPagination.nextCursor)}`,
      )
      .set('Authorization', `Bearer ${token}`);
    expect(page2.status).toBe(200);
    expect(page2.body.events).toHaveLength(1);
    expect(page2.body.events[0].eventCode).toBe('PG-3');
    expect(page2.body.eventsPagination.hasMore).toBe(false);
    expect(page2.body.bookings).toHaveLength(1);
    expect(page2.body.bookingsPagination.hasMore).toBe(false);
  });

  it('splits past events out of public listUpcomingEvents reads and caches them separately', async () => {
    await baseStore.createEvent(adminUid, {
      eventCode: 'UP-1',
      title: 'Upcoming Concert',
      venue: 'Mumbai Hall',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'concert',
      description: 'Future concert.',
      imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
      dateTimeIso: futureIso(5),
      ticketPricePaise: 80000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 80000 }],
      totalSeats: 100,
    });
    await baseStore.seedRawEvent({
      eventCode: 'PAST-1',
      title: 'Finished Match',
      venue: 'Old Stadium',
      category: 'sports',
      description: 'Past event.',
      dateTimeIso: pastIso(3),
      ticketPricePaise: 40000,
      totalSeats: 50,
      seatsAvailable: 10,
      createdBy: adminUid,
    });

    const cached = new CachedAppStore(baseStore);
    const eventService = new EventService(cached, cached);

    const listEventsSpy = vi.spyOn(baseStore, 'listEvents');
    const listUpcomingSpy = vi.spyOn(baseStore, 'listUpcomingEvents');

    const upcoming1 = await eventService.listUpcomingEvents({});
    const upcoming2 = await eventService.listUpcomingEvents({ category: 'concert' });
    expect(upcoming1.map((e) => e.eventCode)).toEqual(['UP-1']);
    expect(upcoming2.map((e) => e.eventCode)).toEqual(['UP-1']);
    expect(listUpcomingSpy).toHaveBeenCalledTimes(1);
    expect(listEventsSpy).not.toHaveBeenCalled();

    // Admin view still sees both past & upcoming events via listEvents
    const allAdmin = await eventService.listAllEventsForAdmin(adminUid);
    expect(allAdmin).toHaveLength(2);
    expect(listEventsSpy).toHaveBeenCalledTimes(1);
  });

  it('performs single-read atomic QR check-in without separate pre-read and skips redundant duplicate checks on Firebase registration', async () => {
    const evt = await baseStore.createEvent(adminUid, {
      eventCode: 'QR-1',
      title: 'Single Read Check-In',
      venue: 'Theatre Hall',
      googleMapsUrl: '',
      stageLineup: '',
      venueAbout: '',
      category: 'theatre',
      description: 'Testing single-read check-in.',
      imageUrl: '/src/assets/images/theatre_prithvi_stage_1797074064723.jpg',
      dateTimeIso: futureIso(4),
      ticketPricePaise: 60000,
      ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 60000 }],
      totalSeats: 30,
    });

    const user = await baseStore.createUser({
      email: 'qrguest@example.com',
      displayName: 'QR Guest',
      role: 'user',
      passwordHash: 'hash',
    });
    const booking = await baseStore.createBookingAtomic(user, evt.id, 1, 'silver');

    const bookingService = new BookingService(baseStore, baseStore, baseStore);
    const getByIdSpy = vi.spyOn(baseStore, 'getBookingById');
    const atomicCheckInSpy = vi.spyOn(baseStore, 'checkInBookingAtomic');

    const res = await bookingService.verifyAndCheckInQr(
      adminUid,
      booking.entryQrPayload ?? '',
      true,
    );
    expect(res.valid).toBe(true);
    expect(res.status).toBe('checked_in');
    expect(atomicCheckInSpy).toHaveBeenCalledTimes(1);
    expect(getByIdSpy).not.toHaveBeenCalled();

    // Duplicate check-in also handled atomically in 1 read
    const dupRes = await bookingService.verifyAndCheckInQr(
      adminUid,
      booking.entryQrPayload ?? '',
      true,
    );
    expect(dupRes.valid).toBe(false);
    expect(dupRes.status).toBe('already_checked_in');
    expect(getByIdSpy).not.toHaveBeenCalled();

    // AuthService.register with Firebase Auth skips duplicate lookup inside createUser
    const createUserSpy = vi.spyOn(baseStore, 'createUser');
    const mockProvider: IFirebaseAuthProvider = {
      async signUp({ email, displayName }) {
        return { uid: `fb_${email}`, email, displayName, idToken: 'tok' };
      },
      async signInWithPassword() {
        throw new UnauthorizedError('Invalid', 'INVALID_CREDENTIALS');
      },
      async updateProfile() {
        // no-op
      },
    };
    const authService = new AuthService(baseStore, 'secret', { firebaseAuth: mockProvider });
    await authService.register({
      displayName: 'New Guest',
      email: 'newguest@example.com',
      password: 'Password123',
    });
    expect(createUserSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'newguest@example.com',
        skipDuplicateCheck: true,
      }),
    );

    // Non-Firebase duplicate email still rejected cleanly
    const plainAuth = new AuthService(baseStore, 'secret');
    await expect(
      plainAuth.register({
        displayName: 'Dup Guest',
        email: 'newguest@example.com',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictError);
  });
});
