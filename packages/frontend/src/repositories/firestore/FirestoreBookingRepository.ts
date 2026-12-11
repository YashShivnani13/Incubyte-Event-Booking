import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';
import {
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  calculateBookingTotalPaise,
  validateTicketCount,
  type Booking,
} from '@stagepass/shared';
import { db } from '../../config/firebase.ts';
import { OperationType, handleFirestoreError } from '../../config/firestoreErrors.ts';
import type {
  BookTicketsCommand,
  CancelBookingCommand,
  IBookingRepository,
} from '../interfaces/IBookingRepository.ts';

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  return new Date();
}

function mapBookingDoc(id: string, data: DocumentData): Booking {
  return {
    id,
    userId: String(data.userId),
    userEmail: String(data.userEmail),
    eventId: String(data.eventId),
    eventCode: String(data.eventCode),
    eventName: String(data.eventName),
    venue: String(data.venue),
    eventDateTime: toDate(data.eventDateTime),
    tickets: Number(data.tickets),
    unitPricePaise: Number(data.unitPricePaise),
    totalPricePaise: Number(data.totalPricePaise),
    status: data.status === 'cancelled' ? 'cancelled' : 'confirmed',
    bookedAt: toDate(data.bookedAt),
    cancelledAt: data.cancelledAt ? toDate(data.cancelledAt) : null,
  };
}

export class FirestoreBookingRepository implements IBookingRepository {
  async bookTickets(command: BookTicketsCommand): Promise<Booking> {
    const bookingId = doc(collection(db, 'bookings')).id;
    const bookingRef = doc(db, 'bookings', bookingId);
    const eventRef = doc(db, 'events', command.eventId);

    try {
      await runTransaction(db, async (tx) => {
        const eventSnap = await tx.get(eventRef);
        if (!eventSnap.exists()) {
          throw new NotFoundError('Event not found.');
        }

        const eventData = eventSnap.data();
        const eventDate = toDate(eventData.dateTime);
        if (eventDate.getTime() <= Date.now()) {
          throw new ValidationError('This event has already started and cannot be booked.');
        }

        const seatsAvailable = Number(eventData.seatsAvailable);
        const tickets = validateTicketCount(command.tickets, seatsAvailable);
        const unitPricePaise = Number(eventData.ticketPricePaise);
        const totalPricePaise = calculateBookingTotalPaise(unitPricePaise, tickets);

        tx.update(eventRef, {
          seatsAvailable: seatsAvailable - tickets,
          lastBookingId: bookingId,
          updatedAt: serverTimestamp(),
        });

        tx.set(bookingRef, {
          id: bookingId,
          userId: command.userId,
          userEmail: command.userEmail,
          eventId: command.eventId,
          eventCode: String(eventData.eventCode),
          eventName: String(eventData.name),
          venue: String(eventData.venue),
          eventDateTime: eventData.dateTime,
          tickets,
          unitPricePaise,
          totalPricePaise,
          status: 'confirmed',
          bookedAt: serverTimestamp(),
          cancelledAt: null,
        });
      });

      const created = await getDoc(bookingRef);
      if (!created.exists()) {
        throw new NotFoundError('Created booking could not be loaded.');
      }
      return mapBookingDoc(created.id, created.data());
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
    }
  }

  async cancelBooking(command: CancelBookingCommand): Promise<Booking> {
    const bookingRef = doc(db, 'bookings', command.bookingId);

    try {
      await runTransaction(db, async (tx) => {
        const bookingSnap = await tx.get(bookingRef);
        if (!bookingSnap.exists()) {
          throw new NotFoundError('Booking not found.');
        }

        const bookingData = bookingSnap.data();
        if (String(bookingData.userId) !== command.userId) {
          throw new ForbiddenError('Only the user who made this booking can cancel it.');
        }
        if (bookingData.status === 'cancelled') {
          throw new ConflictError('This booking has already been cancelled.');
        }

        const eventRef = doc(db, 'events', String(bookingData.eventId));
        const eventSnap = await tx.get(eventRef);
        if (!eventSnap.exists()) {
          throw new NotFoundError('Associated event was not found.');
        }

        const eventData = eventSnap.data();
        const eventDate = toDate(eventData.dateTime);
        if (eventDate.getTime() <= Date.now()) {
          throw new ValidationError('Bookings cannot be cancelled once the event has started.');
        }

        const tickets = Number(bookingData.tickets);
        const nextSeats = Number(eventData.seatsAvailable) + tickets;

        tx.update(eventRef, {
          seatsAvailable: nextSeats,
          lastBookingId: command.bookingId,
          updatedAt: serverTimestamp(),
        });

        tx.update(bookingRef, {
          status: 'cancelled',
          cancelledAt: serverTimestamp(),
        });
      });

      const reloaded = await getDoc(bookingRef);
      if (!reloaded.exists()) {
        throw new NotFoundError('Cancelled booking could not be reloaded.');
      }
      return mapBookingDoc(reloaded.id, reloaded.data());
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${command.bookingId}`);
    }
  }

  async listUserBookings(userId: string, pageSize = 50): Promise<Booking[]> {
    const path = 'bookings';
    try {
      const q = query(
        collection(db, 'bookings'),
        where('userId', '==', userId),
        orderBy('bookedAt', 'desc'),
        limit(pageSize),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapBookingDoc(d.id, d.data()));
    } catch (error) {
      if (isMissingIndexError(error)) {
        try {
          const fallbackQuery = query(
            collection(db, 'bookings'),
            where('userId', '==', userId),
          );
          const snap = await getDocs(fallbackQuery);
          return snap.docs
            .map((d) => mapBookingDoc(d.id, d.data()))
            .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
            .slice(0, pageSize);
        } catch (fallbackError) {
          handleFirestoreError(fallbackError, OperationType.LIST, path);
        }
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async listAllBookings(limitCount = 500): Promise<Booking[]> {
    const path = 'bookings';
    try {
      const q = query(
        collection(db, 'bookings'),
        orderBy('bookedAt', 'desc'),
        limit(limitCount),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapBookingDoc(d.id, d.data()));
    } catch (error) {
      if (isMissingIndexError(error)) {
        try {
          const snap = await getDocs(collection(db, 'bookings'));
          return snap.docs
            .map((d) => mapBookingDoc(d.id, d.data()))
            .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
            .slice(0, limitCount);
        } catch (fallbackError) {
          handleFirestoreError(fallbackError, OperationType.LIST, path);
        }
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async hasConfirmedBookingsForEvent(eventId: string): Promise<boolean> {
    const path = 'bookings';
    try {
      const q = query(
        collection(db, 'bookings'),
        where('eventId', '==', eventId),
      );
      const snap = await getDocs(q);
      return snap.docs.some((d) => d.data().status === 'confirmed');
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

function isMissingIndexError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const code = (error as { code?: string }).code;
  return code === 'failed-precondition' || error.message.includes('requires an index');
}
