import { ValidationError } from './errors.ts';
import {
  DEFAULT_CATEGORY_IMAGES,
  TICKET_TIER_MULTIPLIERS,
  type BookingRecord,
  type CreateEventInput,
  type EventCategory,
  type EventRecord,
  type EventSearchFilters,
  type EventTicketTier,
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

export function validateGoogleMapsUrl(rawUrl?: string): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.length > 500) {
    throw new ValidationError('Google Maps link must be 500 characters or fewer.', 'MAPS_URL_INVALID');
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Invalid protocol');
    }
    if (!parsed.hostname) {
      throw new Error('Missing host');
    }
    return parsed.toString();
  } catch {
    throw new ValidationError(
      'Google Maps link must be a valid https:// or http:// URL.',
      'MAPS_URL_INVALID',
    );
  }
}

export function buildDefaultTicketTiers(basePricePaise: number): EventTicketTier[] {
  const safeBase = Number.isInteger(basePricePaise) && basePricePaise >= 0 ? basePricePaise : 0;
  return [
    {
      id: 'silver',
      name: 'Silver Standard',
      pricePaise: Math.round(safeBase * TICKET_TIER_MULTIPLIERS.silver),
    },
    {
      id: 'gold',
      name: 'Gold Prime',
      pricePaise: Math.round(safeBase * TICKET_TIER_MULTIPLIERS.gold),
    },
    {
      id: 'vip',
      name: 'VIP Lounge',
      pricePaise: Math.round(safeBase * TICKET_TIER_MULTIPLIERS.vip),
    },
  ];
}

function slugifyTierId(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'tier';
}

export function validateTicketTiers(
  rawTiers: unknown,
  fallbackBasePricePaise: number,
): EventTicketTier[] {
  if (rawTiers === undefined || rawTiers === null) {
    return buildDefaultTicketTiers(fallbackBasePricePaise);
  }
  if (!Array.isArray(rawTiers) || rawTiers.length < 1 || rawTiers.length > 6) {
    throw new ValidationError(
      'Please define between 1 and 6 ticket tiers.',
      'TIERS_INVALID',
    );
  }

  const seenIds = new Set<string>();
  const normalized: EventTicketTier[] = [];

  for (const item of rawTiers) {
    if (!item || typeof item !== 'object') {
      throw new ValidationError('Each ticket tier must have a name and price.', 'TIERS_INVALID');
    }
    const rawObj = item as Record<string, unknown>;
    const name = typeof rawObj.name === 'string' ? rawObj.name.trim() : '';
    if (name.length < 2 || name.length > 60) {
      throw new ValidationError(
        'Each ticket tier name must be between 2 and 60 characters.',
        'TIER_NAME_INVALID',
      );
    }
    const pricePaise = Number(rawObj.pricePaise);
    if (!Number.isInteger(pricePaise) || pricePaise < 0 || pricePaise > 100_000_000) {
      throw new ValidationError(
        'Each ticket tier price must be a valid non-negative INR amount.',
        'PRICE_INVALID',
      );
    }
    const description =
      typeof rawObj.description === 'string' ? rawObj.description.trim().slice(0, 160) : '';

    const rawId = typeof rawObj.id === 'string' && rawObj.id.trim() ? rawObj.id : name;
    const baseId = slugifyTierId(rawId);
    let candidateId = baseId;
    let suffix = 2;
    while (seenIds.has(candidateId)) {
      candidateId = `${baseId}-${suffix}`;
      suffix += 1;
    }
    seenIds.add(candidateId);

    normalized.push({
      id: candidateId,
      name,
      pricePaise,
      ...(description ? { description } : {}),
    });
  }

  return normalized;
}

