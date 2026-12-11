import { ValidationError } from '../domain/errors.ts';
import {
  EVENT_CATEGORIES,
  type CreateEventInput,
  type EventCategory,
  type EventCursor,
  type UpdateEventInput,
} from '../types/domain.ts';

export const EVENT_CODE_PATTERN = /^[A-Z0-9\-_]+$/;
export const DOC_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export const FIELD_LIMITS = {
  eventCodeMin: 2,
  eventCodeMax: 32,
  nameMin: 2,
  nameMax: 160,
  venueMin: 2,
  venueMax: 160,
  descriptionMax: 1200,
  displayNameMin: 1,
  displayNameMax: 100,
  emailMax: 254,
  imageUrlMax: 300,
  maxSeats: 1_000_000,
  maxTicketsPerBooking: 100_000,
} as const;

export const CATEGORY_DEFAULT_IMAGES: Record<EventCategory, string> = {
  concert: '/src/assets/images/category_concert_live_1796966430253.jpg',
  conference: '/src/assets/images/category_conference_summit_1796966431415.jpg',
  sports: '/src/assets/images/category_sports_stadium_1796966432515.jpg',
  theatre: '/src/assets/images/category_theatre_stage_1796966432239.jpg',
};

export function isValidCategory(value: string): value is EventCategory {
  return (EVENT_CATEGORIES as readonly string[]).includes(value);
}

export function normalizeEventCode(rawCode: string): string {
  const normalized = rawCode.trim().toUpperCase();
  if (
    normalized.length < FIELD_LIMITS.eventCodeMin ||
    normalized.length > FIELD_LIMITS.eventCodeMax ||
    !EVENT_CODE_PATTERN.test(normalized)
  ) {
    throw new ValidationError(
      'Event code must be 2-32 characters using only letters, numbers, hyphens, or underscores.',
    );
  }
  return normalized;
}

export function validateTicketCount(tickets: number, seatsAvailable: number): number {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError('Number of tickets must be a whole number of at least 1.');
  }
  if (tickets > FIELD_LIMITS.maxTicketsPerBooking) {
    throw new ValidationError('Number of tickets exceeds the maximum allowed per booking.');
  }
  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    throw new ValidationError('Event seat availability is invalid.');
  }
  if (tickets > seatsAvailable) {
    throw new ValidationError(
      seatsAvailable === 0
        ? 'This event is sold out.'
        : `Only ${seatsAvailable} seat${seatsAvailable === 1 ? '' : 's'} remaining.`,
    );
  }
  return tickets;
}

export function validateSeatAddition(seats: number): number {
  if (!Number.isInteger(seats) || seats < 1 || seats > FIELD_LIMITS.maxSeats) {
    throw new ValidationError('Seats to add must be a whole number of at least 1.');
  }
  return seats;
}

function validateOptionalImageUrl(raw: string | undefined, fallback?: string): string | undefined {
  if (raw === undefined) {
    return fallback;
  }
  const trimmed = raw.trim();
  if (trimmed === '') {
    return fallback;
  }
  if (trimmed.length > FIELD_LIMITS.imageUrlMax) {
    throw new ValidationError('Image path exceeds maximum length.');
  }
  if (
    !trimmed.startsWith('/') &&
    !trimmed.startsWith('https://') &&
    !trimmed.startsWith('http://')
  ) {
    throw new ValidationError('Image URL must start with https://, http://, or /.');
  }
  return trimmed;
}

