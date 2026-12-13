import type {
  AdminOverviewStats,
  BookingRecord,
  CreateEventInput,
  EventRecord,
  PaginationPageInfo,
  PublicUser,
  StoredUserRecord,
  TicketTier,
  UpdateEventInput,
  UserRole,
} from '../../shared/types.ts';
import type { AtomicCheckInResult, IAppStore } from './interfaces.ts';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface CachedAppStoreOptions {
  userTtlMs?: number;
  eventsTtlMs?: number;
  bookingsTtlMs?: number;
  now?: () => number;
}

const DEFAULT_OPTIONS: Required<Omit<CachedAppStoreOptions, 'now'>> = {
  userTtlMs: 60_000,
  eventsTtlMs: 30_000,
  bookingsTtlMs: 15_000,
};

/**
 * In-memory server-side TTL + in-flight deduplicating cache decorator for IAppStore.
 * Strongly consistent writes (atomic transactions) always pass straight through to the
 * underlying store and immediately invalidate affected cache entries.
 */
export class CachedAppStore implements IAppStore {
  private readonly inner: IAppStore;
  private readonly entries = new Map<string, CacheEntry<unknown>>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private readonly userTtlMs: number;
  private readonly eventsTtlMs: number;
  private readonly bookingsTtlMs: number;
  private readonly now: () => number;

  constructor(inner: IAppStore, options: CachedAppStoreOptions = {}) {
    this.inner = inner;
    this.userTtlMs = options.userTtlMs ?? DEFAULT_OPTIONS.userTtlMs;
    this.eventsTtlMs = options.eventsTtlMs ?? DEFAULT_OPTIONS.eventsTtlMs;
    this.bookingsTtlMs = options.bookingsTtlMs ?? DEFAULT_OPTIONS.bookingsTtlMs;
    this.now = options.now ?? (() => Date.now());
  }

  private getOrFetch<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    if (ttlMs <= 0) {
      return loader();
    }

    const existing = this.entries.get(key) as CacheEntry<T> | undefined;
    if (existing && existing.expiresAt > this.now()) {
      return Promise.resolve(existing.value);
    }
    if (existing) {
      this.entries.delete(key);
    }

    const pending = this.inflight.get(key) as Promise<T> | undefined;
    if (pending) {
      return pending;
    }

    const task = loader()
      .then((value) => {
        this.entries.set(key, { value, expiresAt: this.now() + ttlMs });
        this.inflight.delete(key);
        return value;
      })
      .catch((err) => {
        this.inflight.delete(key);
        throw err;
      });

