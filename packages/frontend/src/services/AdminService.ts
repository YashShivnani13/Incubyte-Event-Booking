import {
  ForbiddenError,
  type Booking,
  type EventCategory,
  type StagepassEvent,
  type UserProfile,
} from '@stagepass/shared';
import type { IBookingRepository } from '../repositories/interfaces/IBookingRepository.ts';
import type { IEventReadRepository } from '../repositories/interfaces/IEventRepository.ts';
import type { IUserRepository } from '../repositories/interfaces/IUserRepository.ts';

export interface AdminDashboardStats {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  ticketsSold: number;
}

export interface AdminDashboardSnapshot {
  events: StagepassEvent[];
  bookings: Booking[];
  stats: AdminDashboardStats;
}

export type AdminEventStatus = 'upcoming' | 'low-seats' | 'sold-out' | 'started';

export class AdminService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly eventReadRepo?: IEventReadRepository,
    private readonly bookingRepo?: IBookingRepository,
  ) {}

  async getDashboardSnapshot(callerUid: string): Promise<AdminDashboardSnapshot> {
    const isAdmin = await this.userRepo.isAdmin(callerUid);
    if (!isAdmin) {
      throw new ForbiddenError('Administrator privileges are required to view the dashboard.');
    }

    const [eventsRes, bookings] = await Promise.all([
      this.eventReadRepo
        ? this.eventReadRepo.listUpcomingPaginated({ pageSize: 200, includePast: true })
        : Promise.resolve({ items: [] as StagepassEvent[], nextCursor: null, hasMore: false }),
      this.bookingRepo ? this.bookingRepo.listAllBookings(500) : Promise.resolve([] as Booking[]),
    ]);

    return {
      events: eventsRes.items,
      bookings,
      stats: this.computeStats(eventsRes.items, bookings),
    };
  }

  computeStats(
    events: readonly StagepassEvent[],
    bookings: readonly Booking[],
    nowMs = Date.now(),
  ): AdminDashboardStats {
    const upcomingEvents = events.filter((evt) => evt.dateTime.getTime() > nowMs).length;
    const confirmedBookingsList = bookings.filter((b) => b.status === 'confirmed');
    const ticketsSold = confirmedBookingsList.reduce((sum, b) => sum + b.tickets, 0);

    return {
      totalEvents: events.length,
      upcomingEvents,
      totalBookings: bookings.length,
      confirmedBookings: confirmedBookingsList.length,
      ticketsSold,
    };
  }

  getEventStatus(event: StagepassEvent, nowMs = Date.now()): AdminEventStatus {
    if (event.dateTime.getTime() <= nowMs) {
      return 'started';
    }
    if (event.seatsAvailable <= 0) {
      return 'sold-out';
    }
    const lowSeatThreshold = Math.min(5, Math.max(1, Math.floor(event.totalSeats * 0.2)));
    if (event.seatsAvailable <= lowSeatThreshold) {
      return 'low-seats';
    }
    return 'upcoming';
  }

  filterManagedEvents(
    events: readonly StagepassEvent[],
    query: string,
    category: EventCategory | 'all',
  ): StagepassEvent[] {
    const normalizedQuery = query.trim().toLowerCase();
    return events.filter((evt) => {
      if (category !== 'all' && evt.category !== category) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        evt.nameLower.includes(normalizedQuery) ||
        evt.venueLower.includes(normalizedQuery) ||
        evt.eventCode.toLowerCase().includes(normalizedQuery)
      );
    });
  }

  async listUsers(callerUid: string): Promise<UserProfile[]> {
    const isAdmin = await this.userRepo.isAdmin(callerUid);
    if (!isAdmin) {
      throw new ForbiddenError('Administrator privileges are required to list users.');
    }
    return this.userRepo.listUsers();
  }

  async grantAdminAccess(callerUid: string, targetUid: string): Promise<void> {
    const isAdmin = await this.userRepo.isAdmin(callerUid);
    if (!isAdmin) {
      throw new ForbiddenError('Only existing administrators can grant admin access.');
    }
    await this.userRepo.grantAdmin(callerUid, targetUid);
  }
}
