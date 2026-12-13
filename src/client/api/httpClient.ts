import type {
  AdminDashboardOverview,
  AdminOverviewQueryOptions,
  BookingRecord,
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  PublicUser,
  QrVerificationResult,
  TicketTier,
  UpdateEventInput,
} from '../../shared/types.ts';
import { ApiCache } from './apiCache.ts';
import { ApiRequestError, type IApiClient } from './types.ts';

const TOKEN_STORAGE_KEY = 'stagepass_session_token';

const CACHE_TTL = {
  AUTH_ME_MS: 30_000,
  EVENTS_LIST_MS: 30_000,
  EVENT_ITEM_MS: 30_000,
  MY_BOOKINGS_MS: 20_000,
  EVENT_BOOKINGS_MS: 15_000,
  ADMIN_OVERVIEW_MS: 15_000,
} as const;

function readStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = readStoredToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiRequestError(
      503,
      'API_UNAVAILABLE',
      'Unable to reach the backend API server.',
    );
  }

  let payload: Record<string, unknown> = {};
  let parsedValidJson = false;
  if (typeof res.text === 'function') {
    const text = await res.text();
    if (text) {
      try {
        const parsed = JSON.parse(text) as unknown;
        if (parsed && typeof parsed === 'object') {
          payload = parsed as Record<string, unknown>;
          parsedValidJson = true;
        }
      } catch {
        parsedValidJson = false;
      }
    }
  } else {
    try {
      const parsed = (await res.json()) as unknown;
      if (parsed && typeof parsed === 'object') {
        payload = parsed as Record<string, unknown>;
        parsedValidJson = true;
      }
    } catch {
      parsedValidJson = false;
    }
  }

  if (!res.ok) {
    if (!parsedValidJson) {
      throw new ApiRequestError(
        res.status || 503,
        'API_UNAVAILABLE',
        'Unable to reach the backend API server.',
      );
    }
    throw new ApiRequestError(
      res.status,
      typeof payload.code === 'string' ? payload.code : 'INTERNAL_ERROR',
      typeof payload.error === 'string' ? payload.error : 'Request failed.',
    );
  }

  if (!parsedValidJson) {
    throw new ApiRequestError(
      503,
      'API_UNAVAILABLE',
      'Unable to reach the backend API server.',
    );
  }

  return payload as T;
}

export class HttpApiClient implements IApiClient {
  constructor(private readonly cache: ApiCache = new ApiCache()) {}

  async getSessionUser(): Promise<PublicUser | null> {
    return this.cache.getOrFetch('auth:me', CACHE_TTL.AUTH_ME_MS, async () => {
      const data = await requestJson<{ user: PublicUser | null }>('/api/auth/me');
      return data.user ?? null;
    });
  }

  async register(input: {
    displayName: string;
    email: string;
    password: string;
  }): Promise<PublicUser> {
    this.cache.clear();
    const data = await requestJson<{ user?: PublicUser; token?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!data?.user) {
      throw new ApiRequestError(503, 'API_UNAVAILABLE', 'Unable to reach the backend API server.');
    }
    if (data.token) {
      writeStoredToken(data.token);
    }
    this.cache.set('auth:me', data.user, CACHE_TTL.AUTH_ME_MS);
    return data.user;
  }

  async login(email: string, password: string): Promise<PublicUser> {
    this.cache.clear();
    const data = await requestJson<{ user?: PublicUser; token?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!data?.user) {
      throw new ApiRequestError(503, 'API_UNAVAILABLE', 'Unable to reach the backend API server.');
    }
    if (data.token) {
      writeStoredToken(data.token);
    }
    this.cache.set('auth:me', data.user, CACHE_TTL.AUTH_ME_MS);
    return data.user;
  }

  async demoUserLogin(): Promise<PublicUser> {
    this.cache.clear();
    const data = await requestJson<{ user?: PublicUser; token?: string }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (!data?.user) {
      throw new ApiRequestError(503, 'API_UNAVAILABLE', 'Unable to reach the backend API server.');
    }
    if (data.token) {
      writeStoredToken(data.token);
    }
    this.cache.set('auth:me', data.user, CACHE_TTL.AUTH_ME_MS);
    return data.user;
  }

  async logout(): Promise<void> {
    writeStoredToken(null);
    this.cache.clear();
    await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  }

  async updateProfile(input: { displayName: string }): Promise<PublicUser> {
    const data = await requestJson<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    this.cache.invalidatePrefixes(['bookings:', 'admin:']);
    this.cache.set('auth:me', data.user, CACHE_TTL.AUTH_ME_MS);
    return data.user;
  }

