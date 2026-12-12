import { ForbiddenError, NotFoundError } from '../../shared/errors.ts';
import type {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  UpdateEventInput,
} from '../../shared/types.ts';
import { validateEventInput, validateEventPatchInput } from '../../shared/validators.ts';
import type { IEventStore, IUserStore } from '../repositories/interfaces.ts';

export class EventService {
  constructor(
    private readonly eventStore: IEventStore,
    private readonly userStore: IUserStore,
    private readonly _reserved?: unknown,
  ) {}

  private async assertAdmin(actorUid: string): Promise<void> {
    const user = await this.userStore.getUserById(actorUid);
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Administrator access is required.', 'FORBIDDEN');
    }
  }

  async listUpcomingEvents(filters: EventSearchFilters): Promise<EventRecord[]> {
    const nowMs = Date.now();
    const all = await this.eventStore.listEvents();
    const q = (filters.query ?? '').trim().toLowerCase();
    const fromMs = filters.dateFromIso ? new Date(filters.dateFromIso).getTime() : null;
    const toMs = filters.dateToIso ? new Date(filters.dateToIso).getTime() : null;

    return all.filter((evt) => {
      const evtMs = new Date(evt.dateTimeIso).getTime();
      if (evtMs <= nowMs) {
        return false;
      }
      if (filters.category && filters.category !== 'all' && evt.category !== filters.category) {
        return false;
      }
      if (q) {
        const hay = `${evt.title} ${evt.venue} ${evt.eventCode} ${evt.description}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      if (fromMs !== null && !Number.isNaN(fromMs) && evtMs < fromMs) {
        return false;
      }
      if (toMs !== null && !Number.isNaN(toMs)) {
        // Include entire end date when passed as YYYY-MM-DD
        const inclusiveEndMs = toMs + 86_400_000 - 1;
        if (evtMs > inclusiveEndMs) {
          return false;
        }
      }
      if (
        typeof filters.minPricePaise === 'number' &&
        evt.ticketPricePaise < filters.minPricePaise
      ) {
        return false;
      }
      if (
        typeof filters.maxPricePaise === 'number' &&
        evt.ticketPricePaise > filters.maxPricePaise
      ) {
        return false;
      }
      return true;
    });
  }

  async listAllEventsForAdmin(actorUid: string): Promise<EventRecord[]> {
    await this.assertAdmin(actorUid);
    return this.eventStore.listEvents();
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    return this.eventStore.getEventById(eventId);
  }

  async createEvent(actorUid: string, rawInput: CreateEventInput): Promise<EventRecord> {
    await this.assertAdmin(actorUid);
    const validated = validateEventInput(rawInput);
    return this.eventStore.createEvent(actorUid, validated);
  }

  async updateEvent(
    actorUid: string,
    eventId: string,
    rawPatch: UpdateEventInput,
  ): Promise<EventRecord> {
    await this.assertAdmin(actorUid);
    const existing = await this.eventStore.getEventById(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const patch = validateEventPatchInput(rawPatch, existing.category);
    return this.eventStore.updateEvent(eventId, patch);
  }

  async adjustSeats(actorUid: string, eventId: string, delta: number): Promise<EventRecord> {
    await this.assertAdmin(actorUid);
    return this.eventStore.adjustSeats(eventId, delta);
  }

  async deleteEvent(actorUid: string, eventId: string): Promise<void> {
    await this.assertAdmin(actorUid);
    await this.eventStore.deleteEvent(eventId);
  }
}