export function validateCreateEventInput(input: CreateEventInput): CreateEventInput {
  const eventCode = normalizeEventCode(input.eventCode);
  const name = input.name.trim();
  const venue = input.venue.trim();
  const description = (input.description ?? '').trim();

  if (name.length < FIELD_LIMITS.nameMin || name.length > FIELD_LIMITS.nameMax) {
    throw new ValidationError('Event name must be between 2 and 160 characters.');
  }
  if (venue.length < FIELD_LIMITS.venueMin || venue.length > FIELD_LIMITS.venueMax) {
    throw new ValidationError('Venue must be between 2 and 160 characters.');
  }
  if (!isValidCategory(input.category)) {
    throw new ValidationError('Event category must be concert, conference, sports, or theatre.');
  }
  if (description.length > FIELD_LIMITS.descriptionMax) {
    throw new ValidationError('Description must be 1200 characters or fewer.');
  }
  if (!(input.dateTime instanceof Date) || Number.isNaN(input.dateTime.getTime())) {
    throw new ValidationError('Event date and time must be valid.');
  }
  if (input.dateTime.getTime() <= Date.now()) {
    throw new ValidationError('Event date and time must be in the future.');
  }
  if (!Number.isSafeInteger(input.ticketPricePaise) || input.ticketPricePaise <= 0) {
    throw new ValidationError('Ticket price must be greater than ₹0.00.');
  }
  if (
    !Number.isInteger(input.totalSeats) ||
    input.totalSeats < 1 ||
    input.totalSeats > FIELD_LIMITS.maxSeats
  ) {
    throw new ValidationError('Total seats must be a whole number of at least 1.');
  }

  const imageUrl = validateOptionalImageUrl(
    input.imageUrl,
    CATEGORY_DEFAULT_IMAGES[input.category],
  );

  return {
    eventCode,
    name,
    venue,
    category: input.category,
    description,
    dateTime: input.dateTime,
    ticketPricePaise: input.ticketPricePaise,
    totalSeats: input.totalSeats,
    imageUrl,
  };
}

export function validateUpdateEventInput(input: UpdateEventInput): UpdateEventInput {
  const out: UpdateEventInput = {};

  if (input.eventCode !== undefined) {
    out.eventCode = normalizeEventCode(input.eventCode);
  }
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (name.length < FIELD_LIMITS.nameMin || name.length > FIELD_LIMITS.nameMax) {
      throw new ValidationError('Event name must be between 2 and 160 characters.');
    }
    out.name = name;
  }
  if (input.venue !== undefined) {
    const venue = input.venue.trim();
    if (venue.length < FIELD_LIMITS.venueMin || venue.length > FIELD_LIMITS.venueMax) {
      throw new ValidationError('Venue must be between 2 and 160 characters.');
    }
    out.venue = venue;
  }
  if (input.category !== undefined) {
    if (!isValidCategory(input.category)) {
      throw new ValidationError('Event category must be concert, conference, sports, or theatre.');
    }
    out.category = input.category;
  }
  if (input.description !== undefined) {
    const description = input.description.trim();
    if (description.length > FIELD_LIMITS.descriptionMax) {
      throw new ValidationError('Description must be 1200 characters or fewer.');
    }
    out.description = description;
  }
  if (input.dateTime !== undefined) {
    if (!(input.dateTime instanceof Date) || Number.isNaN(input.dateTime.getTime())) {
      throw new ValidationError('Event date and time must be valid.');
    }
    if (input.dateTime.getTime() <= Date.now()) {
      throw new ValidationError('Event date and time must be in the future.');
    }
    out.dateTime = input.dateTime;
  }
  if (input.ticketPricePaise !== undefined) {
    if (!Number.isSafeInteger(input.ticketPricePaise) || input.ticketPricePaise <= 0) {
      throw new ValidationError('Ticket price must be greater than ₹0.00.');
    }
    out.ticketPricePaise = input.ticketPricePaise;
  }
  if (input.imageUrl !== undefined) {
    const validatedUrl = validateOptionalImageUrl(input.imageUrl);
    if (validatedUrl !== undefined) {
      out.imageUrl = validatedUrl;
    }
  }

  return out;
}

export function encodeCursor(cursor: EventCursor): string {
  const json = JSON.stringify(cursor);
  if (typeof globalThis.btoa === 'function') {
    return globalThis.btoa(json);
  }
  return Buffer.from(json, 'utf8').toString('base64');
}

export function decodeCursor(raw: string | null | undefined): EventCursor | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  try {
    const json =
      typeof globalThis.atob === 'function'
        ? globalThis.atob(raw)
        : Buffer.from(raw, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as Partial<EventCursor>;
    if (
      typeof parsed.dateTimeMs === 'number' &&
      Number.isFinite(parsed.dateTimeMs) &&
      typeof parsed.id === 'string' &&
      DOC_ID_PATTERN.test(parsed.id)
    ) {
      return { dateTimeMs: parsed.dateTimeMs, id: parsed.id };
    }
    return null;
  } catch {
    return null;
  }
}
