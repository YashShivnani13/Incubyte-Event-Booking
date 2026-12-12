import { ValidationError } from './errors.ts';
import {
  DEFAULT_CATEGORY_IMAGES,
  TICKET_TIER_MULTIPLIERS,
  type BookingRecord,
  type CreateEventInput,
  type EventCategory,
  type TicketTier,
  type UpdateEventInput,
} from './types.ts';

const VALID_CATEGORIES: readonly EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

export function validateDisplayName(displayName: string): string {
  const clean = displayName.trim();
  if (!clean) {
    throw new ValidationError('Full name is required.', 'NAME_REQUIRED');
  }
  if (clean.length < 2 || clean.length > 100) {
    throw new ValidationError('Full name must be between 2 and 100 characters.', 'NAME_INVALID');
  }
  return clean;
}

export function validateEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  if (!clean) {
    throw new ValidationError('Email address is required.', 'EMAIL_REQUIRED');
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean) || clean.length > 160) {
    throw new ValidationError('Please enter a valid email address.', 'INVALID_EMAIL');
  }
  return clean;
}

export function validateRegistrationPassword(password: string): string {
  if (!password) {
    throw new ValidationError('Password is required.', 'PASSWORD_REQUIRED');
  }
  if (password.length < 6 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    throw new ValidationError(
      'Password must be at least 6 characters and include letters and numbers.',
      'WEAK_PASSWORD',
    );
  }
  return password;
}

export function normalizeEventCode(rawCode: string): string {
  const normalized = rawCode.trim().toUpperCase();
  if (normalized.length < 2 || normalized.length > 32 || !/^[A-Z0-9-]+$/.test(normalized)) {
    throw new ValidationError(
      'Event code must be 2–32 characters using letters, numbers, or hyphens.',
      'EVENT_CODE_INVALID',
    );
  }
  return normalized;
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0 || rupees > 1_000_000) {
    throw new ValidationError('Ticket price must be a non-negative INR amount.', 'PRICE_INVALID');
  }
  return Math.round(rupees * 100);
}

export function validateCategory(category: string): EventCategory {
  if (!VALID_CATEGORIES.includes(category as EventCategory)) {
    throw new ValidationError('Please select a valid event category.', 'CATEGORY_INVALID');
  }
  return category as EventCategory;
}

export function validateIsoDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (!iso || Number.isNaN(parsed.getTime())) {
    throw new ValidationError('Please provide a valid date and time.', 'DATE_INVALID');
  }
  return parsed.toISOString();
}

export function resolveEventImageUrl(category: EventCategory, imageUrl?: string): string {
  const trimmed = (imageUrl ?? '').trim();
  if (!trimmed) {
    return DEFAULT_CATEGORY_IMAGES[category];
  }
  if (/^(https?:\/\/|\/src\/assets\/images\/)/.test(trimmed)) {
    return trimmed;
  }
  throw new ValidationError('Image URL must start with https:// or http://.', 'IMAGE_URL_INVALID');
}

export function validateEventInput(input: CreateEventInput): Required<CreateEventInput> {
  const eventCode = normalizeEventCode(input.eventCode);
  const title = input.title.trim();
  if (title.length < 2 || title.length > 120) {
    throw new ValidationError('Event title must be between 2 and 120 characters.', 'TITLE_INVALID');
  }

  const venue = input.venue.trim();
  if (venue.length < 2 || venue.length > 140) {
    throw new ValidationError('Venue must be between 2 and 140 characters.', 'VENUE_INVALID');
  }

  const category = validateCategory(input.category);
  const description = input.description.trim();
  if (description.length < 4 || description.length > 1000) {
    throw new ValidationError(
      'Description must be between 4 and 1000 characters.',
      'DESCRIPTION_INVALID',
    );
  }

  const dateTimeIso = validateIsoDateTime(input.dateTimeIso);

  if (!Number.isInteger(input.ticketPricePaise) || input.ticketPricePaise < 0) {
    throw new ValidationError('Ticket price must be a valid non-negative integer in paise.', 'PRICE_INVALID');
  }

  if (!Number.isInteger(input.totalSeats) || input.totalSeats < 1 || input.totalSeats > 100_000) {
    throw new ValidationError('Total seats must be a whole number of at least 1.', 'SEATS_INVALID');
  }

  const imageUrl = resolveEventImageUrl(category, input.imageUrl);

  return {
    eventCode,
    title,
    venue,
    category,
    description,
    imageUrl,
    dateTimeIso,
    ticketPricePaise: input.ticketPricePaise,
    totalSeats: input.totalSeats,
  };
}