export function resolveEventTicketTiers(
  event: Pick<EventRecord, 'ticketPricePaise' | 'ticketTiers'>,
): EventTicketTier[] {
  if (Array.isArray(event.ticketTiers) && event.ticketTiers.length > 0) {
    return event.ticketTiers;
  }
  return buildDefaultTicketTiers(event.ticketPricePaise);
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

  const googleMapsUrl = validateGoogleMapsUrl(input.googleMapsUrl);
  const category = validateCategory(input.category);
  const description = input.description.trim();
  if (description.length < 4 || description.length > 1000) {
    throw new ValidationError(
      'Description must be between 4 and 1000 characters.',
      'DESCRIPTION_INVALID',
    );
  }

  const dateTimeIso = validateIsoDateTime(input.dateTimeIso);

  const hasCustomTiers = Array.isArray(input.ticketTiers) && input.ticketTiers.length > 0;
  let ticketPricePaise = input.ticketPricePaise;
  if (!hasCustomTiers) {
    if (!Number.isInteger(ticketPricePaise) || ticketPricePaise < 0) {
      throw new ValidationError(
        'Ticket price must be a valid non-negative integer in paise.',
        'PRICE_INVALID',
      );
    }
  } else if (!Number.isInteger(ticketPricePaise) || ticketPricePaise < 0) {
    ticketPricePaise = 0;
  }

  const ticketTiers = validateTicketTiers(input.ticketTiers, ticketPricePaise);
  if (hasCustomTiers) {
    ticketPricePaise = Math.min(...ticketTiers.map((tier) => tier.pricePaise));
  }

  if (!Number.isInteger(input.totalSeats) || input.totalSeats < 1 || input.totalSeats > 100_000) {
    throw new ValidationError('Total seats must be a whole number of at least 1.', 'SEATS_INVALID');
  }

  const imageUrl = resolveEventImageUrl(category, input.imageUrl);
  const stageLineup = (input.stageLineup ?? '').trim().slice(0, 600);
  const venueAbout = (input.venueAbout ?? '').trim().slice(0, 600);

  return {
    eventCode,
    title,
    venue,
    googleMapsUrl,
    stageLineup,
    venueAbout,
    category,
    description,
    imageUrl,
    dateTimeIso,
    ticketPricePaise,
    ticketTiers,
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
  if (patch.googleMapsUrl !== undefined) {
    next.googleMapsUrl = validateGoogleMapsUrl(patch.googleMapsUrl);
  }
  if (patch.stageLineup !== undefined) {
    next.stageLineup = patch.stageLineup.trim().slice(0, 600);
  }
  if (patch.venueAbout !== undefined) {
    next.venueAbout = patch.venueAbout.trim().slice(0, 600);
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
  if (patch.ticketTiers !== undefined) {
    const fallbackBase =
      typeof patch.ticketPricePaise === 'number' && Number.isInteger(patch.ticketPricePaise)
        ? patch.ticketPricePaise
        : 0;
    const validTiers = validateTicketTiers(patch.ticketTiers, fallbackBase);
    next.ticketTiers = validTiers;
    next.ticketPricePaise = Math.min(...validTiers.map((tier) => tier.pricePaise));
  } else if (patch.ticketPricePaise !== undefined) {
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

const VALID_TIERS: readonly ('silver' | 'gold' | 'vip')[] = ['silver', 'gold', 'vip'];

export function validateTicketTier(rawTier: unknown): TicketTier {
  if (rawTier === undefined || rawTier === null || rawTier === '') {
    return 'silver';
  }
  if (typeof rawTier !== 'string') {
    throw new ValidationError('Please select a valid ticket tier.', 'TIER_INVALID');
  }
  const clean = rawTier.trim();
  if (!clean || clean.length > 64) {
    throw new ValidationError('Please select a valid ticket tier.', 'TIER_INVALID');
  }
  return clean;
}

export interface TicketBillBreakdown {
  tier: TicketTier;
  tierName: string;
  unitPricePaise: number;
  tickets: number;
  subtotalPaise: number;
  convenienceFeePaise: number;
  totalPricePaise: number;
}

export function calculateTicketBill(
  basePricePaise: number,
  tier: 'silver' | 'gold' | 'vip',
  tickets: number,
): TicketBillBreakdown {
  const safeBase = Number.isFinite(basePricePaise) && basePricePaise >= 0 ? basePricePaise : 0;
  const safeTickets = Number.isInteger(tickets) && tickets > 0 ? tickets : 1;
  const multiplier = TICKET_TIER_MULTIPLIERS[tier] ?? 1;
  const unitPricePaise = Math.round(safeBase * multiplier);
  const subtotalPaise = unitPricePaise * safeTickets;
  const convenienceFeePaise = 0;
  const defaultNames = {
    silver: 'Silver Standard',
    gold: 'Gold Prime',
    vip: 'VIP Lounge',
  };
  return {
    tier,
    tierName: defaultNames[tier],
    unitPricePaise,
    tickets: safeTickets,
    subtotalPaise,
    convenienceFeePaise,
    totalPricePaise: subtotalPaise + convenienceFeePaise,
  };
}

export function calculateEventTierBill(
  event: Pick<EventRecord, 'ticketPricePaise' | 'ticketTiers'>,
  tierIdRaw: unknown,
  tickets: number,
): TicketBillBreakdown {
  const safeTickets = Number.isInteger(tickets) && tickets > 0 ? tickets : 1;
  const tiers = resolveEventTicketTiers(event);
  const requested =
    typeof tierIdRaw === 'string' && tierIdRaw.trim() !== '' ? tierIdRaw.trim() : tiers[0]!.id;

  const matched =
    tiers.find(
      (t) =>
        t.id.toLowerCase() === requested.toLowerCase() ||
        t.name.toLowerCase() === requested.toLowerCase(),
    ) ??
    (!Array.isArray(event.ticketTiers) || event.ticketTiers.length === 0
      ? null
      : undefined);

  if (matched) {
    const subtotalPaise = matched.pricePaise * safeTickets;
    return {
      tier: matched.id,
      tierName: matched.name,
      unitPricePaise: matched.pricePaise,
      tickets: safeTickets,
      subtotalPaise,
      convenienceFeePaise: 0,
      totalPricePaise: subtotalPaise,
    };
  }

  if (
    (!Array.isArray(event.ticketTiers) || event.ticketTiers.length === 0) &&
    VALID_TIERS.includes(requested as 'silver' | 'gold' | 'vip')
  ) {
    return calculateTicketBill(
      event.ticketPricePaise,
      requested as 'silver' | 'gold' | 'vip',
      safeTickets,
    );
  }

  throw new ValidationError('Please select a valid ticket tier.', 'TIER_INVALID');
}

export function buildEntryQrPayload(
  booking: Pick<BookingRecord, 'id' | 'eventCode' | 'tickets' | 'userEmail'> & {
    tier?: TicketTier;
  },
): string {
  const tierCode = (booking.tier ?? 'silver').toUpperCase();
  return `STAGEPASS|${booking.id}|${booking.eventCode}|${tierCode}|TIX:${booking.tickets}|${booking.userEmail}`;
}

export type ParsedEntryQr =
  | {
      kind: 'qr';
      bookingId: string;
      eventCode: string;
      tierCode: string;
      email: string;
    }
  | {
      kind: 'booking_id';
      bookingId: string;
    }
  | {
      kind: 'pass_code';
      shortId: string;
    }
  | {
      kind: 'invalid';
    };

export function parseEntryQrPayload(rawPayload: string): ParsedEntryQr {
  const trimmed = rawPayload.trim();
  if (!trimmed) {
    return { kind: 'invalid' };
  }

  if (trimmed.startsWith('STAGEPASS|')) {
    const parts = trimmed.split('|');
    if (parts.length >= 6 && parts[1]) {
      return {
        kind: 'qr',
        bookingId: parts[1].trim(),
        eventCode: (parts[2] ?? '').trim().toUpperCase(),
        tierCode: (parts[3] ?? '').trim().toUpperCase(),
        email: (parts[5] ?? '').trim().toLowerCase(),
      };
    }
    return { kind: 'invalid' };
  }

  if (/^PASS-[A-Z0-9]{4,16}$/i.test(trimmed)) {
    return {
      kind: 'pass_code',
      shortId: trimmed.slice(5).toLowerCase(),
    };
  }

  if (/^bkg_[a-z0-9-]+$/i.test(trimmed)) {
    return {
      kind: 'booking_id',
      bookingId: trimmed,
    };
  }

  return { kind: 'invalid' };
}

export function buildShortPassCode(bookingId: string): string {
  return bookingId.replace(/^bkg_/, '').slice(0, 8).toLowerCase();
}

export function filterUpcomingEvents(
  events: readonly EventRecord[],
  filters: EventSearchFilters,
  nowMs: number = Date.now(),
): EventRecord[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const fromMs = filters.dateFromIso ? new Date(filters.dateFromIso).getTime() : null;
  const toMs = filters.dateToIso ? new Date(filters.dateToIso).getTime() : null;

  return events.filter((evt) => {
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
    if (typeof filters.minPricePaise === 'number' && evt.ticketPricePaise < filters.minPricePaise) {
      return false;
    }
    if (typeof filters.maxPricePaise === 'number' && evt.ticketPricePaise > filters.maxPricePaise) {
      return false;
    }
    return true;
  });
}

