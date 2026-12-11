export type UserRole = 'user' | 'admin';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export const EVENT_CATEGORIES: readonly EventCategory[] = [
  'concert',
  'conference',
  'sports',
  'theatre',
] as const;

export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface StagepassEvent {
  id: string;
  eventCode: string;
  name: string;
  nameLower: string;
  venue: string;
  venueLower: string;
  category: EventCategory;
  description: string;
  dateTime: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
  totalSeats: number;
  lastBookingId: string | null;
  imageUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Booking {
  id: string;
  userId: string;
  userEmail: string;
  eventId: string;
  eventCode: string;
  eventName: string;
  venue: string;
  eventDateTime: Date;
  tickets: number;
  unitPricePaise: number;
  totalPricePaise: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  dateTime: Date;
  ticketPricePaise: number;
  totalSeats: number;
  imageUrl?: string;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  description?: string;
  dateTime?: Date;
  ticketPricePaise?: number;
  imageUrl?: string;
}

export interface EventSearchFilters {
  query?: string;
  category?: EventCategory | 'all';
  startDate?: Date | null;
  endDate?: Date | null;
  minPricePaise?: number | null;
  maxPricePaise?: number | null;
  includePast?: boolean;
}

export interface EventCursor {
  dateTimeMs: number;
  id: string;
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
