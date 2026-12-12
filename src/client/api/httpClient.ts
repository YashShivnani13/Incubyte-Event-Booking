import type {
  AdminDashboardOverview,
  BookingRecord,
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  PublicUser,
  QrVerificationResult,
  TicketTier,
  UpdateEventInput,
} from '../../shared/types.ts';
import { ApiRequestError, type IApiClient } from './types.ts';

const TOKEN_STORAGE_KEY = 'stagepass_session_token';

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

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiRequestError(
      res.status,
      typeof payload.code === 'string' ? payload.code : 'INTERNAL_ERROR',
      typeof payload.error === 'string' ? payload.error : 'Request failed.',
    );
  }
  return payload as T;
}

export class HttpApiClient implements IApiClient {
  async getSessionUser(): Promise<PublicUser | null> {
    const data = await requestJson<{ user: PublicUser | null }>('/api/auth/me');
    return data.user;
  }

  async register(input: {
    displayName: string;
    email: string;
    password: string;
  }): Promise<PublicUser> {
    const data = await requestJson<{ user: PublicUser; token?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (data.token) {
      writeStoredToken(data.token);
    }
    return data.user;
  }

  async login(email: string, password: string): Promise<PublicUser> {
    const data = await requestJson<{ user: PublicUser; token?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      writeStoredToken(data.token);
    }
    return data.user;
  }

  async logout(): Promise<void> {
    writeStoredToken(null);
    await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  }

  async updateProfile(input: { displayName: string }): Promise<PublicUser> {
    const data = await requestJson<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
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
    const data = await requestJson<{ events: EventRecord[] }>(`/api/events${qs ? `?${qs}` : ''}`);
    return data.events;
  }

  async getEvent(eventId: string): Promise<EventRecord> {
    const data = await requestJson<{ event: EventRecord }>(`/api/events/${encodeURIComponent(eventId)}`);
    return data.event;
  }

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const data = await requestJson<{ event: EventRecord }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(input),
    });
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
    return data.event;
  }

  async deleteEvent(eventId: string): Promise<void> {
    await requestJson<{ ok: boolean }>(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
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
    return data.booking;
  }

  async listMyBookings(): Promise<BookingRecord[]> {
    const data = await requestJson<{ bookings: BookingRecord[] }>('/api/bookings/me');
    return data.bookings;
  }

  async listEventBookings(eventId: string): Promise<BookingRecord[]> {
    const data = await requestJson<{ bookings: BookingRecord[] }>(
      `/api/events/${encodeURIComponent(eventId)}/bookings`,
    );
    return data.bookings;
  }

  async verifyEntryQr(payload: string, markCheckedIn = false): Promise<QrVerificationResult> {
    return requestJson<QrVerificationResult>('/api/bookings/verify-qr', {
      method: 'POST',
      body: JSON.stringify({ payload, markCheckedIn }),
    });
  }

  async cancelBooking(bookingId: string): Promise<BookingRecord> {
    const data = await requestJson<{ booking: BookingRecord }>(
      `/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
      { method: 'POST' },
    );
    return data.booking;
  }

  async getAdminOverview(): Promise<AdminDashboardOverview> {
    return requestJson<AdminDashboardOverview>('/api/admin/overview');
  }
}
