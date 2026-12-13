import { ForbiddenError, NotFoundError } from '../../shared/errors.ts';
import type {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  PublicUser,
  UpdateEventInput,
} from '../../shared/types.ts';
import {
  filterUpcomingEvents,
  validateEventInput,
  validateEventPatchInput,
} from '../../shared/validators.ts';
import type { IEventStore, IUserStore } from '../repositories/interfaces.ts';

export class EventService {
  private readonly eventStore: IEventStore;
  private readonly userStore: IUserStore;

  constructor(eventStore: IEventStore, userStore: IUserStore, _reserved?: unknown) {
    this.eventStore = eventStore;
    this.userStore = userStore;
  }

  private async assertAdmin(actorUid: string, preloadedActor?: PublicUser): Promise<void> {
    if (preloadedActor && preloadedActor.uid === actorUid) {
      if (preloadedActor.role !== 'admin') {
        throw new ForbiddenError('Administrator access is required.', 'FORBIDDEN');
      }
      return;
    }
    const user = await this.userStore.getUserById(actorUid);
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Administrator access is required.', 'FORBIDDEN');
    }
  }

  async listUpcomingEvents(filters: EventSearchFilters): Promise<EventRecord[]> {
    const all = await this.eventStore.listUpcomingEvents(new Date().toISOString());
    return filterUpcomingEvents(all, filters);
  }

  async listAllEventsForAdmin(actorUid: string, preloadedActor?: PublicUser): Promise<EventRecord[]> {
    await this.assertAdmin(actorUid, preloadedActor);
    return this.eventStore.listEvents();
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    return this.eventStore.getEventById(eventId);
  }

  async createEvent(
    actorUid: string,
    rawInput: CreateEventInput,
    preloadedActor?: PublicUser,
  ): Promise<EventRecord> {
    await this.assertAdmin(actorUid, preloadedActor);
    const validated = validateEventInput(rawInput);
    return this.eventStore.createEvent(actorUid, validated);
  }

  async updateEvent(
    actorUid: string,
    eventId: string,
    rawPatch: UpdateEventInput,
    preloadedActor?: PublicUser,
  ): Promise<EventRecord> {
    await this.assertAdmin(actorUid, preloadedActor);
    const existing = await this.eventStore.getEventById(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const patch = validateEventPatchInput(rawPatch, existing.category);
    return this.eventStore.updateEvent(eventId, patch);
  }

  async adjustSeats(
    actorUid: string,
    eventId: string,
    delta: number,
    preloadedActor?: PublicUser,
  ): Promise<EventRecord> {
    await this.assertAdmin(actorUid, preloadedActor);
    return this.eventStore.adjustSeats(eventId, delta);
  }

  async deleteEvent(
    actorUid: string,
    eventId: string,
    preloadedActor?: PublicUser,
  ): Promise<void> {
    await this.assertAdmin(actorUid, preloadedActor);
    await this.eventStore.deleteEvent(eventId);
  }
}
