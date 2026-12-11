import {
  ConflictError,
  ForbiddenError,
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
} from '../repositories/interfaces/IEventRepository.ts';
import type { IUserRepository } from '../repositories/interfaces/IUserRepository.ts';

export interface EventBookingLookup {
  hasConfirmedBookingsForEvent(eventId: string): Promise<boolean>;
}

export class EventService {
  constructor(
    private readonly eventReadRepo: IEventReadRepository,
    private readonly eventWriteRepo: IEventWriteRepository,
    private readonly userRepo: IUserRepository,
    private readonly bookingLookup?: EventBookingLookup,
  ) {}

  async getEventById(eventId: string): Promise<StagepassEvent | null> {
    return this.eventReadRepo.getById(eventId);
  }

  async listUpcomingEvents(options: EventPageOptions): Promise<PaginatedResult<StagepassEvent>> {
    return this.eventReadRepo.listUpcomingPaginated(options);
  }

  async searchEvents(
    filters: EventSearchFilters,
    options: EventPageOptions,
  ): Promise<PaginatedResult<StagepassEvent>> {
    return this.eventReadRepo.searchEvents(filters, options);
  }

  async createEvent(callerUid: string, input: CreateEventInput): Promise<StagepassEvent> {
    await this.assertAdmin(callerUid);
    const validated = validateCreateEventInput(input);
    return this.eventWriteRepo.createEvent(validated);
  }

  async updateEvent(
    callerUid: string,
    eventId: string,
    input: UpdateEventInput,
  ): Promise<StagepassEvent> {
    await this.assertAdmin(callerUid);
    const validated = validateUpdateEventInput(input);
    return this.eventWriteRepo.updateEvent(eventId, validated);
  }

  async deleteEvent(callerUid: string, eventId: string): Promise<void> {
    await this.assertAdmin(callerUid);
    if (this.bookingLookup) {
      const hasConfirmed = await this.bookingLookup.hasConfirmedBookingsForEvent(eventId);
      if (hasConfirmed) {
        throw new ConflictError(
          'Cannot delete this event because confirmed bookings exist.',
        );
      }
    }
    await this.eventWriteRepo.deleteEvent(eventId);
  }

  async addSeats(callerUid: string, eventId: string, seatsToAdd: number): Promise<StagepassEvent> {
    await this.assertAdmin(callerUid);
    const validSeats = validateSeatAddition(seatsToAdd);
    return this.eventWriteRepo.addSeats(eventId, validSeats);
  }

  private async assertAdmin(uid: string): Promise<void> {
    const isAdmin = await this.userRepo.isAdmin(uid);
    if (!isAdmin) {
      throw new ForbiddenError('Administrator privileges are required for this action.');
    }
  }
}
