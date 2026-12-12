import { AppError } from '../../shared/errors.ts';
import {
  DEFAULT_CATEGORY_IMAGES,
  type AdminDashboardOverview,
  type BookingRecord,
  type CreateEventInput,
  type EventRecord,
  type EventSearchFilters,
  type PublicUser,
  type TicketTier,
  type UpdateEventInput,
} from '../../shared/types.ts';
import {
  buildEntryQrPayload,
  calculateTicketBill,
  validateDisplayName,
  validateEmail,
  validateEventInput,
  validateEventPatchInput,
  validateRegistrationPassword,
  validateTicketCount,
  validateTicketTier,
} from '../../shared/validators.ts';
import { ApiRequestError, type IApiClient } from './types.ts';

interface InMemoryUser extends PublicUser {
  password: string;
}

function daysAheadIso(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setHours(19, 0, 0, 0);
  return date.toISOString();
}

function toClientError(err: unknown): never {
  if (err instanceof AppError) {
    throw new ApiRequestError(err.statusCode, err.code, err.message);
  }
  throw err;
}

export function createInMemoryApiClient(): IApiClient {
  let idSeq = 1;
  const nextId = (prefix: string) => `${prefix}_${idSeq++}`;

  const users = new Map<string, InMemoryUser>();
  const events = new Map<string, EventRecord>();
  const bookings = new Map<string, BookingRecord>();
  let currentUserId: string | null = null;

  const now = new Date().toISOString();
  const admin: InMemoryUser = {
    uid: 'seed-admin',
    email: 'admin@stagepass.local',
    displayName: 'Stagepass Admin',
    role: 'admin',
    password: 'Admin@123',
    createdAtIso: now,
    updatedAtIso: now,
  };
  const attendee: InMemoryUser = {
    uid: 'seed-user',
    email: 'user@stagepass.local',
    displayName: 'Ananya Verma',
    role: 'user',
    password: 'User@123',
    createdAtIso: now,
    updatedAtIso: now,
  };
  users.set(admin.uid, admin);
  users.set(attendee.uid, attendee);

  const seedEvents: Required<CreateEventInput>[] = [
    {
      eventCode: 'MUM-CON-101',
      title: 'Monsoon Strings & Acoustic Evening',
      venue: 'Jio World Garden, Mumbai',
      category: 'concert',
      description: 'Two-hour open-air acoustic set featuring Hindustani folk fusion and strings.',
      imageUrl: DEFAULT_CATEGORY_IMAGES.concert,
      dateTimeIso: daysAheadIso(6),
      ticketPricePaise: 249900,
      totalSeats: 180,
    },
    {
      eventCode: 'DEL-SPT-303',
      title: 'North Zone Night Football Cup',
      venue: 'Jawaharlal Nehru Stadium, New Delhi',
      category: 'sports',
      description: 'Ninety-minute knockout football fixture under floodlights.',
      imageUrl: DEFAULT_CATEGORY_IMAGES.sports,
      dateTimeIso: daysAheadIso(15),
      ticketPricePaise: 99900,
      totalSeats: 320,
    },
  ];

  for (const evt of seedEvents) {
    const id = nextId('evt');
    events.set(id, {
      ...evt,
      id,
      seatsAvailable: evt.totalSeats,
      createdBy: admin.uid,
      createdAtIso: now,
      updatedAtIso: now,
    });
  }

  const stripPassword = (user: InMemoryUser): PublicUser => {
    const { password: _omit, ...pub } = user;
    return pub;
  };

  const requireCurrentUser = (): InMemoryUser => {
    if (!currentUserId || !users.has(currentUserId)) {
      throw new ApiRequestError(401, 'UNAUTHORIZED', 'Authentication required.');
    }
    return users.get(currentUserId)!;
  };

  const requireAdminUser = (): InMemoryUser => {
    const user = requireCurrentUser();
    if (user.role !== 'admin') {
      throw new ApiRequestError(403, 'FORBIDDEN', 'Administrator access is required.');
    }
    return user;
  };

  return {
    async getSessionUser() {
      if (!currentUserId || !users.has(currentUserId)) return null;
      return stripPassword(users.get(currentUserId)!);
    },

    async register(input) {
      try {
        const displayName = validateDisplayName(input.displayName);
        const email = validateEmail(input.email);
        const password = validateRegistrationPassword(input.password);
        for (const existing of users.values()) {
          if (existing.email === email) {
            throw new ApiRequestError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
          }
        }
        const stamp = new Date().toISOString();
        const user: InMemoryUser = {
          uid: nextId('usr'),
          email,
          displayName,
          role: 'user',
          password,
          createdAtIso: stamp,
          updatedAtIso: stamp,
        };
        users.set(user.uid, user);
        currentUserId = user.uid;
        return stripPassword(user);
      } catch (err) {
        toClientError(err);
      }
    },

    async login(emailRaw, password) {
      try {
        const email = validateEmail(emailRaw);
        for (const candidate of users.values()) {
          if (candidate.email === email && candidate.password === password) {
            currentUserId = candidate.uid;
            return stripPassword(candidate);
          }
        }
        throw new ApiRequestError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
      } catch (err) {
        toClientError(err);
      }
    },

    async logout() {
      currentUserId = null;
    },

    async updateProfile(input) {
      try {
        const current = requireCurrentUser();
        const displayName = validateDisplayName(input.displayName);
        const updated: InMemoryUser = {
          ...current,
          displayName,
          updatedAtIso: new Date().toISOString(),
        };
        users.set(updated.uid, updated);
        return stripPassword(updated);
      } catch (err) {
        toClientError(err);
      }
    },

    async listEvents(filters?: EventSearchFilters) {
      const nowMs = Date.now();
      const q = (filters?.query ?? '').trim().toLowerCase();
      return Array.from(events.values())
        .filter((evt) => {
          const evtMs = new Date(evt.dateTimeIso).getTime();
          if (evtMs <= nowMs) return false;
          if (filters?.category && filters.category !== 'all' && evt.category !== filters.category) {
            return false;
          }
          if (q && !`${evt.title} ${evt.venue} ${evt.eventCode}`.toLowerCase().includes(q)) {
            return false;
          }
          if (typeof filters?.minPricePaise === 'number' && evt.ticketPricePaise < filters.minPricePaise) {
            return false;
          }
          if (typeof filters?.maxPricePaise === 'number' && evt.ticketPricePaise > filters.maxPricePaise) {
            return false;
          }
          return true;
        })
        .sort((a, b) => new Date(a.dateTimeIso).getTime() - new Date(b.dateTimeIso).getTime());
    },

    async getEvent(eventId) {
      const evt = events.get(eventId);
      if (!evt) {
        throw new ApiRequestError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      return evt;
    },

    async createEvent(input) {
      try {
        const actor = requireAdminUser();
        const valid = validateEventInput(input);
        for (const existing of events.values()) {
          if (existing.eventCode === valid.eventCode) {
            throw new ApiRequestError(409, 'EVENT_CODE_EXISTS', 'An event with this code already exists.');
          }
        }
        const stamp = new Date().toISOString();
        const created: EventRecord = {
          ...valid,
          id: nextId('evt'),
          seatsAvailable: valid.totalSeats,
          createdBy: actor.uid,
          createdAtIso: stamp,
          updatedAtIso: stamp,
        };
        events.set(created.id, created);
        return created;
      } catch (err) {
        toClientError(err);
      }
    },

    async updateEvent(eventId, patch: UpdateEventInput) {
      try {
        requireAdminUser();
        const existing = events.get(eventId);
        if (!existing) {
          throw new ApiRequestError(404, 'EVENT_NOT_FOUND', 'Event not found.');
        }
        const cleanPatch = validateEventPatchInput(patch, existing.category);
        const updated: EventRecord = {
          ...existing,
          ...cleanPatch,
          updatedAtIso: new Date().toISOString(),
        };
        events.set(eventId, updated);
        return updated;
      } catch (err) {
        toClientError(err);
      }
    },

    async adjustSeats(eventId, delta) {
      requireAdminUser();
      const existing = events.get(eventId);
      if (!existing) {
        throw new ApiRequestError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (!Number.isInteger(delta) || delta === 0) {
        throw new ApiRequestError(400, 'SEAT_DELTA_INVALID', 'Invalid seat change.');
      }
      const nextAvailable = existing.seatsAvailable + delta;
      const nextTotal = existing.totalSeats + delta;
      if (nextAvailable < 0 || nextTotal < 1) {
        throw new ApiRequestError(
          400,
          'INSUFFICIENT_SEATS_TO_REDUCE',
          'Cannot decrease seats below already booked tickets.',
        );
      }
      const updated: EventRecord = {
        ...existing,
        totalSeats: nextTotal,
        seatsAvailable: nextAvailable,
        updatedAtIso: new Date().toISOString(),
      };
      events.set(eventId, updated);
      return updated;
    },

    async deleteEvent(eventId) {
      requireAdminUser();
      if (!events.has(eventId)) {
        throw new ApiRequestError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      for (const b of bookings.values()) {
        if (b.eventId === eventId && b.status === 'confirmed') {
          throw new ApiRequestError(409, 'HAS_CONFIRMED_BOOKINGS', 'Cannot delete event with confirmed bookings.');
        }
      }
      events.delete(eventId);
    },

    async bookTickets(eventId, tickets, tierRaw: TicketTier = 'silver') {
      try {
        const user = requireCurrentUser();
        const evt = events.get(eventId);
        if (!evt) {
          throw new ApiRequestError(404, 'EVENT_NOT_FOUND', 'Event not found.');
        }
        if (new Date(evt.dateTimeIso).getTime() <= Date.now()) {
          throw new ApiRequestError(400, 'PAST_EVENT', 'Past event.');
        }
        validateTicketCount(tickets, evt.seatsAvailable);
        const tier = validateTicketTier(tierRaw);
        const bill = calculateTicketBill(evt.ticketPricePaise, tier, tickets);
        const stamp = new Date().toISOString();
        events.set(evt.id, { ...evt, seatsAvailable: evt.seatsAvailable - tickets, updatedAtIso: stamp });
        const bookingId = nextId('bkg');
        const booking: BookingRecord = {
          id: bookingId,
          userId: user.uid,
          userEmail: user.email,
          userName: user.displayName,
          eventId: evt.id,
          eventCode: evt.eventCode,
          eventTitle: evt.title,
          eventVenue: evt.venue,
          eventCategory: evt.category,
          eventDateTimeIso: evt.dateTimeIso,
          tickets,
          tier: bill.tier,
          unitPricePaise: bill.unitPricePaise,
          subtotalPaise: bill.subtotalPaise,
          convenienceFeePaise: bill.convenienceFeePaise,
          totalPricePaise: bill.totalPricePaise,
          entryQrPayload: buildEntryQrPayload({
            id: bookingId,
            eventCode: evt.eventCode,
            tickets,
            userEmail: user.email,
            tier: bill.tier,
          }),
          status: 'confirmed',
          createdAtIso: stamp,
          cancelledAtIso: null,
        };
        bookings.set(booking.id, booking);
        return booking;
      } catch (err) {
        toClientError(err);
      }
    },

    async listMyBookings() {
      const user = requireCurrentUser();
      return Array.from(bookings.values()).filter((b) => b.userId === user.uid);
    },

    async cancelBooking(bookingId) {
      const user = requireCurrentUser();
      const booking = bookings.get(bookingId);
      if (!booking) {
        throw new ApiRequestError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
      }
      if (booking.userId !== user.uid) {
        throw new ApiRequestError(403, 'FORBIDDEN', 'Forbidden.');
      }
      if (booking.status === 'cancelled') {
        throw new ApiRequestError(409, 'ALREADY_CANCELLED', 'Already cancelled.');
      }
      const evt = events.get(booking.eventId);
      if (evt) {
        events.set(evt.id, {
          ...evt,
          seatsAvailable: evt.seatsAvailable + booking.tickets,
          updatedAtIso: new Date().toISOString(),
        });
      }
      const updated: BookingRecord = {
        ...booking,
        status: 'cancelled',
        cancelledAtIso: new Date().toISOString(),
      };
      bookings.set(bookingId, updated);
      return updated;
    },

    async getAdminOverview(): Promise<AdminDashboardOverview> {
      requireAdminUser();
      const allEvents = Array.from(events.values());
      const allBookings = Array.from(bookings.values());
      const nowMs = Date.now();
      const confirmed = allBookings.filter((b) => b.status === 'confirmed');
      return {
        stats: {
          totalEvents: allEvents.length,
          upcomingEvents: allEvents.filter((e) => new Date(e.dateTimeIso).getTime() > nowMs).length,
          totalBookings: allBookings.length,
          confirmedBookings: confirmed.length,
          ticketsSold: confirmed.reduce((sum, b) => sum + b.tickets, 0),
          confirmedRevenuePaise: confirmed.reduce((sum, b) => sum + b.totalPricePaise, 0),
        },
        events: allEvents,
        bookings: allBookings,
      };
    },
  };
}
