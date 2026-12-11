import type { Booking } from '@stagepass/shared';

export interface BookTicketsCommand {
  userId: string;
  userEmail: string;
  eventId: string;
  tickets: number;
}

export interface CancelBookingCommand {
  userId: string;
  bookingId: string;
}

export interface IBookingRepository {
  bookTickets(command: BookTicketsCommand): Promise<Booking>;
  cancelBooking(command: CancelBookingCommand): Promise<Booking>;
  listUserBookings(userId: string, pageSize?: number): Promise<Booking[]>;
  listAllBookings(limitCount?: number): Promise<Booking[]>;
  hasConfirmedBookingsForEvent(eventId: string): Promise<boolean>;
}
