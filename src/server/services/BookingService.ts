import { ForbiddenError, NotFoundError, UnauthorizedError } from '../../shared/errors.ts';
import type {
  AdminDashboardOverview,
  BookingRecord,
  PublicUser,
  QrVerificationResult,
  TicketTier,
} from '../../shared/types.ts';
import { parseEntryQrPayload, validateTicketTier } from '../../shared/validators.ts';
import type { IBookingStore, IEventStore, IUserStore } from '../repositories/interfaces.ts';

export class BookingService {
  constructor(
    private readonly bookingStore: IBookingStore,
    private readonly eventStore: IEventStore,
    private readonly userStore: IUserStore,
  ) {}

  private async assertAdmin(actorUid: string, preloadedActor?: PublicUser): Promise<void> {
    if (preloadedActor && preloadedActor.uid === actorUid) {
      if (preloadedActor.role !== 'admin') {
        throw new ForbiddenError('Administrator access is required.', 'FORBIDDEN');
      }
      return;
    }
    const actor = await this.userStore.getUserById(actorUid);
    if (!actor || actor.role !== 'admin') {
      throw new ForbiddenError('Administrator access is required.', 'FORBIDDEN');
    }
  }

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    tierRaw?: TicketTier,
    preloadedActor?: PublicUser,
  ): Promise<BookingRecord> {
    let publicUser: PublicUser;
    if (preloadedActor && preloadedActor.uid === userId) {
      publicUser = preloadedActor;
    } else {
      const userRecord = await this.userStore.getUserById(userId);
      if (!userRecord) {
        throw new UnauthorizedError('Authentication required.', 'UNAUTHORIZED');
      }
      const { passwordHash: _omit, ...stripped } = userRecord;
      publicUser = stripped as PublicUser;
    }
    if (publicUser.role === 'admin') {
      throw new ForbiddenError('Administrators cannot book tickets.', 'ADMIN_CANNOT_BOOK');
    }
    const tier = validateTicketTier(tierRaw);
    return this.bookingStore.createBookingAtomic(publicUser, eventId, tickets, tier);
  }

  async listMyBookings(userId: string): Promise<BookingRecord[]> {
    return this.bookingStore.listBookingsByUser(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingRecord> {
    return this.bookingStore.cancelBookingAtomic(userId, bookingId);
  }

  async listEventBookings(
    actorUid: string,
    eventId: string,
    preloadedActor?: PublicUser,
  ): Promise<BookingRecord[]> {
    await this.assertAdmin(actorUid, preloadedActor);
    const evt = await this.eventStore.getEventById(eventId);
    if (!evt) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    return this.bookingStore.listBookingsByEvent(eventId);
  }

  async verifyAndCheckInQr(
    actorUid: string,
    rawPayload: string,
    markCheckedIn = false,
    preloadedActor?: PublicUser,
  ): Promise<QrVerificationResult> {
    await this.assertAdmin(actorUid, preloadedActor);
    const parsed = parseEntryQrPayload(rawPayload);
    if (parsed.kind === 'invalid') {
      return {
        valid: false,
        status: 'invalid_format',
        message: 'Unrecognized QR pass format.',
        booking: null,
      };
    }

    let booking: BookingRecord | null = null;
    if (parsed.kind === 'qr' || parsed.kind === 'booking_id') {
      booking = await this.bookingStore.getBookingById(parsed.bookingId);
    } else if (parsed.kind === 'pass_code') {
      booking = await this.bookingStore.findBookingByShortCode(parsed.shortId);
    }

    if (!booking) {
      return {
        valid: false,
        status: 'not_found',
        message: 'No matching booking found for this pass.',
        booking: null,
      };
    }

    if (parsed.kind === 'qr') {
      if (
        (parsed.eventCode && parsed.eventCode !== booking.eventCode.toUpperCase()) ||
        (parsed.email && parsed.email !== booking.userEmail.toLowerCase())
      ) {
        return {
          valid: false,
          status: 'mismatch',
          message: 'Pass payload does not match the booking record.',
          booking: null,
        };
      }
    }

    if (booking.status === 'cancelled') {
      return {
        valid: false,
        status: 'cancelled',
        message: 'This booking was cancelled and is not valid for entry.',
        booking,
      };
    }

    if (booking.checkedInAtIso) {
      return {
        valid: false,
        status: 'already_checked_in',
        message: 'This pass has already been checked in.',
        booking,
      };
    }

    if (markCheckedIn) {
      const checked = await this.bookingStore.markBookingCheckedIn(booking.id, actorUid);
      return {
        valid: true,
        status: 'checked_in',
        message: 'Entry verified and attendee checked in.',
        booking: checked,
      };
    }

    return {
      valid: true,
      status: 'valid',
      message: 'Valid confirmed pass ready for entry.',
      booking,
    };
  }

  async getAdminOverview(
    actorUid: string,
    preloadedActor?: PublicUser,
  ): Promise<AdminDashboardOverview> {
    await this.assertAdmin(actorUid, preloadedActor);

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
