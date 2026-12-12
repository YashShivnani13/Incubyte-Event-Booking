// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from '../../shared/errors.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';
import { AuthService } from '../../server/services/AuthService.ts';
import { EventService } from '../../server/services/EventService.ts';
import { BookingService } from '../../server/services/BookingService.ts';

describe('Backend Domain Services (TDD Red-Green-Refactor)', () => {
  let store: LocalJsonStore;
  let authService: AuthService;
  let eventService: EventService;
  let bookingService: BookingService;
  let adminId: string;

  const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  const pastIso = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

  beforeEach(async () => {
    store = new LocalJsonStore({ filePath: null });
    authService = new AuthService(store, 'test-session-secret');
    eventService = new EventService(store, store, store);
    bookingService = new BookingService(store, store, store);

    const admin = await store.seedAdmin({
      email: 'admin@stagepass.local',
      displayName: 'Stagepass Admin',
      passwordPlain: 'Admin@123',
    });
    adminId = admin.uid;
  });

  it('registers users strictly with role user, rejects duplicates, and authenticates credentials', async () => {
    const reg = await authService.register({
      displayName: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'UserPass123',
    });

    expect(reg.user.role).toBe('user');
    expect('passwordHash' in reg.user).toBe(false);

    await expect(
      authService.register({
        displayName: 'Duplicate',
        email: 'aarav@example.com',
        password: 'UserPass123',
      }),
    ).rejects.toThrow(ConflictError);

    await expect(authService.login('aarav@example.com', 'WrongPass')).rejects.toThrow(
      UnauthorizedError,
    );

    const loggedIn = await authService.login('aarav@example.com', 'UserPass123');
    expect(loggedIn.user.uid).toBe(reg.user.uid);
  });

  it('allows only admins to create, update, delete, and increase/decrease seats on events', async () => {
    const userSession = await authService.register({
      displayName: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'UserPass123',
    });

    await expect(
      eventService.createEvent(userSession.user.uid, {
        eventCode: 'USER-01',
        title: 'Unauthorized Event',
        venue: 'Hall A',
        category: 'concert',
        description: 'Should be blocked.',
        dateTimeIso: futureIso(5),
        ticketPricePaise: 50000,
        totalSeats: 20,
      }),
    ).rejects.toThrow(ForbiddenError);

    const created = await eventService.createEvent(adminId, {
      eventCode: 'MUM-LIVE',
      title: 'Indie Monsoon Concert',
      venue: 'NCPA Mumbai',
      category: 'concert',
      description: 'Live acoustic evening by the sea.',
      dateTimeIso: futureIso(7),
      ticketPricePaise: 120000,
      totalSeats: 50,
    });

    expect(created.seatsAvailable).toBe(50);
    expect(created.totalSeats).toBe(50);

    // Increase seats by 30
    const increased = await eventService.adjustSeats(adminId, created.id, 30);
    expect(increased.seatsAvailable).toBe(80);
    expect(increased.totalSeats).toBe(80);

    // Decrease seats by 20
    const decreased = await eventService.adjustSeats(adminId, created.id, -20);
    expect(decreased.seatsAvailable).toBe(60);
    expect(decreased.totalSeats).toBe(60);

    // Reject zero delta or decreasing beyond seatsAvailable
    await expect(eventService.adjustSeats(adminId, created.id, 0)).rejects.toThrow(ValidationError);
    await expect(eventService.adjustSeats(adminId, created.id, -61)).rejects.toThrow(
      ValidationError,
    );

    // Update event details
    const updated = await eventService.updateEvent(adminId, created.id, {
      title: 'Indie Monsoon Concert Finale',
      ticketPricePaise: 149900,
    });
    expect(updated.title).toBe('Indie Monsoon Concert Finale');
    expect(updated.ticketPricePaise).toBe(149900);
  });

  it('filters upcoming events by keyword, category, date range, and price range', async () => {
    await eventService.createEvent(adminId, {
      eventCode: 'CON-1',
      title: 'Sitar & Synth Live',
      venue: 'Mumbai Arena',
      category: 'concert',
      description: 'Fusion concert.',
      dateTimeIso: futureIso(2),
      ticketPricePaise: 99900,
      totalSeats: 100,
    });
    await eventService.createEvent(adminId, {
      eventCode: 'TECH-2',
      title: 'Cloud Builders Day',
      venue: 'Bengaluru Hub',
      category: 'conference',
      description: 'Engineering talks.',
      dateTimeIso: futureIso(6),
      ticketPricePaise: 249900,
      totalSeats: 200,
    });
    await store.seedRawEvent({
      eventCode: 'OLD-1',
      title: 'Past Match',
      venue: 'Delhi Stadium',
      category: 'sports',
      description: 'Already finished.',
      dateTimeIso: pastIso(2),
      ticketPricePaise: 50000,
      totalSeats: 40,
      seatsAvailable: 10,
      createdBy: adminId,
    });

    const upcoming = await eventService.listUpcomingEvents({});
    expect(upcoming.map((e) => e.eventCode)).toEqual(['CON-1', 'TECH-2']);

    const filtered = await eventService.listUpcomingEvents({
      query: 'mumbai',
      category: 'concert',
      maxPricePaise: 150000,
    });
    expect(filtered.map((e) => e.eventCode)).toEqual(['CON-1']);
  });

  it('books multiple tickets atomically, prevents overbooking, and cancels before start', async () => {
    const userA = await authService.register({
      displayName: 'Kabir',
      email: 'kabir@example.com',
      password: 'UserPass123',
    });
    const userB = await authService.register({
      displayName: 'Meera',
      email: 'meera@example.com',
      password: 'UserPass123',
    });

    const evt = await eventService.createEvent(adminId, {
      eventCode: 'THEA-9',
      title: 'Classical Stage Play',
      venue: 'Prithvi Theatre',
      category: 'theatre',
      description: 'Two-act play.',
      dateTimeIso: futureIso(4),
      ticketPricePaise: 75000,
      totalSeats: 10,
    });

    const booking = await bookingService.bookTickets(userA.user.uid, evt.id, 4);
    expect(booking.tickets).toBe(4);
    expect(booking.totalPricePaise).toBe(300000);
    expect((await eventService.getEventById(evt.id))?.seatsAvailable).toBe(6);

    // Admin cannot delete an event with confirmed bookings
    await expect(eventService.deleteEvent(adminId, evt.id)).rejects.toThrow(ConflictError);

    // Another user cannot cancel someone else's booking
    await expect(bookingService.cancelBooking(userB.user.uid, booking.id)).rejects.toThrow(
      ForbiddenError,
    );

    // Owner cancels booking before event start -> seats restored
    const cancelled = await bookingService.cancelBooking(userA.user.uid, booking.id);
    expect(cancelled.status).toBe('cancelled');
    expect((await eventService.getEventById(evt.id))?.seatsAvailable).toBe(10);

    // Double cancellation rejected
    await expect(bookingService.cancelBooking(userA.user.uid, booking.id)).rejects.toThrow(
      ConflictError,
    );

    // Now event deletion succeeds
    await expect(eventService.deleteEvent(adminId, evt.id)).resolves.toBeUndefined();
  });

  it('updates user display name securely without changing email and computes tiered booking totals', async () => {
    const userA = await authService.register({
      displayName: 'Ananya',
      email: 'ananya@example.com',
      password: 'UserPass123',
    });

    const updatedUser = await authService.updateProfile(userA.user.uid, {
      displayName: 'Ananya Rao',
    });
    expect(updatedUser.displayName).toBe('Ananya Rao');
    expect(updatedUser.email).toBe('ananya@example.com');
    expect(updatedUser.role).toBe('user');

    const evt = await eventService.createEvent(adminId, {
      eventCode: 'GALA-1',
      title: 'Symphony Gala',
      venue: 'NCPA Mumbai',
      category: 'concert',
      description: 'Orchestral evening.',
      dateTimeIso: futureIso(5),
      ticketPricePaise: 100000,
      totalSeats: 20,
    });

    const vipBooking = await bookingService.bookTickets(userA.user.uid, evt.id, 2, 'vip');
    expect(vipBooking.tier).toBe('vip');
    expect(vipBooking.unitPricePaise).toBe(220000);
    expect(vipBooking.totalPricePaise).toBe(440000);
    expect(vipBooking.entryQrPayload).toContain('GALA-1');
    expect(vipBooking.entryQrPayload).toContain('VIP');
  });
});
