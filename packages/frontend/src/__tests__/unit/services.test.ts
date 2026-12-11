import { describe, expect, it, beforeEach } from 'vitest';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@stagepass/shared';
import { MockAuthGateway } from '../../repositories/mock/MockAuthGateway.ts';
import { MockUserRepository } from '../../repositories/mock/MockUserRepository.ts';
import { MockEventRepository } from '../../repositories/mock/MockEventRepository.ts';
import { MockBookingRepository } from '../../repositories/mock/MockBookingRepository.ts';
import { AuthService } from '../../services/AuthService.ts';
import { EventService } from '../../services/EventService.ts';
import { BookingService } from '../../services/BookingService.ts';
import { AdminService } from '../../services/AdminService.ts';

describe('Stagepass Domain Services (Red-Green-Refactor TDD)', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;

  let authService: AuthService;
  let eventService: EventService;
  let bookingService: BookingService;
  let adminService: AdminService;

  const futureDate = (daysAhead: number) => new Date(Date.now() + daysAhead * 86_400_000);
  const pastDate = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000);

  beforeEach(() => {
    authGateway = new MockAuthGateway();
    userRepo = new MockUserRepository();
    eventRepo = new MockEventRepository();
    bookingRepo = new MockBookingRepository(eventRepo);

    authService = new AuthService(authGateway, userRepo);
    eventService = new EventService(eventRepo, eventRepo, userRepo, bookingRepo);
    bookingService = new BookingService(bookingRepo, eventRepo);
    adminService = new AdminService(userRepo, eventRepo, bookingRepo);

    userRepo.seedAdmin('admin-1', 'admin@stagepass.in', 'Ops Admin');
  });

  describe('AuthService & Admin Privilege Boundaries', () => {
    it('always provisions newly registered users with role: user (never admin)', async () => {
      const session = await authService.registerWithEmail(
        'Riya Sharma',
        'riya@stagepass.in',
        'StrongPass123!',
      );
      expect(session.profile.role).toBe('user');
      expect(session.isAdmin).toBe(false);
    });

    it('recognizes out-of-band seeded admin users and prevents non-admins from granting admin access', async () => {
      const regular = await authService.registerWithEmail(
        'Karan Verma',
        'karan@stagepass.in',
        'StrongPass123!',
      );

      await expect(
        adminService.grantAdminAccess(regular.profile.uid, regular.profile.uid),
      ).rejects.toThrow(ForbiddenError);

      await adminService.grantAdminAccess('admin-1', regular.profile.uid);
      expect(await userRepo.isAdmin(regular.profile.uid)).toBe(true);
    });
  });

  describe('EventService (Unique Event Code, Admin Guards, Pagination & Search)', () => {
    it('rejects event mutations from non-admin users', async () => {
      const regular = await authService.registerWithEmail(
        'Regular User',
        'user@stagepass.in',
        'StrongPass123!',
      );

      await expect(
        eventService.createEvent(regular.profile.uid, {
          eventCode: 'CON-01',
          name: 'Acoustic Night',
          venue: 'Blue Frog, Mumbai',
          category: 'concert',
          description: 'Acoustic live set.',
          dateTime: futureDate(5),
          ticketPricePaise: 99900,
          totalSeats: 100,
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('enforces unique event codes across create and update', async () => {
      await eventService.createEvent('admin-1', {
        eventCode: 'MUM-001',
        name: 'Jazz Evening',
        venue: 'NCPA Mumbai',
        category: 'concert',
        description: 'Live jazz quartet.',
        dateTime: futureDate(4),
        ticketPricePaise: 149900,
        totalSeats: 80,
      });

      await expect(
        eventService.createEvent('admin-1', {
          eventCode: 'mum-001',
          name: 'Duplicate Code Show',
          venue: 'Other Venue',
          category: 'theatre',
          description: 'Should fail.',
          dateTime: futureDate(6),
          ticketPricePaise: 50000,
          totalSeats: 40,
        }),
      ).rejects.toThrow(ConflictError);

      const second = await eventService.createEvent('admin-1', {
        eventCode: 'MUM-002',
        name: 'Stage Drama',
        venue: 'Prithvi Theatre',
        category: 'theatre',
        description: 'Classic play.',
        dateTime: futureDate(7),
        ticketPricePaise: 75000,
        totalSeats: 60,
      });

      await expect(
        eventService.updateEvent('admin-1', second.id, { eventCode: 'MUM-001' }),
      ).rejects.toThrow(ConflictError);
    });

    it('adds seats atomically and rejects invalid seat counts', async () => {
      const evt = await eventService.createEvent('admin-1', {
        eventCode: 'SPORT-01',
        name: 'Derby Qualifier',
        venue: 'Kanteerava Stadium',
        category: 'sports',
        description: 'Evening football fixture.',
        dateTime: futureDate(3),
        ticketPricePaise: 49900,
        totalSeats: 20,
      });

      const updated = await eventService.addSeats('admin-1', evt.id, 30);
      expect(updated.seatsAvailable).toBe(50);
      expect(updated.totalSeats).toBe(50);

      await expect(eventService.addSeats('admin-1', evt.id, 0)).rejects.toThrow(ValidationError);
      await expect(eventService.addSeats('admin-1', evt.id, -5)).rejects.toThrow(ValidationError);
    });

    it('supports cursor-based pagination and multi-criteria search filters', async () => {
      for (let i = 1; i <= 5; i += 1) {
        await eventService.createEvent('admin-1', {
          eventCode: `EVT-00${i}`,
          name: i % 2 === 0 ? `Tech Summit ${i}` : `Indie Night ${i}`,
          venue: i <= 3 ? 'Mumbai Arena' : 'Bengaluru Hall',
          category: i % 2 === 0 ? 'conference' : 'concert',
          description: 'Upcoming event.',
          dateTime: futureDate(i),
          ticketPricePaise: i * 50000,
          totalSeats: 100,
        });
      }

      const page1 = await eventService.listUpcomingEvents({ pageSize: 2 });
      expect(page1.items).toHaveLength(2);
      expect(page1.hasMore).toBe(true);
      expect(page1.nextCursor).not.toBeNull();

      const page2 = await eventService.listUpcomingEvents({
        pageSize: 2,
        cursor: page1.nextCursor,
      });
      expect(page2.items).toHaveLength(2);
      expect(page2.items[0]?.id).not.toBe(page1.items[0]?.id);

      const filtered = await eventService.searchEvents(
        {
          query: 'mumbai',
          category: 'concert',
          minPricePaise: 40000,
          maxPricePaise: 160000,
        },
        { pageSize: 10 },
      );
      expect(filtered.items.map((e) => e.eventCode)).toEqual(['EVT-001', 'EVT-003']);
    });
  });

  describe('BookingService (Integer Paise, Ticket Bounds, Past Event & Single Cancellation)', () => {
    it('books multiple tickets atomically, computes exact paise total, and decrements seats', async () => {
      const evt = await eventService.createEvent('admin-1', {
        eventCode: 'LIVE-99',
        name: 'Symphony Under Stars',
        venue: 'Jio Garden',
        category: 'concert',
        description: 'Orchestra performance.',
        dateTime: futureDate(10),
        ticketPricePaise: 129950, // ₹1,299.50
        totalSeats: 10,
      });

      const booking = await bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 3);
      expect(booking.tickets).toBe(3);
      expect(booking.unitPricePaise).toBe(129950);
      expect(booking.totalPricePaise).toBe(389850); // 129950 * 3
      expect(booking.status).toBe('confirmed');

      const refreshed = await eventService.getEventById(evt.id);
      expect(refreshed?.seatsAvailable).toBe(7);
    });

    it('rejects invalid ticket counts without mutating seatsAvailable', async () => {
      const evt = await eventService.createEvent('admin-1', {
        eventCode: 'CAP-05',
        name: 'Intimate Recital',
        venue: 'Experimental Theatre',
        category: 'theatre',
        description: 'Limited capacity.',
        dateTime: futureDate(5),
        ticketPricePaise: 50000,
        totalSeats: 4,
      });

      await expect(
        bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 0),
      ).rejects.toThrow(ValidationError);
      await expect(
        bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 1.5),
      ).rejects.toThrow(ValidationError);
      await expect(
        bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 5),
      ).rejects.toThrow(ValidationError);

      const unchanged = await eventService.getEventById(evt.id);
      expect(unchanged?.seatsAvailable).toBe(4);
    });

    it('rejects booking an event whose dateTime has already passed', async () => {
      const pastEvt = await eventRepo.seedDirectEvent({
        eventCode: 'PAST-01',
        name: 'Yesterday Show',
        venue: 'Old Hall',
        category: 'theatre',
        description: 'Already happened.',
        dateTime: pastDate(1),
        ticketPricePaise: 50000,
        totalSeats: 20,
      });

      await expect(
        bookingService.bookTickets('user-1', 'user1@stagepass.in', pastEvt.id, 1),
      ).rejects.toThrow(ValidationError);
    });

    it('allows owner-only cancellation before event start, returns seats, and rejects double cancel', async () => {
      const evt = await eventService.createEvent('admin-1', {
        eventCode: 'CAN-01',
        name: 'Future Gala',
        venue: 'BKC Pavilion',
        category: 'conference',
        description: 'Annual gala.',
        dateTime: futureDate(8),
        ticketPricePaise: 200000,
        totalSeats: 15,
      });

      const booking = await bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 4);
      expect((await eventService.getEventById(evt.id))?.seatsAvailable).toBe(11);

      // Different user cannot cancel
      await expect(bookingService.cancelBooking('user-2', booking.id)).rejects.toThrow(
        ForbiddenError,
      );

      // Owner cancels once
      const cancelled = await bookingService.cancelBooking('user-1', booking.id);
      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledAt).not.toBeNull();
      expect((await eventService.getEventById(evt.id))?.seatsAvailable).toBe(15);

      // Cannot cancel twice
      await expect(bookingService.cancelBooking('user-1', booking.id)).rejects.toThrow(
        ConflictError,
      );

      // Non-existent booking
      await expect(bookingService.cancelBooking('user-1', 'missing-id')).rejects.toThrow(
        NotFoundError,
      );
    });

    it('rejects cancellation once the event has already started', async () => {
      const evt = await eventService.createEvent('admin-1', {
        eventCode: 'START-01',
        name: 'Starting Soon',
        venue: 'Studio 9',
        category: 'concert',
        description: 'Starts soon.',
        dateTime: futureDate(1),
        ticketPricePaise: 100000,
        totalSeats: 10,
      });

      const booking = await bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 2);
      // Simulate time advancing past event start
      await eventRepo.setEventDateForTest(evt.id, pastDate(1));

      await expect(bookingService.cancelBooking('user-1', booking.id)).rejects.toThrow(
        ValidationError,
      );
    });
  });

  describe('AdminService & Confirmed-Booking Deletion Guard', () => {
    it('prevents deleting events with confirmed bookings and allows deleting once cancelled', async () => {
      const evt = await eventService.createEvent('admin-1', {
        eventCode: 'DEL-GUARD-01',
        name: 'Protected Concert',
        venue: 'Mumbai Dome',
        category: 'concert',
        description: 'Cannot delete while booked.',
        dateTime: futureDate(6),
        ticketPricePaise: 100000,
        totalSeats: 20,
      });

      const booking = await bookingService.bookTickets('user-1', 'user1@stagepass.in', evt.id, 2);

      await expect(eventService.deleteEvent('admin-1', evt.id)).rejects.toThrow(ConflictError);

      await bookingService.cancelBooking('user-1', booking.id);
      await expect(eventService.deleteEvent('admin-1', evt.id)).resolves.toBeUndefined();
      expect(await eventService.getEventById(evt.id)).toBeNull();
    });

    it('restricts dashboard snapshots to admins and computes overview stats accurately', async () => {
      const regular = await authService.registerWithEmail(
        'Normal Attendee',
        'normal@stagepass.in',
        'StrongPass123!',
      );

      await expect(adminService.getDashboardSnapshot(regular.profile.uid)).rejects.toThrow(
        ForbiddenError,
      );

      const e1 = await eventService.createEvent('admin-1', {
        eventCode: 'STAT-01',
        name: 'Upcoming Live',
        venue: 'Arena 1',
        category: 'concert',
        description: 'Live concert',
        dateTime: futureDate(4),
        ticketPricePaise: 150000,
        totalSeats: 10,
      });
      await eventRepo.seedDirectEvent({
        eventCode: 'STAT-PAST',
        name: 'Past Show',
        venue: 'Arena 2',
        category: 'theatre',
        description: 'Past event',
        dateTime: pastDate(2),
        ticketPricePaise: 80000,
        totalSeats: 50,
      });

      const b1 = await bookingService.bookTickets('user-1', 'u1@stagepass.in', e1.id, 3);
      const b2 = await bookingService.bookTickets('user-2', 'u2@stagepass.in', e1.id, 2);
      await bookingService.cancelBooking('user-2', b2.id);

      const snapshot = await adminService.getDashboardSnapshot('admin-1');
      expect(snapshot.stats).toEqual({
        totalEvents: 2,
        upcomingEvents: 1,
        totalBookings: 2,
        confirmedBookings: 1,
        ticketsSold: b1.tickets,
      });
    });
  });
});
