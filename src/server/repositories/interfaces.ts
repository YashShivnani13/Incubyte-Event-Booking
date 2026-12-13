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

export interface IUserStore {
  getUserById(uid: string): Promise<StoredUserRecord | null>;
  getUserByEmail(email: string): Promise<StoredUserRecord | null>;
  createUser(params: {
    uid?: string;
    email: string;
    displayName: string;
    role: UserRole;
    passwordHash?: string;
  }): Promise<StoredUserRecord>;
  updateUserProfile(uid: string, params: { displayName: string }): Promise<StoredUserRecord>;
  promoteUserToAdmin(uid: string): Promise<StoredUserRecord>;
  countUsers(): Promise<number>;
}

export interface IEventStore {
  hasAnyEvents(): Promise<boolean>;
  listEvents(): Promise<EventRecord[]>;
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
}

export interface IAppStore extends IUserStore, IEventStore, IBookingStore {}
