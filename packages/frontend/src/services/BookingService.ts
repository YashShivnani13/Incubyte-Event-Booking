import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  validateTicketCount,
  type Booking,
} from '@stagepass/shared';
import type { IBookingRepository } from '../repositories/interfaces/IBookingRepository.ts';
import type { IEventReadRepository } from '../repositories/interfaces/IEventRepository.ts';

export class BookingService {
  constructor(
    private readonly bookingRepo: IBookingRepository,
    private readonly eventReadRepo: IEventReadRepository,
  ) {}

  async bookTickets(
    userId: string,
    userEmail: string,
    eventId: string,
    tickets: number,
  ): Promise<Booking> {
    if (!userId) {
      throw new UnauthorizedError('Please sign in to book tickets.');
    }
    const event = await this.eventReadRepo.getById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found.');
    }
    if (event.dateTime.getTime() <= Date.now()) {
      throw new ValidationError('This event has already started and can no longer be booked.');
    }
    const validTickets = validateTicketCount(tickets, event.seatsAvailable);

    return this.bookingRepo.bookTickets({
      userId,
      userEmail,
      eventId,
      tickets: validTickets,
    });
  }

  async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
    if (!userId) {
      throw new UnauthorizedError('Please sign in to cancel bookings.');
    }
    return this.bookingRepo.cancelBooking({ userId, bookingId });
  }

  async listMyBookings(userId: string): Promise<Booking[]> {
    if (!userId) {
      throw new UnauthorizedError('Please sign in to view your bookings.');
    }
    return this.bookingRepo.listUserBookings(userId);
  }
}
