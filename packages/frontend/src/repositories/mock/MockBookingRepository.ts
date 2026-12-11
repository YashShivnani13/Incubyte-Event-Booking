import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  calculateBookingTotalPaise,
  validateTicketCount,
  type Booking,
} from '@stagepass/shared';
import type {
  BookTicketsCommand,
  CancelBookingCommand,
  IBookingRepository,
} from '../interfaces/IBookingRepository.ts';
import type { MockEventRepository } from './MockEventRepository.ts';

export class MockBookingRepository implements IBookingRepository {
  private readonly bookings = new Map<string, Booking>();
  private counter = 0;

  constructor(private readonly eventRepo: MockEventRepository) {}

  seedBookingSync(event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    dateTime: Date;
    ticketPricePaise: number;
    seatsAvailable: number;
  }, command: BookTicketsCommand): Booking {
    if (event.dateTime.getTime() <= Date.now()) {
      throw new ValidationError('Cannot book tickets for an event that has already started.');
    }
    const tickets = validateTicketCount(command.tickets, event.seatsAvailable);

    this.counter += 1;
    const bookingId = `bkg-${this.counter}`;
    const totalPricePaise = calculateBookingTotalPaise(event.ticketPricePaise, tickets);

    this.eventRepo.applySeatDeltaInternal(event.id, -tickets, bookingId);

    const booking: Booking = {
      id: bookingId,
      userId: command.userId,
      userEmail: command.userEmail,
      eventId: event.id,
      eventCode: event.eventCode,
      eventName: event.name,
      venue: event.venue,
      eventDateTime: event.dateTime,
      tickets,
      unitPricePaise: event.ticketPricePaise,
      totalPricePaise,
      status: 'confirmed',
      bookedAt: new Date(),
      cancelledAt: null,
    };

    this.bookings.set(bookingId, booking);
    return { ...booking };
  }

  async bookTickets(command: BookTicketsCommand): Promise<Booking> {
    const event = await this.eventRepo.getById(command.eventId);
    if (!event) {
      throw new NotFoundError('Event not found.');
    }
    return this.seedBookingSync(event, command);
  }

  async cancelBooking(command: CancelBookingCommand): Promise<Booking> {
    const booking = this.bookings.get(command.bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found.');
    }
    if (booking.userId !== command.userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it.');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError('This booking has already been cancelled.');
    }

    const event = await this.eventRepo.getById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event was not found.');
    }
    if (event.dateTime.getTime() <= Date.now()) {
      throw new ValidationError('Bookings cannot be cancelled after the event has started.');
    }

    this.eventRepo.applySeatDeltaInternal(event.id, booking.tickets, booking.id);

    const updated: Booking = {
      ...booking,
      status: 'cancelled',
      cancelledAt: new Date(),
    };
    this.bookings.set(booking.id, updated);
    return { ...updated };
  }

  async listUserBookings(userId: string, pageSize = 50): Promise<Booking[]> {
    return Array.from(this.bookings.values())
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .slice(0, pageSize)
      .map((b) => ({ ...b }));
  }

  async listAllBookings(limitCount = 500): Promise<Booking[]> {
    return Array.from(this.bookings.values())
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .slice(0, limitCount)
      .map((b) => ({ ...b }));
  }

  async hasConfirmedBookingsForEvent(eventId: string): Promise<boolean> {
    return Array.from(this.bookings.values()).some(
      (b) => b.eventId === eventId && b.status === 'confirmed',
    );
  }
}
