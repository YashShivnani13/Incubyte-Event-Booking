import crypto from 'node:crypto';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors.ts';
import type {
  BookingRecord,
  CreateEventInput,
  EventRecord,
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
import type { ServerConfig } from '../config/env.ts';
import type { IAppStore } from './interfaces.ts';

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

export class FirestoreStore implements IAppStore {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  static fromServerConfig(config: ServerConfig): FirestoreStore {
    if (!config.firebaseConfig) {
      throw new Error('Firebase Firestore configuration is not set in server environment.');
    }

    const app: FirebaseApp = getApps()[0] ?? initializeApp(config.firebaseConfig);
    return new FirestoreStore(getFirestore(app));
  }

  async getUserById(uid: string): Promise<StoredUserRecord | null> {
    const snap = await getDoc(doc(this.db, 'users', uid));
    return snap.exists() ? (snap.data() as StoredUserRecord) : null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const clean = email.trim().toLowerCase();
    const snap = await getDocs(
      query(collection(this.db, 'users'), where('email', '==', clean), limit(1)),
    );
    if (snap.empty) {
      return null;
    }
    return snap.docs[0]!.data() as StoredUserRecord;
  }

  async createUser(params: {
    uid?: string;
    email: string;
    displayName: string;
    role: UserRole;
    passwordHash?: string;
  }): Promise<StoredUserRecord> {
    const cleanEmail = params.email.trim().toLowerCase();
    const existing = await this.getUserByEmail(cleanEmail);
    if (existing) {
      throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
    }
    const requestedUid = params.uid?.trim();
    if (requestedUid) {
      const existingById = await this.getUserById(requestedUid);
      if (existingById) {
        throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
      }
    }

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

    await setDoc(doc(this.db, 'users', record.uid), record);
    return record;
  }

  async updateUserProfile(
    uid: string,
    params: { displayName: string },
  ): Promise<StoredUserRecord> {
    const existing = await this.getUserById(uid);
    if (!existing) {
      throw new NotFoundError('User account not found.', 'UNAUTHORIZED');
    }
    const updated: StoredUserRecord = {
      ...existing,
      displayName: params.displayName.trim(),
      updatedAtIso: new Date().toISOString(),
    };
    await setDoc(doc(this.db, 'users', uid), updated);
    return updated;
  }

  async promoteUserToAdmin(uid: string): Promise<StoredUserRecord> {
    const existing = await this.getUserById(uid);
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
    await setDoc(doc(this.db, 'users', uid), updated);
    return updated;
  }

  async countUsers(): Promise<number> {
    const snap = await getDocs(query(collection(this.db, 'users'), limit(1)));
    return snap.size;
  }

  async hasAnyEvents(): Promise<boolean> {
    const snap = await getDocs(query(collection(this.db, 'events'), limit(1)));
    return !snap.empty;
  }

  async listEvents(): Promise<EventRecord[]> {
    const snap = await getDocs(
      query(collection(this.db, 'events'), orderBy('dateTimeIso', 'asc'), limit(200)),
    );
    return snap.docs.map((item) => item.data() as EventRecord);
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    const snap = await getDoc(doc(this.db, 'events', eventId));
    return snap.exists() ? (snap.data() as EventRecord) : null;
  }

  async createEvent(createdBy: string, input: Required<CreateEventInput>): Promise<EventRecord> {
    const id = `evt_${crypto.randomUUID()}`;
    const eventRef = doc(this.db, 'events', id);
    const codeRef = doc(this.db, 'eventCodes', input.eventCode);

    return runTransaction(this.db, async (tx) => {
      const codeSnap = await tx.get(codeRef);
      if (codeSnap.exists()) {
        throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
      }

      const now = new Date().toISOString();
      const record: EventRecord = {
        id,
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

      tx.set(codeRef, { eventId: id, createdAtIso: now });
      tx.set(eventRef, record);
      return record;
    });
  }

  async updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord> {
    const eventRef = doc(this.db, 'events', eventId);
    const cleanPatch = stripUndefined(patch as Record<string, unknown>) as UpdateEventInput;

    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(eventRef);
      if (!snap.exists()) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }
      const existing = snap.data() as EventRecord;

      if (cleanPatch.eventCode && cleanPatch.eventCode !== existing.eventCode) {
        const nextCodeRef = doc(this.db, 'eventCodes', cleanPatch.eventCode);
        const nextCodeSnap = await tx.get(nextCodeRef);
        if (nextCodeSnap.exists()) {
          throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
        }
        tx.delete(doc(this.db, 'eventCodes', existing.eventCode));
        tx.set(nextCodeRef, { eventId, createdAtIso: new Date().toISOString() });
      }

      const updated: EventRecord = {
        ...existing,
        ...cleanPatch,
        updatedAtIso: new Date().toISOString(),
      };
      tx.set(eventRef, updated);
      return updated;
    });
  }

  async adjustSeats(eventId: string, delta: number): Promise<EventRecord> {
    if (!Number.isInteger(delta) || delta === 0) {
      throw new ValidationError('Seat adjustment must be a non-zero integer.', 'SEAT_DELTA_INVALID');
    }

    const eventRef = doc(this.db, 'events', eventId);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(eventRef);
      if (!snap.exists()) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }
      const existing = snap.data() as EventRecord;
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
      tx.set(eventRef, updated);
      return updated;
    });
  }

  async deleteEvent(eventId: string): Promise<void> {
    const eventRef = doc(this.db, 'events', eventId);
    const snap = await getDoc(eventRef);
    if (!snap.exists()) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const existing = snap.data() as EventRecord;

    const confirmedBookings = await getDocs(
      query(
        collection(this.db, 'bookings'),
        where('eventId', '==', eventId),
        where('status', '==', 'confirmed'),
        limit(1),
      ),
    );

    if (!confirmedBookings.empty) {
      throw new ConflictError(
        'Cannot delete an event with confirmed bookings.',
        'HAS_CONFIRMED_BOOKINGS',
      );
    }

    const batch = writeBatch(this.db);
    batch.delete(eventRef);
    batch.delete(doc(this.db, 'eventCodes', existing.eventCode));
    await batch.commit();
  }

  async listBookingsByUser(userId: string): Promise<BookingRecord[]> {
    const snap = await getDocs(
      query(
        collection(this.db, 'bookings'),
        where('userId', '==', userId),
        orderBy('createdAtIso', 'desc'),
        limit(100),
      ),
    );
    return snap.docs.map((item) => item.data() as BookingRecord);
  }

  async listBookingsByEvent(eventId: string): Promise<BookingRecord[]> {
    const snap = await getDocs(
      query(collection(this.db, 'bookings'), where('eventId', '==', eventId), limit(200)),
    );
    return snap.docs
      .map((item) => item.data() as BookingRecord)
      .sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso));
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    const snap = await getDocs(
      query(collection(this.db, 'bookings'), orderBy('createdAtIso', 'desc'), limit(200)),
    );
    return snap.docs.map((item) => item.data() as BookingRecord);
  }

  async getBookingById(bookingId: string): Promise<BookingRecord | null> {
    const snap = await getDoc(doc(this.db, 'bookings', bookingId));
    return snap.exists() ? (snap.data() as BookingRecord) : null;
  }

  async findBookingByShortCode(shortCode: string): Promise<BookingRecord | null> {
    const clean = shortCode.trim().toLowerCase();
    if (!clean) {
      return null;
    }

    // Fast exact-equality lookup when the 8-char pass code matches stored shortPassCode
    if (clean.length >= 8) {
      const exactSnap = await getDocs(
        query(
          collection(this.db, 'bookings'),
          where('shortPassCode', '==', clean.slice(0, 8)),
          limit(5),
        ),
      );
      for (const item of exactSnap.docs) {
        const record = item.data() as BookingRecord;
        if (record.id.replace(/^bkg_/, '').toLowerCase().startsWith(clean)) {
          return record;
        }
      }
    }

    // Single-field prefix range query on `id` handles <8-char codes & legacy docs in 1 read
    const prefixStart = `bkg_${clean}`;
    const prefixEnd = `${prefixStart}\uf8ff`;
    const rangeSnap = await getDocs(
      query(
        collection(this.db, 'bookings'),
        where('id', '>=', prefixStart),
        where('id', '<=', prefixEnd),
        limit(5),
      ),
    );
    for (const item of rangeSnap.docs) {
      const record = item.data() as BookingRecord;
      if (record.id.replace(/^bkg_/, '').toLowerCase().startsWith(clean)) {
        return record;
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
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError(
        'Ticket count must be a whole number of at least 1.',
        'TICKET_COUNT_INVALID',
      );
    }

    const tierId = validateTicketTier(tierRaw);
    const eventRef = doc(this.db, 'events', eventId);
    const bookingId = `bkg_${crypto.randomUUID()}`;
    const bookingRef = doc(this.db, 'bookings', bookingId);

    return runTransaction(this.db, async (tx) => {
      const eventSnap = await tx.get(eventRef);
      if (!eventSnap.exists()) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }
      const evt = eventSnap.data() as EventRecord;

      if (new Date(evt.dateTimeIso).getTime() <= Date.now()) {
        throw new ValidationError('Cannot book tickets for a past event.', 'PAST_EVENT');
      }
      if (tickets > evt.seatsAvailable) {
        throw new ValidationError('Requested tickets exceed available seats.', 'INSUFFICIENT_SEATS');
      }

      const bill = calculateEventTierBill(evt, tierId, tickets);
      const now = new Date().toISOString();
      const updatedEvent: EventRecord = {
        ...evt,
        seatsAvailable: evt.seatsAvailable - tickets,
        updatedAtIso: now,
      };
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

      tx.set(eventRef, updatedEvent);
      tx.set(bookingRef, booking);
      return booking;
    });
  }

  async cancelBookingAtomic(userId: string, bookingId: string): Promise<BookingRecord> {
    const bookingRef = doc(this.db, 'bookings', bookingId);

    return runTransaction(this.db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
      }
      const booking = bookingSnap.data() as BookingRecord;

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings.', 'FORBIDDEN');
      }
      if (booking.status === 'cancelled') {
        throw new ConflictError('This booking has already been cancelled.', 'ALREADY_CANCELLED');
      }

      const eventRef = doc(this.db, 'events', booking.eventId);
      const eventSnap = await tx.get(eventRef);
      const evt = eventSnap.exists() ? (eventSnap.data() as EventRecord) : null;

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
        tx.set(eventRef, {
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
      tx.set(bookingRef, updatedBooking);
      return updatedBooking;
    });
  }

  async markBookingCheckedIn(bookingId: string, adminUid: string): Promise<BookingRecord> {
    const bookingRef = doc(this.db, 'bookings', bookingId);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) {
        throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
      }
      const booking = snap.data() as BookingRecord;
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
      tx.set(bookingRef, updated);
      return updated;
    });
  }
}
