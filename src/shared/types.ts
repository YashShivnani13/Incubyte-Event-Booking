export type UserRole = 'user' | 'admin';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export type BookingStatus = 'confirmed' | 'cancelled';

export type TicketTier = 'silver' | 'gold' | 'vip';

export const TICKET_TIER_MULTIPLIERS: Record<TicketTier, number> = {
  silver: 1,
  gold: 1.5,
  vip: 2.2,
};

export interface PublicUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface StoredUserRecord extends PublicUser {
  passwordHash: string;
}

export interface EventRecord {
  id: string;
  eventCode: string;
  title: string;
  venue: string;
  category: EventCategory;
  description: string;
  imageUrl: string;
  dateTimeIso: string;
  ticketPricePaise: number;
  totalSeats: number;
  seatsAvailable: number;
  createdBy: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CreateEventInput {
  eventCode: string;
  title: string;
  venue: string;
  category: EventCategory;
  description: string;
  imageUrl?: string;
  dateTimeIso: string;
  ticketPricePaise: number;
  totalSeats: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  title?: string;
  venue?: string;
  category?: EventCategory;
  description?: string;
  imageUrl?: string;
  dateTimeIso?: string;
  ticketPricePaise?: number;
}

export interface EventSearchFilters {
  query?: string;
  category?: EventCategory | 'all';
  dateFromIso?: string;
  dateToIso?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
}

export interface BookingRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  eventId: string;
  eventCode: string;
  eventTitle: string;
  eventVenue: string;
  eventCategory: EventCategory;
  eventDateTimeIso: string;
  tickets: number;
  tier?: TicketTier;
  unitPricePaise: number;
  subtotalPaise?: number;
  convenienceFeePaise?: number;
  totalPricePaise: number;
  entryQrPayload?: string;
  status: BookingStatus;
  createdAtIso: string;
  cancelledAtIso: string | null;
}

export interface AdminDashboardOverview {
  stats: {
    totalEvents: number;
    upcomingEvents: number;
    totalBookings: number;
    confirmedBookings: number;
    ticketsSold: number;
    confirmedRevenuePaise: number;
  };
  events: EventRecord[];
  bookings: BookingRecord[];
}

export const DEFAULT_CATEGORY_IMAGES: Record<EventCategory, string> = {
  concert: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
  conference: '/src/assets/images/conference_bengaluru_hall_1797074064900.jpg',
  sports: '/src/assets/images/stadium_delhi_match_1797074065263.jpg',
  theatre: '/src/assets/images/theatre_prithvi_stage_1797074064723.jpg',
};

