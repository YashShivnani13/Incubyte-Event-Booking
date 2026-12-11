import {
  CATEGORY_DEFAULT_IMAGES,
  ConflictError,
  NotFoundError,
  decodeCursor,
  encodeCursor,
  normalizeEventCode,
  validateCreateEventInput,
  validateSeatAddition,
  validateUpdateEventInput,
  type CreateEventInput,
  type EventSearchFilters,
  type PaginatedResult,
  type StagepassEvent,
  type UpdateEventInput,
} from '@stagepass/shared';
import type {
  EventPageOptions,
  IEventReadRepository,
  IEventWriteRepository,
} from '../interfaces/IEventRepository.ts';

export class MockEventRepository implements IEventReadRepository, IEventWriteRepository {
  private readonly events = new Map<string, StagepassEvent>();
  private readonly codeLocks = new Map<string, string>();
  private counter = 0;

  async getById(eventId: string): Promise<StagepassEvent | null> {
    const evt = this.events.get(eventId);
    return evt ? { ...evt } : null;
  }

  async listUpcomingPaginated(options: EventPageOptions): Promise<PaginatedResult<StagepassEvent>> {
    return this.searchEvents({ includePast: options.includePast ?? false }, options);
  }

  async searchEvents(
    filters: EventSearchFilters,
    options: EventPageOptions,
  ): Promise<PaginatedResult<StagepassEvent>> {
    const nowMs = Date.now();
    const includePast = filters.includePast ?? options.includePast ?? false;
    const queryLower = filters.query?.trim().toLowerCase() ?? '';

    const sorted = Array.from(this.events.values())
      .filter((evt) => {
        if (!includePast && evt.dateTime.getTime() <= nowMs) {
          return false;
        }
        if (filters.category && filters.category !== 'all' && evt.category !== filters.category) {
          return false;
        }
        if (filters.startDate && evt.dateTime.getTime() < filters.startDate.getTime()) {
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
        const timeDiff = a.dateTime.getTime() - b.dateTime.getTime();
        return timeDiff !== 0 ? timeDiff : a.id.localeCompare(b.id);
      });

    const cursor = decodeCursor(options.cursor);
    const startIndex = cursor
      ? sorted.findIndex((evt) => {
          const ms = evt.dateTime.getTime();
          return ms > cursor.dateTimeMs || (ms === cursor.dateTimeMs && evt.id > cursor.id);
        })
      : 0;

    if (startIndex === -1) {
      return { items: [], nextCursor: null, hasMore: false };
    }

    const pageSize = Math.max(1, options.pageSize);
    const slice = sorted.slice(startIndex, startIndex + pageSize);
    const hasMore = startIndex + pageSize < sorted.length;
    const last = slice[slice.length - 1];

    return {
      items: slice.map((e) => ({ ...e })),
      nextCursor:
        hasMore && last
          ? encodeCursor({ dateTimeMs: last.dateTime.getTime(), id: last.id })
          : null,
      hasMore,
    };
  }

  async createEvent(input: CreateEventInput): Promise<StagepassEvent> {
    const validated = validateCreateEventInput(input);
    const code = validated.eventCode;

    if (this.codeLocks.has(code)) {
      throw new ConflictError(`Event code "${code}" is already in use.`);
    }

    this.counter += 1;
    const id = `evt-${this.counter}`;
    const now = new Date();
    const record: StagepassEvent = {
      id,
      eventCode: code,
      name: validated.name,
      nameLower: validated.name.toLowerCase(),
      venue: validated.venue,
      venueLower: validated.venue.toLowerCase(),
      category: validated.category,
      description: validated.description,
      dateTime: validated.dateTime,
      ticketPricePaise: validated.ticketPricePaise,
      seatsAvailable: validated.totalSeats,
      totalSeats: validated.totalSeats,
      lastBookingId: null,
      imageUrl: validated.imageUrl ?? CATEGORY_DEFAULT_IMAGES[validated.category],
      createdAt: now,
      updatedAt: now,
    };

    this.codeLocks.set(code, id);
    this.events.set(id, record);
    return { ...record };
  }

  async updateEvent(eventId: string, input: UpdateEventInput): Promise<StagepassEvent> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }

