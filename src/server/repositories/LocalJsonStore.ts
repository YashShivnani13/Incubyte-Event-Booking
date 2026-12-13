import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors.ts';
import type {
  AdminOverviewStats,
  BookingRecord,
  CreateEventInput,
  EventRecord,
  PaginationPageInfo,
  PublicUser,
  StoredUserRecord,
  TicketTier,
  UpdateEventInput,
  UserRole,
} from '../../shared/types.ts';
import {
  buildEntryQrPayload,
  buildShortPassCode,
  calculateEventTierBill,
  validateTicketTier,
} from '../../shared/validators.ts';
import { hashPassword } from '../services/passwordHash.ts';
import type { IAppStore } from './interfaces.ts';

interface PersistedShape {
  users: StoredUserRecord[];
  events: EventRecord[];
  bookings: BookingRecord[];
}

export class LocalJsonStore implements IAppStore {
  private readonly users = new Map<string, StoredUserRecord>();
  private readonly events = new Map<string, EventRecord>();
  private readonly bookings = new Map<string, BookingRecord>();
  private readonly filePath: string | null;

  constructor(options?: { filePath?: string | null }) {
    this.filePath = options?.filePath === undefined ? null : options.filePath;
    this.hydrate();
  }

  async getUserById(uid: string): Promise<StoredUserRecord | null> {
    return this.users.get(uid) ?? null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const clean = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === clean) {
        return user;
      }
    }
    return null;
  }

  async createUser(params: {
    uid?: string;
    email: string;
    displayName: string;
    role: UserRole;
    passwordHash?: string;
    skipDuplicateCheck?: boolean;
  }): Promise<StoredUserRecord> {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!params.skipDuplicateCheck) {
      if (await this.getUserByEmail(cleanEmail)) {
        throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
      }
      const requestedUid = params.uid?.trim();
      if (requestedUid && this.users.has(requestedUid)) {
        throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
      }
    }
    const requestedUid = params.uid?.trim();
    const now = new Date().toISOString();
    const record: StoredUserRecord = {
      uid: requestedUid || `usr_${crypto.randomUUID()}`,
      email: cleanEmail,
      displayName: params.displayName.trim(),
      role: params.role,
      passwordHash: params.passwordHash ?? '',
      createdAtIso: now,
      updatedAtIso: now,
    };
    this.users.set(record.uid, record);
    this.persist();
    return record;
  }

  async updateUserProfile(
    uid: string,
    params: { displayName: string },
    knownRecord?: StoredUserRecord,
  ): Promise<StoredUserRecord> {
    const existing = knownRecord ?? this.users.get(uid);
    if (!existing) {
      throw new NotFoundError('User account not found.', 'UNAUTHORIZED');
    }
    const updated: StoredUserRecord = {
      ...existing,
      displayName: params.displayName.trim(),
      updatedAtIso: new Date().toISOString(),
    };
    this.users.set(uid, updated);
    this.persist();
    return updated;
  }

  async promoteUserToAdmin(uid: string, knownRecord?: StoredUserRecord): Promise<StoredUserRecord> {
    const existing = knownRecord ?? this.users.get(uid);
    if (!existing) {
      throw new NotFoundError('User account not found.', 'UNAUTHORIZED');
    }
    if (existing.role === 'admin') {
      return existing;
    }
    const updated: StoredUserRecord = {
      ...existing,
      role: 'admin',
      updatedAtIso: new Date().toISOString(),
    };
    this.users.set(uid, updated);
    this.persist();
    return updated;
  }

  async countUsers(): Promise<number> {
    return this.users.size;
  }

  async seedAdmin(params: {
    email: string;
    displayName: string;
    passwordPlain: string;
  }): Promise<StoredUserRecord> {
    const existing = await this.getUserByEmail(params.email);
    if (existing) {
      return existing;
    }
    return this.createUser({
      email: params.email,
      displayName: params.displayName,
      role: 'admin',
      passwordHash: hashPassword(params.passwordPlain),
    });
  }

  async seedRawEvent(
    input: Omit<EventRecord, 'id' | 'createdAtIso' | 'updatedAtIso' | 'imageUrl'> & {
      imageUrl?: string;
    },
  ): Promise<EventRecord> {
    const now = new Date().toISOString();
    const evt: EventRecord = {
      id: `evt_${crypto.randomUUID()}`,
      eventCode: input.eventCode.trim().toUpperCase(),
      title: input.title,
      venue: input.venue,
      googleMapsUrl: input.googleMapsUrl ?? '',
      category: input.category,
      description: input.description,
      imageUrl: input.imageUrl ?? '',
      dateTimeIso: input.dateTimeIso,
      ticketPricePaise: input.ticketPricePaise,
      ...(input.ticketTiers ? { ticketTiers: input.ticketTiers } : {}),
      totalSeats: input.totalSeats,
      seatsAvailable: input.seatsAvailable,
      createdBy: input.createdBy,
      createdAtIso: now,
      updatedAtIso: now,
    };
    this.events.set(evt.id, evt);
    this.persist();
    return evt;
  }

  async hasAnyEvents(): Promise<boolean> {
    return this.events.size > 0;
  }

  private getSortedEvents(): EventRecord[] {
    return Array.from(this.events.values()).sort(
      (a, b) => new Date(a.dateTimeIso).getTime() - new Date(b.dateTimeIso).getTime(),
    );
  }

  async listEvents(): Promise<EventRecord[]> {
    return this.getSortedEvents();
  }

  async listUpcomingEvents(nowIso: string = new Date().toISOString()): Promise<EventRecord[]> {
    const nowMs = new Date(nowIso).getTime();
    return this.getSortedEvents().filter((evt) => new Date(evt.dateTimeIso).getTime() > nowMs);
  }

  async listEventsPage(
    limitCount: number,
    cursorId?: string | null,
  ): Promise<{ items: EventRecord[]; pagination: PaginationPageInfo }> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limitCount)));
    const all = this.getSortedEvents();
    const startIdx = cursorId ? Math.max(0, all.findIndex((e) => e.id === cursorId) + 1) : 0;
    const items = all.slice(startIdx, startIdx + safeLimit);
    const hasMore = startIdx + safeLimit < all.length;
    return {
      items,
      pagination: {
        pageSize: safeLimit,
        hasMore,
        nextCursor: hasMore && items.length > 0 ? items[items.length - 1]!.id : null,
      },
    };
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    return this.events.get(eventId) ?? null;
  }

  async createEvent(createdBy: string, input: Required<CreateEventInput>): Promise<EventRecord> {
    for (const existing of this.events.values()) {
      if (existing.eventCode === input.eventCode) {
        throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
      }
    }
    const now = new Date().toISOString();
    const record: EventRecord = {
      id: `evt_${crypto.randomUUID()}`,
      eventCode: input.eventCode,
      title: input.title,
      venue: input.venue,
      googleMapsUrl: input.googleMapsUrl,
      stageLineup: input.stageLineup ?? '',
      venueAbout: input.venueAbout ?? '',
      category: input.category,
      description: input.description,
      imageUrl: input.imageUrl,
      dateTimeIso: input.dateTimeIso,
      ticketPricePaise: input.ticketPricePaise,
      ticketTiers: input.ticketTiers,
      totalSeats: input.totalSeats,
      seatsAvailable: input.totalSeats,
      createdBy,
      createdAtIso: now,
      updatedAtIso: now,
    };
    this.events.set(record.id, record);
    this.persist();
    return record;
  }

  async updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    if (patch.eventCode && patch.eventCode !== existing.eventCode) {
      for (const candidate of this.events.values()) {
        if (candidate.id !== eventId && candidate.eventCode === patch.eventCode) {
          throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
        }
      }
    }

    const updated: EventRecord = {
      ...existing,
      ...patch,
      updatedAtIso: new Date().toISOString(),
    };
    this.events.set(eventId, updated);
    this.persist();
    return updated;
  }

  async adjustSeats(eventId: string, delta: number): Promise<EventRecord> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    if (!Number.isInteger(delta) || delta === 0) {
      throw new ValidationError('Seat adjustment must be a non-zero integer.', 'SEAT_DELTA_INVALID');
    }

    const nextAvailable = existing.seatsAvailable + delta;
    const nextTotal = existing.totalSeats + delta;
    if (nextAvailable < 0 || nextTotal < 1) {
      throw new ValidationError(
        'Cannot decrease seats below currently booked tickets.',
        'INSUFFICIENT_SEATS_TO_REDUCE',
      );
    }

    const updated: EventRecord = {
      ...existing,
      totalSeats: nextTotal,
      seatsAvailable: nextAvailable,
      updatedAtIso: new Date().toISOString(),
    };
    this.events.set(eventId, updated);
    this.persist();
    return updated;
  }

  async deleteEvent(eventId: string): Promise<void> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    for (const booking of this.bookings.values()) {
      if (booking.eventId === eventId && booking.status === 'confirmed') {
        throw new ConflictError(
          'Cannot delete an event with confirmed bookings.',
          'HAS_CONFIRMED_BOOKINGS',
        );
      }
    }
    this.events.delete(eventId);
    this.persist();
  }

  async listBookingsByUser(userId: string): Promise<BookingRecord[]> {
    return Array.from(this.bookings.values())
      .filter((b) => b.userId === userId)
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  }

  async listBookingsByEvent(eventId: string): Promise<BookingRecord[]> {
    return Array.from(this.bookings.values())
      .filter((b) => b.eventId === eventId)
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  }

  private getSortedBookings(): BookingRecord[] {
    return Array.from(this.bookings.values()).sort(
      (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime(),
    );
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    return this.getSortedBookings();
  }

  async listBookingsPage(
    limitCount: number,
    cursorId?: string | null,
  ): Promise<{ items: BookingRecord[]; pagination: PaginationPageInfo }> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limitCount)));
    const all = this.getSortedBookings();
    const startIdx = cursorId ? Math.max(0, all.findIndex((b) => b.id === cursorId) + 1) : 0;
    const items = all.slice(startIdx, startIdx + safeLimit);
    const hasMore = startIdx + safeLimit < all.length;
    return {
      items,
      pagination: {
        pageSize: safeLimit,
        hasMore,
        nextCursor: hasMore && items.length > 0 ? items[items.length - 1]!.id : null,
      },
    };
  }

  async getOverviewStats(nowIso: string = new Date().toISOString()): Promise<AdminOverviewStats> {
    const nowMs = new Date(nowIso).getTime();
    let totalEvents = 0;
    let upcomingEvents = 0;
    for (const evt of this.events.values()) {
      totalEvents += 1;
      if (new Date(evt.dateTimeIso).getTime() > nowMs) {
        upcomingEvents += 1;
      }
    }

    let totalBookings = 0;
    let confirmedBookings = 0;
    let ticketsSold = 0;
    let confirmedRevenuePaise = 0;
    for (const b of this.bookings.values()) {
      totalBookings += 1;
      if (b.status === 'confirmed') {
        confirmedBookings += 1;
        ticketsSold += b.tickets;
        confirmedRevenuePaise += b.totalPricePaise;
      }
    }

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      ticketsSold,
      confirmedRevenuePaise,
    };
  }

  async getBookingById(bookingId: string): Promise<BookingRecord | null> {
    return this.bookings.get(bookingId) ?? null;
  }

  async findBookingByShortCode(shortCode: string): Promise<BookingRecord | null> {
    const clean = shortCode.trim().toLowerCase();
    if (!clean) {
      return null;
    }
    for (const candidate of this.bookings.values()) {
      const normalized = candidate.id.replace(/^bkg_/, '').toLowerCase();
      if (normalized.startsWith(clean) || candidate.shortPassCode === clean) {
        return candidate;
      }
    }
    return null;
  }

  async createBookingAtomic(
    user: PublicUser,
    eventId: string,
    tickets: number,
    tierRaw?: TicketTier,
  ): Promise<BookingRecord> {
    const evt = this.events.get(eventId);
    if (!evt) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    if (new Date(evt.dateTimeIso).getTime() <= Date.now()) {
      throw new ValidationError('Cannot book tickets for a past event.', 'PAST_EVENT');
    }
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError(
        'Ticket count must be a whole number of at least 1.',
        'TICKET_COUNT_INVALID',
      );
    }
    if (tickets > evt.seatsAvailable) {
      throw new ValidationError('Requested tickets exceed available seats.', 'INSUFFICIENT_SEATS');
    }

    const tierId = validateTicketTier(tierRaw);
    const bill = calculateEventTierBill(evt, tierId, tickets);
    const now = new Date().toISOString();
    const updatedEvt: EventRecord = {
      ...evt,
      seatsAvailable: evt.seatsAvailable - tickets,
      updatedAtIso: now,
    };
    this.events.set(evt.id, updatedEvt);

    const bookingId = `bkg_${crypto.randomUUID()}`;
    const booking: BookingRecord = {
      id: bookingId,
      userId: user.uid,
      userEmail: user.email,
      userName: user.displayName,
      eventId: evt.id,
      eventCode: evt.eventCode,
      eventTitle: evt.title,
      eventVenue: evt.venue,
      ...(evt.googleMapsUrl ? { eventGoogleMapsUrl: evt.googleMapsUrl } : {}),
      eventCategory: evt.category,
      eventDateTimeIso: evt.dateTimeIso,
      tickets,
      tier: bill.tier,
      tierName: bill.tierName,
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
      shortPassCode: buildShortPassCode(bookingId),
      status: 'confirmed',
      createdAtIso: now,
      cancelledAtIso: null,
      checkedInAtIso: null,
      checkedInBy: null,
    };
    this.bookings.set(booking.id, booking);
    this.persist();
    return booking;
  }

  async cancelBookingAtomic(userId: string, bookingId: string): Promise<BookingRecord> {
    const booking = this.bookings.get(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
    }
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings.', 'FORBIDDEN');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError('This booking has already been cancelled.', 'ALREADY_CANCELLED');
    }

    const evt = this.events.get(booking.eventId);
    const eventTimeMs = evt
      ? new Date(evt.dateTimeIso).getTime()
      : new Date(booking.eventDateTimeIso).getTime();
    if (eventTimeMs <= Date.now()) {
      throw new ValidationError(
        'Cannot cancel booking after the event has started.',
        'EVENT_ALREADY_STARTED',
      );
    }

    const now = new Date().toISOString();
    if (evt) {
      this.events.set(evt.id, {
        ...evt,
        seatsAvailable: evt.seatsAvailable + booking.tickets,
        updatedAtIso: now,
      });
    }

    const updatedBooking: BookingRecord = {
      ...booking,
      status: 'cancelled',
      cancelledAtIso: now,
    };
    this.bookings.set(booking.id, updatedBooking);
    this.persist();
    return updatedBooking;
  }

  async markBookingCheckedIn(bookingId: string, adminUid: string): Promise<BookingRecord> {
    const booking = this.bookings.get(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError('Cannot check in a cancelled booking.', 'ALREADY_CANCELLED');
    }
    if (booking.checkedInAtIso) {
      return booking;
    }
    const updated: BookingRecord = {
      ...booking,
      checkedInAtIso: new Date().toISOString(),
      checkedInBy: adminUid,
    };
    this.bookings.set(booking.id, updated);
    this.persist();
    return updated;
  }

  async checkInBookingAtomic(
    bookingId: string,
    adminUid: string,
    expectedMatch?: { eventCode?: string; email?: string },
  ) {
    const booking = this.bookings.get(bookingId);
    if (!booking) {
      return { status: 'not_found' as const, booking: null };
    }
    if (expectedMatch) {
      if (
        (expectedMatch.eventCode &&
          expectedMatch.eventCode !== booking.eventCode.toUpperCase()) ||
        (expectedMatch.email && expectedMatch.email !== booking.userEmail.toLowerCase())
      ) {
        return { status: 'mismatch' as const, booking: null };
      }
    }
    if (booking.status === 'cancelled') {
      return { status: 'cancelled' as const, booking };
    }
    if (booking.checkedInAtIso) {
      return { status: 'already_checked_in' as const, booking };
    }
    const updated: BookingRecord = {
      ...booking,
      checkedInAtIso: new Date().toISOString(),
      checkedInBy: adminUid,
    };
    this.bookings.set(booking.id, updated);
    this.persist();
    return { status: 'checked_in' as const, booking: updated };
  }

  private hydrate(): void {
    if (!this.filePath) {
      return;
    }
    try {
      if (!fs.existsSync(this.filePath)) {
        return;
      }
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedShape>;
      for (const user of parsed.users ?? []) {
        if (user?.uid) {
          this.users.set(user.uid, user);
        }
      }
      for (const evt of parsed.events ?? []) {
        if (evt?.id) {
          this.events.set(evt.id, evt);
        }
      }
      for (const booking of parsed.bookings ?? []) {
        if (booking?.id) {
          this.bookings.set(booking.id, booking);
        }
      }
    } catch {
      // Ignore corrupt local database snapshot and reinitialize cleanly
    }
  }

  private persist(): void {
    if (!this.filePath) {
      return;
    }
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const payload: PersistedShape = {
        users: Array.from(this.users.values()),
        events: Array.from(this.events.values()),
        bookings: Array.from(this.bookings.values()),
      };
      fs.writeFileSync(this.filePath, JSON.stringify(payload, null, 2), 'utf8');
    } catch {
      // Ignore write failures in restricted environments
    }
  }
}
