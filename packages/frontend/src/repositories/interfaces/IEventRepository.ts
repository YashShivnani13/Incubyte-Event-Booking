import type {
  CreateEventInput,
  EventSearchFilters,
  PaginatedResult,
  StagepassEvent,
  UpdateEventInput,
} from '@stagepass/shared';

export interface EventPageOptions {
  pageSize: number;
  cursor?: string | null;
  includePast?: boolean;
}

export interface IEventReadRepository {
  getById(eventId: string): Promise<StagepassEvent | null>;
  listUpcomingPaginated(options: EventPageOptions): Promise<PaginatedResult<StagepassEvent>>;
  searchEvents(
    filters: EventSearchFilters,
    options: EventPageOptions,
  ): Promise<PaginatedResult<StagepassEvent>>;
}

export interface IEventWriteRepository {
  createEvent(input: CreateEventInput): Promise<StagepassEvent>;
  updateEvent(eventId: string, input: UpdateEventInput): Promise<StagepassEvent>;
  deleteEvent(eventId: string): Promise<void>;
  addSeats(eventId: string, seatsToAdd: number): Promise<StagepassEvent>;
}
