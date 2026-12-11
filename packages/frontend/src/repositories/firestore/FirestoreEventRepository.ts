import {
  Timestamp,
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore';
import {
  CATEGORY_DEFAULT_IMAGES,
  ConflictError,
  DomainError,
  NotFoundError,
  decodeCursor,
  encodeCursor,
  validateCreateEventInput,
  validateSeatAddition,
  validateUpdateEventInput,
  type CreateEventInput,
  type EventSearchFilters,
  type PaginatedResult,
  type StagepassEvent,
  type UpdateEventInput,
} from '@stagepass/shared';
import { db, isFirebaseConfigured } from '../../config/firebase.ts';
import { OperationType, handleFirestoreError } from '../../config/firestoreErrors.ts';
import type {
  EventPageOptions,
  IEventReadRepository,
  IEventWriteRepository,
} from '../interfaces/IEventRepository.ts';

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  return new Date();
}

function mapEventDoc(id: string, data: DocumentData): StagepassEvent {
  return {
    id,
    eventCode: String(data.eventCode),
    name: String(data.name),
    nameLower: String(data.nameLower ?? String(data.name).toLowerCase()),
    venue: String(data.venue),
    venueLower: String(data.venueLower ?? String(data.venue).toLowerCase()),
    category: data.category,
    description: String(data.description ?? ''),
    dateTime: toDate(data.dateTime),
    ticketPricePaise: Number(data.ticketPricePaise),
    seatsAvailable: Number(data.seatsAvailable),
    totalSeats: Number(data.totalSeats),
    lastBookingId: data.lastBookingId ? String(data.lastBookingId) : null,
    imageUrl: String(data.imageUrl ?? CATEGORY_DEFAULT_IMAGES[data.category as keyof typeof CATEGORY_DEFAULT_IMAGES] ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function generateEventId(): string {
  return doc(collection(db, 'events')).id;
}

export class FirestoreEventRepository implements IEventReadRepository, IEventWriteRepository {
  async getById(eventId: string): Promise<StagepassEvent | null> {
    if (!isFirebaseConfigured) return null;
    const path = `events/${eventId}`;
    try {
      const snap = await getDoc(doc(db, 'events', eventId));
      return snap.exists() ? mapEventDoc(snap.id, snap.data()) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  async listUpcomingPaginated(options: EventPageOptions): Promise<PaginatedResult<StagepassEvent>> {
    return this.searchEvents({ includePast: options.includePast ?? false }, options);
  }

  async searchEvents(
    filters: EventSearchFilters,
    options: EventPageOptions,
  ): Promise<PaginatedResult<StagepassEvent>> {
    if (!isFirebaseConfigured) {
      return { items: [], nextCursor: null, hasMore: false };
    }
    const path = 'events';
    try {
      const pageSize = Math.max(1, Math.min(options.pageSize, 50));
      const includePast = filters.includePast ?? options.includePast ?? false;
      const hasClientOnlyFilter = Boolean(
        filters.query?.trim() ||
          (filters.minPricePaise !== undefined && filters.minPricePaise !== null) ||
          (filters.maxPricePaise !== undefined && filters.maxPricePaise !== null),
      );

      const constraints: QueryConstraint[] = [];
      if (filters.category && filters.category !== 'all') {
        constraints.push(where('category', '==', filters.category));
      }

      const lowerDateBound = filters.startDate
        ? filters.startDate
        : !includePast
          ? new Date()
          : null;

      if (lowerDateBound) {
        constraints.push(where('dateTime', '>=', Timestamp.fromDate(lowerDateBound)));
      }
      if (filters.endDate) {
        constraints.push(where('dateTime', '<=', Timestamp.fromDate(filters.endDate)));
      }

      constraints.push(orderBy('dateTime', 'asc'));
      constraints.push(orderBy(documentId(), 'asc'));

      const decoded = decodeCursor(options.cursor);
      if (decoded) {
        constraints.push(startAfter(Timestamp.fromMillis(decoded.dateTimeMs), decoded.id));
      }

      const fetchLimit = hasClientOnlyFilter ? 100 : pageSize + 1;
      constraints.push(limit(fetchLimit));

      const snap = await getDocs(query(collection(db, 'events'), ...constraints));
      let mapped = snap.docs.map((d) => mapEventDoc(d.id, d.data()));

      if (hasClientOnlyFilter) {
        const queryLower = filters.query?.trim().toLowerCase() ?? '';
        mapped = mapped.filter((evt) => {
          if (
            filters.minPricePaise !== undefined &&
            filters.minPricePaise !== null &&
            evt.ticketPricePaise < filters.minPricePaise
          ) {
            return false;
          }
          if (
            filters.maxPricePaise !== undefined &&
            filters.maxPricePaise !== null &&
            evt.ticketPricePaise > filters.maxPricePaise
          ) {
            return false;
          }
          if (
            queryLower &&
            !evt.nameLower.includes(queryLower) &&
            !evt.venueLower.includes(queryLower) &&
            !evt.eventCode.toLowerCase().includes(queryLower)
          ) {
            return false;
          }
          return true;
        });

        const items = mapped.slice(0, pageSize);
        const hasMore = mapped.length > pageSize;
        const last = items[items.length - 1];
        return {
          items,
          nextCursor:
            hasMore && last
              ? encodeCursor({ dateTimeMs: last.dateTime.getTime(), id: last.id })
              : null,
          hasMore,
        };
      }

      const hasMore = mapped.length > pageSize;
      const items = mapped.slice(0, pageSize);
      const last = items[items.length - 1];
      return {
        items,
        nextCursor:
          hasMore && last
            ? encodeCursor({ dateTimeMs: last.dateTime.getTime(), id: last.id })
            : null,
        hasMore,
      };
    } catch (error) {
      if (isMissingIndexError(error)) {
        try {
          return await this.searchEventsSingleIndexFallback(filters, options);
        } catch (fallbackError) {
          handleFirestoreError(fallbackError, OperationType.LIST, path);
        }
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  private async searchEventsSingleIndexFallback(
    filters: EventSearchFilters,
    options: EventPageOptions,
  ): Promise<PaginatedResult<StagepassEvent>> {
    const pageSize = Math.max(1, Math.min(options.pageSize, 50));
    const includePast = filters.includePast ?? options.includePast ?? false;
    const lowerDateBound = filters.startDate
      ? filters.startDate
      : !includePast
        ? new Date()
        : null;

    const constraints: QueryConstraint[] = [];
    if (lowerDateBound) {
      constraints.push(where('dateTime', '>=', Timestamp.fromDate(lowerDateBound)));
    }
    constraints.push(orderBy('dateTime', 'asc'));
    constraints.push(limit(200));

    const snap = await getDocs(query(collection(db, 'events'), ...constraints));
    const queryLower = filters.query?.trim().toLowerCase() ?? '';
    const decoded = decodeCursor(options.cursor);

    const filtered = snap.docs
      .map((d) => mapEventDoc(d.id, d.data()))
      .filter((evt) => {
        if (filters.category && filters.category !== 'all' && evt.category !== filters.category) {
          return false;
        }
        if (filters.endDate && evt.dateTime.getTime() > filters.endDate.getTime()) {
          return false;
        }
        if (
          filters.minPricePaise !== undefined &&
          filters.minPricePaise !== null &&
          evt.ticketPricePaise < filters.minPricePaise
        ) {
          return false;
        }
        if (
          filters.maxPricePaise !== undefined &&
          filters.maxPricePaise !== null &&
          evt.ticketPricePaise > filters.maxPricePaise
        ) {
          return false;
        }
        if (
          queryLower &&
          !evt.nameLower.includes(queryLower) &&
          !evt.venueLower.includes(queryLower) &&
          !evt.eventCode.toLowerCase().includes(queryLower)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a.dateTime.getTime() - b.dateTime.getTime();
        return diff !== 0 ? diff : a.id.localeCompare(b.id);
      });

    const startIndex = decoded
      ? filtered.findIndex((evt) => {
          const ms = evt.dateTime.getTime();
          return ms > decoded.dateTimeMs || (ms === decoded.dateTimeMs && evt.id > decoded.id);
        })
      : 0;

    if (startIndex === -1) {
      return { items: [], nextCursor: null, hasMore: false };
    }

    const items = filtered.slice(startIndex, startIndex + pageSize);
    const hasMore = startIndex + pageSize < filtered.length;
    const last = items[items.length - 1];

    return {
      items,
      nextCursor:
        hasMore && last
          ? encodeCursor({ dateTimeMs: last.dateTime.getTime(), id: last.id })
          : null,
      hasMore,
    };
  }

  async createEvent(input: CreateEventInput): Promise<StagepassEvent> {
    const validated = validateCreateEventInput(input);
    const eventId = generateEventId();
    const eventRef = doc(db, 'events', eventId);
    const codeRef = doc(db, 'eventCodes', validated.eventCode);

    try {
      await runTransaction(db, async (tx) => {
        const codeSnap = await tx.get(codeRef);
        if (codeSnap.exists()) {
          throw new ConflictError(`Event code "${validated.eventCode}" is already in use.`);
        }

        tx.set(codeRef, {
          eventId,
          eventCode: validated.eventCode,
          updatedAt: serverTimestamp(),
        });

        tx.set(eventRef, {
          id: eventId,
          eventCode: validated.eventCode,
          name: validated.name,
          nameLower: validated.name.toLowerCase(),
          venue: validated.venue,
          venueLower: validated.venue.toLowerCase(),
          category: validated.category,
          description: validated.description,
          dateTime: Timestamp.fromDate(validated.dateTime),
          ticketPricePaise: validated.ticketPricePaise,
          seatsAvailable: validated.totalSeats,
          totalSeats: validated.totalSeats,
          imageUrl: validated.imageUrl ?? CATEGORY_DEFAULT_IMAGES[validated.category],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const created = await getDoc(eventRef);
      if (!created.exists()) {
        throw new NotFoundError('Created event could not be reloaded.');
      }
      return mapEventDoc(created.id, created.data());
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.CREATE, `events/${eventId}`);
    }
  }

  async updateEvent(eventId: string, input: UpdateEventInput): Promise<StagepassEvent> {
    const validated = validateUpdateEventInput(input);
    const eventRef = doc(db, 'events', eventId);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(eventRef);
        if (!snap.exists()) {
          throw new NotFoundError('Event not found.');
        }

        const existing = snap.data();
        const oldCode = String(existing.eventCode);
        const nextCode = validated.eventCode ?? oldCode;

        if (nextCode !== oldCode) {
          const newCodeRef = doc(db, 'eventCodes', nextCode);
          const newCodeSnap = await tx.get(newCodeRef);
          if (newCodeSnap.exists()) {
            throw new ConflictError(`Event code "${nextCode}" is already in use.`);
          }
          tx.delete(doc(db, 'eventCodes', oldCode));
          tx.set(newCodeRef, {
            eventId,
            eventCode: nextCode,
            updatedAt: serverTimestamp(),
          });
        }

        const nextName = validated.name ?? String(existing.name);
        const nextVenue = validated.venue ?? String(existing.venue);

        tx.update(eventRef, {
          eventCode: nextCode,
          name: nextName,
          nameLower: nextName.toLowerCase(),
          venue: nextVenue,
          venueLower: nextVenue.toLowerCase(),
          category: validated.category ?? existing.category,
          description: validated.description ?? existing.description,
          dateTime: validated.dateTime
            ? Timestamp.fromDate(validated.dateTime)
            : existing.dateTime,
          ticketPricePaise: validated.ticketPricePaise ?? existing.ticketPricePaise,
          imageUrl: validated.imageUrl ?? existing.imageUrl,
          updatedAt: serverTimestamp(),
        });
      });

      const reloaded = await getDoc(eventRef);
      if (!reloaded.exists()) {
        throw new NotFoundError('Updated event could not be reloaded.');
      }
      return mapEventDoc(reloaded.id, reloaded.data());
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
    }
  }

  async deleteEvent(eventId: string): Promise<void> {
    const eventRef = doc(db, 'events', eventId);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(eventRef);
        if (!snap.exists()) {
          throw new NotFoundError('Event not found.');
        }
        const code = String(snap.data().eventCode);
        tx.delete(doc(db, 'eventCodes', code));
        tx.delete(eventRef);
      });
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.DELETE, `events/${eventId}`);
    }
  }

  async addSeats(eventId: string, seatsToAdd: number): Promise<StagepassEvent> {
    const validSeats = validateSeatAddition(seatsToAdd);
    const eventRef = doc(db, 'events', eventId);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(eventRef);
        if (!snap.exists()) {
          throw new NotFoundError('Event not found.');
        }
        const existing = snap.data();
        const nextAvailable = Number(existing.seatsAvailable) + validSeats;
        const nextTotal = Number(existing.totalSeats) + validSeats;

        tx.update(eventRef, {
          seatsAvailable: nextAvailable,
          totalSeats: nextTotal,
          updatedAt: serverTimestamp(),
        });
      });

      const reloaded = await getDoc(eventRef);
      if (!reloaded.exists()) {
        throw new NotFoundError('Event not found after adding seats.');
      }
      return mapEventDoc(reloaded.id, reloaded.data());
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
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