export function validateEventPatchInput(
  patch: UpdateEventInput,
  fallbackCategory: EventCategory,
): UpdateEventInput {
  const next: UpdateEventInput = {};

  if (patch.eventCode !== undefined) {
    next.eventCode = normalizeEventCode(patch.eventCode);
  }
  if (patch.title !== undefined) {
    const cleanTitle = patch.title.trim();
    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      throw new ValidationError('Event title must be between 2 and 120 characters.', 'TITLE_INVALID');
    }
    next.title = cleanTitle;
  }
  if (patch.venue !== undefined) {
    const cleanVenue = patch.venue.trim();
    if (cleanVenue.length < 2 || cleanVenue.length > 140) {
      throw new ValidationError('Venue must be between 2 and 140 characters.', 'VENUE_INVALID');
    }
    next.venue = cleanVenue;
  }
  const activeCategory =
    patch.category !== undefined ? validateCategory(patch.category) : fallbackCategory;
  if (patch.category !== undefined) {
    next.category = activeCategory;
  }
  if (patch.description !== undefined) {
    const cleanDesc = patch.description.trim();
    if (cleanDesc.length < 4 || cleanDesc.length > 1000) {
      throw new ValidationError(
        'Description must be between 4 and 1000 characters.',
        'DESCRIPTION_INVALID',
      );
    }
    next.description = cleanDesc;
  }
  if (patch.dateTimeIso !== undefined) {
    next.dateTimeIso = validateIsoDateTime(patch.dateTimeIso);
  }
  if (patch.ticketPricePaise !== undefined) {
    if (!Number.isInteger(patch.ticketPricePaise) || patch.ticketPricePaise < 0) {
      throw new ValidationError(
        'Ticket price must be a valid non-negative integer in paise.',
        'PRICE_INVALID',
      );
    }
    next.ticketPricePaise = patch.ticketPricePaise;
  }
  if (patch.imageUrl !== undefined) {
    next.imageUrl = resolveEventImageUrl(activeCategory, patch.imageUrl);
  }

  return next;
}

export function validateTicketCount(tickets: number, seatsAvailable: number): number {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError('Ticket count must be a whole number of at least 1.', 'TICKET_COUNT_INVALID');
  }
  if (tickets > seatsAvailable) {
    throw new ValidationError('Requested tickets exceed available seats.', 'INSUFFICIENT_SEATS');
  }
  return tickets;
}

const VALID_TIERS: readonly TicketTier[] = ['silver', 'gold', 'vip'];

export function validateTicketTier(rawTier: unknown): TicketTier {
  if (rawTier === undefined || rawTier === null || rawTier === '') {
    return 'silver';
  }
  if (typeof rawTier !== 'string' || !VALID_TIERS.includes(rawTier as TicketTier)) {
    throw new ValidationError('Please select a valid ticket tier.', 'TIER_INVALID');
  }
  return rawTier as TicketTier;
}

export interface TicketBillBreakdown {
  tier: TicketTier;
  unitPricePaise: number;
  tickets: number;
  subtotalPaise: number;
  convenienceFeePaise: number;
  totalPricePaise: number;
}

export function calculateTicketBill(
  basePricePaise: number,
  tier: TicketTier,
  tickets: number,
): TicketBillBreakdown {
  const safeBase = Number.isFinite(basePricePaise) && basePricePaise >= 0 ? basePricePaise : 0;
  const safeTickets = Number.isInteger(tickets) && tickets > 0 ? tickets : 1;
  const unitPricePaise = Math.round(safeBase * TICKET_TIER_MULTIPLIERS[tier]);
  const subtotalPaise = unitPricePaise * safeTickets;
  const convenienceFeePaise = 0;
  return {
    tier,
    unitPricePaise,
    tickets: safeTickets,
    subtotalPaise,
    convenienceFeePaise,
    totalPricePaise: subtotalPaise + convenienceFeePaise,
  };
}

export function buildEntryQrPayload(
  booking: Pick<BookingRecord, 'id' | 'eventCode' | 'tickets' | 'userEmail'> & { tier?: TicketTier },
): string {
  const tierCode = (booking.tier ?? 'silver').toUpperCase();
  return `STAGEPASS|${booking.id}|${booking.eventCode}|${tierCode}|TIX:${booking.tickets}|${booking.userEmail}`;
}
