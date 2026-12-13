import type {
  AdminDashboardOverview,
  AdminOverviewQueryOptions,
  BookingRecord,
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  PublicUser,
  QrVerificationResult,
  TicketTier,
  UpdateEventInput,
} from '../../shared/types.ts';

export class ApiRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export interface IApiClient {
  getSessionUser(): Promise<PublicUser | null>;
  register(input: { displayName: string; email: string; password: string }): Promise<PublicUser>;
  login(email: string, password: string): Promise<PublicUser>;
  demoUserLogin(): Promise<PublicUser>;
  logout(): Promise<void>;
  updateProfile(input: { displayName: string }): Promise<PublicUser>;

  listEvents(filters?: EventSearchFilters): Promise<EventRecord[]>;
  getEvent(eventId: string): Promise<EventRecord>;
  createEvent(input: CreateEventInput): Promise<EventRecord>;
  updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord>;
  adjustSeats(eventId: string, delta: number): Promise<EventRecord>;
  deleteEvent(eventId: string): Promise<void>;

  bookTickets(eventId: string, tickets: number, tier?: TicketTier): Promise<BookingRecord>;
  listMyBookings(): Promise<BookingRecord[]>;
  listEventBookings(eventId: string): Promise<BookingRecord[]>;
  verifyEntryQr(payload: string, markCheckedIn?: boolean): Promise<QrVerificationResult>;
  cancelBooking(bookingId: string): Promise<BookingRecord>;
  getAdminOverview(options?: AdminOverviewQueryOptions): Promise<AdminDashboardOverview>;
}