    this.inflight.set(key, task);
    return task;
  }

  private getCachedValue<T>(key: string): T | undefined {
    const existing = this.entries.get(key) as CacheEntry<T> | undefined;
    if (existing && existing.expiresAt > this.now()) {
      return existing.value;
    }
    return undefined;
  }

  private setEntry<T>(key: string, value: T, ttlMs: number): void {
    if (ttlMs > 0) {
      this.entries.set(key, { value, expiresAt: this.now() + ttlMs });
    }
  }

  private invalidatePrefixes(prefixes: readonly string[]): void {
    for (const key of Array.from(this.entries.keys())) {
      if (prefixes.some((prefix) => key.startsWith(prefix))) {
        this.entries.delete(key);
      }
    }
    for (const key of Array.from(this.inflight.keys())) {
      if (prefixes.some((prefix) => key.startsWith(prefix))) {
        this.inflight.delete(key);
      }
    }
  }

  private cacheUser(user: StoredUserRecord): void {
    this.setEntry(`user:id:${user.uid}`, user, this.userTtlMs);
    this.setEntry(`user:email:${user.email.trim().toLowerCase()}`, user, this.userTtlMs);
  }

  clear(): void {
    this.entries.clear();
    this.inflight.clear();
  }

  async getUserById(uid: string): Promise<StoredUserRecord | null> {
    return this.getOrFetch(`user:id:${uid}`, this.userTtlMs, async () => {
      const user = await this.inner.getUserById(uid);
      if (user) {
        this.setEntry(`user:email:${user.email.trim().toLowerCase()}`, user, this.userTtlMs);
      }
      return user;
    });
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const clean = email.trim().toLowerCase();
    return this.getOrFetch(`user:email:${clean}`, this.userTtlMs, async () => {
      const user = await this.inner.getUserByEmail(clean);
      if (user) {
        this.setEntry(`user:id:${user.uid}`, user, this.userTtlMs);
      }
      return user;
    });
  }

  async createUser(params: {
    uid?: string;
    email: string;
    displayName: string;
    role: UserRole;
    passwordHash?: string;
    skipDuplicateCheck?: boolean;
  }): Promise<StoredUserRecord> {
    const created = await this.inner.createUser(params);
    this.cacheUser(created);
    return created;
  }

  async updateUserProfile(
    uid: string,
    params: { displayName: string },
    knownRecord?: StoredUserRecord,
  ): Promise<StoredUserRecord> {
    const cached = knownRecord ?? this.getCachedValue<StoredUserRecord | null>(`user:id:${uid}`) ?? undefined;
    const updated = await this.inner.updateUserProfile(uid, params, cached);
    this.cacheUser(updated);
    this.invalidatePrefixes(['bookings:']);
    return updated;
  }

  async promoteUserToAdmin(uid: string, knownRecord?: StoredUserRecord): Promise<StoredUserRecord> {
    const cached = knownRecord ?? this.getCachedValue<StoredUserRecord | null>(`user:id:${uid}`) ?? undefined;
    const updated = await this.inner.promoteUserToAdmin(uid, cached);
    this.cacheUser(updated);
    return updated;
  }

  async countUsers(): Promise<number> {
    return this.inner.countUsers();
  }

  async hasAnyEvents(): Promise<boolean> {
    const cachedList = this.getCachedValue<EventRecord[]>('events:list');
    if (cachedList) {
      return cachedList.length > 0;
    }
    return this.inner.hasAnyEvents();
  }

  async listEvents(): Promise<EventRecord[]> {
    return this.getOrFetch('events:list', this.eventsTtlMs, async () => {
      const events = await this.inner.listEvents();
      for (const evt of events) {
        this.setEntry(`events:item:${evt.id}`, evt, this.eventsTtlMs);
      }
      return events;
    });
  }

  async listUpcomingEvents(nowIso?: string): Promise<EventRecord[]> {
    return this.getOrFetch('events:upcoming', this.eventsTtlMs, async () => {
      const events = await this.inner.listUpcomingEvents(nowIso);
      for (const evt of events) {
        this.setEntry(`events:item:${evt.id}`, evt, this.eventsTtlMs);
      }
      return events;
    });
  }

  async listEventsPage(
    limit: number,
    cursorId?: string | null,
  ): Promise<{ items: EventRecord[]; pagination: PaginationPageInfo }> {
    const key = `events:page:${limit}:${cursorId ?? 'first'}`;
    return this.getOrFetch(key, this.eventsTtlMs, async () => {
      const page = await this.inner.listEventsPage(limit, cursorId);
      for (const evt of page.items) {
        this.setEntry(`events:item:${evt.id}`, evt, this.eventsTtlMs);
      }
      return page;
    });
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    return this.getOrFetch(`events:item:${eventId}`, this.eventsTtlMs, () =>
      this.inner.getEventById(eventId),
    );
  }

  async createEvent(createdBy: string, input: Required<CreateEventInput>): Promise<EventRecord> {
    const created = await this.inner.createEvent(createdBy, input);
    this.invalidatePrefixes(['events:list', 'events:upcoming', 'events:page:', 'admin:stats']);
    this.setEntry(`events:item:${created.id}`, created, this.eventsTtlMs);
    return created;
  }

  async updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord> {
    const updated = await this.inner.updateEvent(eventId, patch);
    this.invalidatePrefixes(['events:', 'admin:stats']);
    this.setEntry(`events:item:${updated.id}`, updated, this.eventsTtlMs);
    return updated;
  }

  async adjustSeats(eventId: string, delta: number): Promise<EventRecord> {
    const updated = await this.inner.adjustSeats(eventId, delta);
    this.invalidatePrefixes(['events:']);
    this.setEntry(`events:item:${updated.id}`, updated, this.eventsTtlMs);
    return updated;
  }

  async deleteEvent(eventId: string): Promise<void> {
    await this.inner.deleteEvent(eventId);
    this.invalidatePrefixes(['events:', 'bookings:', 'admin:stats']);
  }

  async listBookingsByUser(userId: string): Promise<BookingRecord[]> {
    return this.getOrFetch(`bookings:user:${userId}`, this.bookingsTtlMs, () =>
      this.inner.listBookingsByUser(userId),
    );
  }

  async listBookingsByEvent(eventId: string): Promise<BookingRecord[]> {
    return this.getOrFetch(`bookings:event:${eventId}`, this.bookingsTtlMs, () =>
      this.inner.listBookingsByEvent(eventId),
    );
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    return this.getOrFetch('bookings:all', this.bookingsTtlMs, () =>
      this.inner.listAllBookings(),
    );
  }

  async listBookingsPage(
    limit: number,
    cursorId?: string | null,
  ): Promise<{ items: BookingRecord[]; pagination: PaginationPageInfo }> {
    const key = `bookings:page:${limit}:${cursorId ?? 'first'}`;
    return this.getOrFetch(key, this.bookingsTtlMs, () =>
      this.inner.listBookingsPage(limit, cursorId),
    );
  }

  async getOverviewStats(nowIso?: string): Promise<AdminOverviewStats> {
    return this.getOrFetch('admin:stats', this.bookingsTtlMs, () =>
      this.inner.getOverviewStats(nowIso),
    );
  }

  async getBookingById(bookingId: string): Promise<BookingRecord | null> {
    return this.getOrFetch(`bookings:item:${bookingId}`, this.bookingsTtlMs, () =>
      this.inner.getBookingById(bookingId),
    );
  }

  async findBookingByShortCode(shortCode: string): Promise<BookingRecord | null> {
    const clean = shortCode.trim().toLowerCase();
    return this.getOrFetch(`bookings:short:${clean}`, this.bookingsTtlMs, () =>
      this.inner.findBookingByShortCode(clean),
    );
  }

  async createBookingAtomic(
    user: PublicUser,
    eventId: string,
    tickets: number,
    tier?: TicketTier,
  ): Promise<BookingRecord> {
    const booking = await this.inner.createBookingAtomic(user, eventId, tickets, tier);
    this.invalidatePrefixes(['events:', 'bookings:', 'admin:stats']);
    this.setEntry(`bookings:item:${booking.id}`, booking, this.bookingsTtlMs);
    return booking;
  }

  async cancelBookingAtomic(userId: string, bookingId: string): Promise<BookingRecord> {
    const booking = await this.inner.cancelBookingAtomic(userId, bookingId);
    this.invalidatePrefixes(['events:', 'bookings:', 'admin:stats']);
    this.setEntry(`bookings:item:${booking.id}`, booking, this.bookingsTtlMs);
    return booking;
  }

  async markBookingCheckedIn(bookingId: string, adminUid: string): Promise<BookingRecord> {
    const booking = await this.inner.markBookingCheckedIn(bookingId, adminUid);
    this.invalidatePrefixes(['bookings:']);
    this.setEntry(`bookings:item:${booking.id}`, booking, this.bookingsTtlMs);
    return booking;
  }

  async checkInBookingAtomic(
    bookingId: string,
    adminUid: string,
    expectedMatch?: { eventCode?: string; email?: string },
  ): Promise<AtomicCheckInResult> {
    const result = await this.inner.checkInBookingAtomic(bookingId, adminUid, expectedMatch);
    if (result.status === 'checked_in' && result.booking) {
      this.invalidatePrefixes(['bookings:']);
      this.setEntry(`bookings:item:${result.booking.id}`, result.booking, this.bookingsTtlMs);
    } else if (result.booking) {
      this.setEntry(`bookings:item:${result.booking.id}`, result.booking, this.bookingsTtlMs);
    }
    return result;
  }
}
