import { ForbiddenError, UnauthorizedError } from '../../shared/errors.ts';
import type {
  AdminDashboardOverview,
  BookingRecord,
  PublicUser,
  TicketTier,
} from '../../shared/types.ts';
import { validateTicketTier } from '../../shared/validators.ts';
import type { IBookingStore, IEventStore, IUserStore } from '../repositories/interfaces.ts';

export class BookingService {
  constructor(
    private readonly bookingStore: IBookingStore,
    private readonly eventStore: IEventStore,
    private readonly userStore: IUserStore,
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    tierRaw?: TicketTier,
  ): Promise<BookingRecord> {
    const userRecord = await this.userStore.getUserById(userId);
    if (!userRecord) {
      throw new UnauthorizedError('Authentication required.', 'UNAUTHORIZED');
    }
    const tier = validateTicketTier(tierRaw);
    const { passwordHash: _omit, ...publicUser } = userRecord;
    return this.bookingStore.createBookingAtomic(publicUser as PublicUser, eventId, tickets, tier);
  }

  async listMyBookings(userId: string): Promise<BookingRecord[]> {
    return this.bookingStore.listBookingsByUser(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingRecord> {
    return this.bookingStore.cancelBookingAtomic(userId, bookingId);
  }

  async getAdminOverview(actorUid: string): Promise<AdminDashboardOverview> {
    const actor = await this.userStore.getUserById(actorUid);
    if (!actor || actor.role !== 'admin') {
      throw new ForbiddenError('Administrator access is required.', 'FORBIDDEN');
    }

    const [events, bookings] = await Promise.all([
      this.eventStore.listEvents(),
      this.bookingStore.listAllBookings(),
    ]);

    const nowMs = Date.now();
    const upcomingEvents = events.filter((e) => new Date(e.dateTimeIso).getTime() > nowMs).length;

    let confirmedBookings = 0;
    let ticketsSold = 0;
    let confirmedRevenuePaise = 0;

    for (const b of bookings) {
      if (b.status === 'confirmed') {
        confirmedBookings += 1;
        ticketsSold += b.tickets;
        confirmedRevenuePaise += b.totalPricePaise;
      }
    }

    return {
      stats: {
        totalEvents: events.length,
        upcomingEvents,
        totalBookings: bookings.length,
        confirmedBookings,
        ticketsSold,
        confirmedRevenuePaise,
      },
      events,
      bookings,
    };
  }
}