    const validated = validateUpdateEventInput(input);
    const nextCode = validated.eventCode ?? existing.eventCode;

    if (nextCode !== existing.eventCode) {
      if (this.codeLocks.has(nextCode)) {
        throw new ConflictError(`Event code "${nextCode}" is already in use.`);
      }
      this.codeLocks.delete(existing.eventCode);
      this.codeLocks.set(nextCode, eventId);
    }

    const nextName = validated.name ?? existing.name;
    const nextVenue = validated.venue ?? existing.venue;

    const updated: StagepassEvent = {
      ...existing,
      eventCode: nextCode,
      name: nextName,
      nameLower: nextName.toLowerCase(),
      venue: nextVenue,
      venueLower: nextVenue.toLowerCase(),
      category: validated.category ?? existing.category,
      description: validated.description ?? existing.description,
      dateTime: validated.dateTime ?? existing.dateTime,
      ticketPricePaise: validated.ticketPricePaise ?? existing.ticketPricePaise,
      imageUrl: validated.imageUrl ?? existing.imageUrl,
      updatedAt: new Date(),
    };

    this.events.set(eventId, updated);
    return { ...updated };
  }

  async deleteEvent(eventId: string): Promise<void> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }
    this.codeLocks.delete(existing.eventCode);
    this.events.delete(eventId);
  }

  async addSeats(eventId: string, seatsToAdd: number): Promise<StagepassEvent> {
    const validatedSeats = validateSeatAddition(seatsToAdd);
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }
    const updated: StagepassEvent = {
      ...existing,
      seatsAvailable: existing.seatsAvailable + validatedSeats,
      totalSeats: existing.totalSeats + validatedSeats,
      updatedAt: new Date(),
    };
    this.events.set(eventId, updated);
    return { ...updated };
  }

  /**
   * Internal transactional helper used by MockBookingRepository to mirror Firestore runTransaction.
   */
  applySeatDeltaInternal(eventId: string, delta: number, bookingId: string): StagepassEvent {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }
    const nextSeats = existing.seatsAvailable + delta;
    if (nextSeats < 0 || nextSeats > existing.totalSeats) {
      throw new ConflictError('Insufficient seats available for this operation.');
    }
    const updated: StagepassEvent = {
      ...existing,
      seatsAvailable: nextSeats,
      lastBookingId: bookingId,
      updatedAt: new Date(),
    };
    this.events.set(eventId, updated);
    return { ...updated };
  }

  seedDirectEventSync(input: CreateEventInput): StagepassEvent {
    const code = normalizeEventCode(input.eventCode);
    this.counter += 1;
    const id = `evt-${this.counter}`;
    const now = new Date();
    const record: StagepassEvent = {
      id,
      eventCode: code,
      name: input.name.trim(),
      nameLower: input.name.trim().toLowerCase(),
      venue: input.venue.trim(),
      venueLower: input.venue.trim().toLowerCase(),
      category: input.category,
      description: input.description.trim(),
      dateTime: input.dateTime,
      ticketPricePaise: input.ticketPricePaise,
      seatsAvailable: input.totalSeats,
      totalSeats: input.totalSeats,
      lastBookingId: null,
      imageUrl: input.imageUrl ?? CATEGORY_DEFAULT_IMAGES[input.category],
      createdAt: now,
      updatedAt: now,
    };
    this.codeLocks.set(code, id);
    this.events.set(id, record);
    return { ...record };
  }

  async seedDirectEvent(input: CreateEventInput): Promise<StagepassEvent> {
    return this.seedDirectEventSync(input);
  }

  async setEventDateForTest(eventId: string, dateTime: Date): Promise<void> {
    const existing = this.events.get(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }
    this.events.set(eventId, { ...existing, dateTime });
  }
}