  async listEvents(filters?: EventSearchFilters): Promise<EventRecord[]> {
    const params = new URLSearchParams();
    if (filters?.query) params.set('q', filters.query);
    if (filters?.category && filters.category !== 'all') params.set('category', filters.category);
    if (filters?.dateFromIso) params.set('dateFrom', filters.dateFromIso);
    if (filters?.dateToIso) params.set('dateTo', filters.dateToIso);
    if (typeof filters?.minPricePaise === 'number') {
      params.set('minPricePaise', String(filters.minPricePaise));
    }
    if (typeof filters?.maxPricePaise === 'number') {
      params.set('maxPricePaise', String(filters.maxPricePaise));
    }
    const qs = params.toString();
    const cacheKey = `events:list:${qs || 'all'}`;
    return this.cache.getOrFetch(cacheKey, CACHE_TTL.EVENTS_LIST_MS, async () => {
      const data = await requestJson<{ events: EventRecord[] }>(`/api/events${qs ? `?${qs}` : ''}`);
      return data.events;
    });
  }

  async getEvent(eventId: string): Promise<EventRecord> {
    return this.cache.getOrFetch(
      `events:item:${eventId}`,
      CACHE_TTL.EVENT_ITEM_MS,
      async () => {
        const data = await requestJson<{ event: EventRecord }>(
          `/api/events/${encodeURIComponent(eventId)}`,
        );
        return data.event;
      },
    );
  }

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const data = await requestJson<{ event: EventRecord }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    this.cache.invalidatePrefixes(['events:', 'bookings:', 'admin:']);
    return data.event;
  }

  async updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord> {
    const data = await requestJson<{ event: EventRecord }>(
      `/api/events/${encodeURIComponent(eventId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    );
    this.cache.invalidatePrefixes(['events:', 'bookings:', 'admin:']);
    return data.event;
  }

  async adjustSeats(eventId: string, delta: number): Promise<EventRecord> {
    const data = await requestJson<{ event: EventRecord }>(
      `/api/events/${encodeURIComponent(eventId)}/seats`,
      {
        method: 'POST',
        body: JSON.stringify({ delta }),
      },
    );
    this.cache.invalidatePrefixes(['events:', 'bookings:', 'admin:']);
    return data.event;
  }

  async deleteEvent(eventId: string): Promise<void> {
    await requestJson<{ ok: boolean }>(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
    this.cache.invalidatePrefixes(['events:', 'bookings:', 'admin:']);
  }

  async bookTickets(
    eventId: string,
    tickets: number,
    tier: TicketTier = 'silver',
  ): Promise<BookingRecord> {
    const data = await requestJson<{ booking: BookingRecord }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ eventId, tickets, tier }),
    });
    this.cache.invalidatePrefixes(['events:', 'bookings:', 'admin:']);
    return data.booking;
  }

  async listMyBookings(): Promise<BookingRecord[]> {
    return this.cache.getOrFetch('bookings:me', CACHE_TTL.MY_BOOKINGS_MS, async () => {
      const data = await requestJson<{ bookings: BookingRecord[] }>('/api/bookings/me');
      return data.bookings;
    });
  }

  async listEventBookings(eventId: string): Promise<BookingRecord[]> {
    return this.cache.getOrFetch(
      `bookings:event:${eventId}`,
      CACHE_TTL.EVENT_BOOKINGS_MS,
      async () => {
        const data = await requestJson<{ bookings: BookingRecord[] }>(
          `/api/events/${encodeURIComponent(eventId)}/bookings`,
        );
        return data.bookings;
      },
    );
  }

  async verifyEntryQr(payload: string, markCheckedIn = false): Promise<QrVerificationResult> {
    const res = await requestJson<QrVerificationResult>('/api/bookings/verify-qr', {
      method: 'POST',
      body: JSON.stringify({ payload, markCheckedIn }),
    });
    if (markCheckedIn) {
      this.cache.invalidatePrefixes(['bookings:', 'admin:']);
    }
    return res;
  }

  async cancelBooking(bookingId: string): Promise<BookingRecord> {
    const data = await requestJson<{ booking: BookingRecord }>(
      `/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
      { method: 'POST' },
    );
    this.cache.invalidatePrefixes(['events:', 'bookings:', 'admin:']);
    return data.booking;
  }

  async getAdminOverview(options?: AdminOverviewQueryOptions): Promise<AdminDashboardOverview> {
    const params = new URLSearchParams();
    if (typeof options?.eventsLimit === 'number') {
      params.set('eventsLimit', String(options.eventsLimit));
    }
    if (options?.eventsCursor) {
      params.set('eventsCursor', options.eventsCursor);
    }
    if (typeof options?.bookingsLimit === 'number') {
      params.set('bookingsLimit', String(options.bookingsLimit));
    }
    if (options?.bookingsCursor) {
      params.set('bookingsCursor', options.bookingsCursor);
    }
    const qs = params.toString();
    const cacheKey = qs ? `admin:overview:${qs}` : 'admin:overview';
    return this.cache.getOrFetch(cacheKey, CACHE_TTL.ADMIN_OVERVIEW_MS, () =>
      requestJson<AdminDashboardOverview>(`/api/admin/overview${qs ? `?${qs}` : ''}`),
    );
  }
}
