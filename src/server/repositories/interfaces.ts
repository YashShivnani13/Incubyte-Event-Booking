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

export interface AtomicCheckInResult {
  status: 'checked_in' | 'already_checked_in' | 'cancelled' | 'not_found' | 'mismatch';
  booking: BookingRecord | null;
}

export interface IUserStore {
  getUserById(uid: string): Promise<StoredUserRecord | null>;
  getUserByEmail(email: string): Promise<StoredUserRecord | null>;
  createUser(params: {
    uid?: string;
    email: string;
    displayName: string;
    role: UserRole;
    passwordHash?: string;
    skipDuplicateCheck?: boolean;
  }): Promise<StoredUserRecord>;
  updateUserProfile(
    uid: string,
    params: { displayName: string },
    knownRecord?: StoredUserRecord,
  ): Promise<StoredUserRecord>;
  promoteUserToAdmin(uid: string, knownRecord?: StoredUserRecord): Promise<StoredUserRecord>;
  countUsers(): Promise<number>;
}

export interface IEventStore {
  hasAnyEvents(): Promise<boolean>;
  listEvents(): Promise<EventRecord[]>;
  listUpcomingEvents(nowIso?: string): Promise<EventRecord[]>;
  listEventsPage(
    limit: number,
    cursorId?: string | null,
  ): Promise<{ items: EventRecord[]; pagination: PaginationPageInfo }>;
  getEventById(eventId: string): Promise<EventRecord | null>;
  createEvent(createdBy: string, input: Required<CreateEventInput>): Promise<EventRecord>;
  updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord>;
  adjustSeats(eventId: string, delta: number): Promise<EventRecord>;
  deleteEvent(eventId: string): Promise<void>;
}

export interface IBookingStore {
  listBookingsByUser(userId: string): Promise<BookingRecord[]>;
  listBookingsByEvent(eventId: string): Promise<BookingRecord[]>;
  listAllBookings(): Promise<BookingRecord[]>;
  listBookingsPage(
    limit: number,
    cursorId?: string | null,
  ): Promise<{ items: BookingRecord[]; pagination: PaginationPageInfo }>;
  getOverviewStats(nowIso?: string): Promise<AdminOverviewStats>;
  getBookingById(bookingId: string): Promise<BookingRecord | null>;
  findBookingByShortCode(shortCode: string): Promise<BookingRecord | null>;
  createBookingAtomic(
    user: PublicUser,
    eventId: string,
    tickets: number,
    tier?: TicketTier,
  ): Promise<BookingRecord>;
  cancelBookingAtomic(userId: string, bookingId: string): Promise<BookingRecord>;
  markBookingCheckedIn(bookingId: string, adminUid: string): Promise<BookingRecord>;
  checkInBookingAtomic(
    bookingId: string,
    adminUid: string,
    expectedMatch?: { eventCode?: string; email?: string },
  ): Promise<AtomicCheckInResult>;
}

export interface IAppStore extends IUserStore, IEventStore, IBookingStore {}
