import crypto from 'node:crypto';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors.ts';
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
import {
  buildEntryQrPayload,
  buildShortPassCode,
  calculateEventTierBill,
  validateTicketTier,
} from '../../shared/validators.ts';
import type { FirebaseServerConfig } from '../config/env.ts';
import { getCurrentFirebaseIdToken } from '../services/firebaseRequestContext.ts';
import type { AtomicCheckInResult, IAppStore } from './interfaces.ts';

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

interface FirestoreRestDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

interface QueryFilter {
  field: string;
  op: 'EQUAL' | 'GREATER_THAN' | 'GREATER_THAN_OR_EQUAL' | 'LESS_THAN_OR_EQUAL';
  value: unknown;
}

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.filter((item) => item !== undefined).map(toFirestoreValue),
      },
    };
  }
  if (typeof val === 'object') {
    return {
      mapValue: {
        fields: toFirestoreFields(val as Record<string, unknown>),
      },
    };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      fields[key] = toFirestoreValue(value);
    }
  }
  return fields;
}

function fromFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('stringValue' in val) return val.stringValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values ?? []).map((item) => fromFirestoreValue(item));
  }
  if ('mapValue' in val) {
    return fromFirestoreFields(val.mapValue.fields ?? {});
  }
  return undefined;
}

function fromFirestoreFields<T = Record<string, unknown>>(
  fields: Record<string, FirestoreValue> = {},
): T {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(fields)) {
    result[key] = fromFirestoreValue(val);
  }
  return result as T;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

function isFailedPreconditionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const code = (err as { code?: unknown }).code;
  const message = String((err as { message?: unknown }).message ?? '');
  return (
    code === 'failed-precondition' ||
    code === 9 ||
    message.includes('FAILED_PRECONDITION') ||
    message.includes('requires an index')
  );
}

function isWriteConflictError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const code = (err as { code?: unknown }).code;
  return code === 'already-exists' || code === 'aborted' || code === 'failed-precondition';
}

export class FirestoreRestStore implements IAppStore {
  private readonly projectId: string;
  private readonly resourceRootPath: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: FirebaseServerConfig, fetchImpl: typeof fetch = fetch) {
    this.projectId = config.projectId;
    const databaseId = config.databaseId?.trim() || '(default)';
    this.resourceRootPath = `projects/${this.projectId}/databases/${databaseId}/documents`;
    const encodedDatabaseRootPath = `projects/${this.projectId}/databases/${encodeURIComponent(databaseId)}/documents`;
    this.baseUrl = `https://firestore.googleapis.com/v1/${encodedDatabaseRootPath}`;
    this.fetchImpl = fetchImpl;
  }

  private docName(collectionPath: string, docId: string): string {
    return `${this.resourceRootPath}/${collectionPath}/${docId}`;
  }

  private docUrl(collectionPath: string, docId: string): string {
    return `${this.baseUrl}/${collectionPath}/${encodeURIComponent(docId)}`;
  }

  private authHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...extra,
    };
    const idToken = getCurrentFirebaseIdToken();
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`;
    }
    return headers;
  }

  private mapError(status: number, body: { error?: { status?: string; message?: string } }): Error {
    const rpcStatus = body.error?.status ?? '';
    const message = body.error?.message || `Firestore request failed with HTTP ${status}.`;
    if (status === 403 || rpcStatus === 'PERMISSION_DENIED') {
      return Object.assign(new Error(`Missing or insufficient permissions. (${message})`), {
        name: 'FirebaseError',
        code: 'permission-denied',
      });
    }
    if (rpcStatus === 'FAILED_PRECONDITION' || message.includes('requires an index')) {
      return Object.assign(new Error(message), {
        name: 'FirebaseError',
        code: 'failed-precondition',
      });
    }
    if (status === 409 || rpcStatus === 'ALREADY_EXISTS' || rpcStatus === 'ABORTED') {
      return Object.assign(new Error(message), {
        name: 'FirebaseError',
        code: rpcStatus === 'ALREADY_EXISTS' ? 'already-exists' : 'aborted',
      });
    }
    return new Error(message);
  }

  private async requestJson<T>(url: string, init: RequestInit): Promise<T> {
    const res = await this.fetchImpl(url, {
      ...init,
      headers: this.authHeaders(init.headers as Record<string, string> | undefined),
    });
    const text = await res.text();
    const data = (text ? JSON.parse(text) : {}) as T & {
      error?: { status?: string; message?: string };
    };
    if (!res.ok) {
      throw this.mapError(res.status, data);
    }
    return data;
  }

  private async getDocument<T>(
    collectionPath: string,
    docId: string,
  ): Promise<{ data: T; updateTime?: string } | null> {
    const res = await this.fetchImpl(this.docUrl(collectionPath, docId), {
      method: 'GET',
      headers: this.authHeaders(),
    });
    if (res.status === 404) {
      return null;
    }
    const text = await res.text();
    const body = (text ? JSON.parse(text) : {}) as FirestoreRestDocument & {
      error?: { status?: string; message?: string };
    };
    if (!res.ok) {
      throw this.mapError(res.status, body);
    }
    return {
      data: fromFirestoreFields<T>(body.fields),
      updateTime: body.updateTime,
    };
  }

  private async setDocument(
    collectionPath: string,
    docId: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    await this.requestJson<FirestoreRestDocument>(this.docUrl(collectionPath, docId), {
      method: 'PATCH',
      body: JSON.stringify({ fields: toFirestoreFields(data) }),
    });
  }

  private async patchDocument(
    collectionPath: string,
    docId: string,
    patch: Record<string, unknown>,
  ): Promise<void> {
    const params = new URLSearchParams();
    for (const key of Object.keys(patch)) {
      if (patch[key] !== undefined) {
        params.append('updateMask.fieldPaths', key);
      }
    }
    const url = `${this.docUrl(collectionPath, docId)}?${params.toString()}`;
    await this.requestJson<FirestoreRestDocument>(url, {
      method: 'PATCH',
      body: JSON.stringify({ fields: toFirestoreFields(patch) }),
    });
  }

  private async commitWrites(writes: Array<Record<string, unknown>>): Promise<void> {
    await this.requestJson<Record<string, unknown>>(`${this.baseUrl}:commit`, {
      method: 'POST',
      body: JSON.stringify({ writes }),
    });
  }

  private buildStructuredQuery(params: {
    collectionId: string;
    filters?: QueryFilter[];
    orderBy?: { field: string; direction: 'ASCENDING' | 'DESCENDING' };
    startAfterValues?: unknown[];
    limit?: number;
  }): Record<string, unknown> {
    const filters = params.filters ?? [];
    const fieldFilters = filters.map((f) => ({
      fieldFilter: {
        field: { fieldPath: f.field },
        op: f.op,
        value: toFirestoreValue(f.value),
      },
    }));

    const where =
      fieldFilters.length === 1
        ? fieldFilters[0]
        : fieldFilters.length > 1
          ? { compositeFilter: { op: 'AND', filters: fieldFilters } }
          : undefined;

    return {
      from: [{ collectionId: params.collectionId }],
      ...(where ? { where } : {}),
      ...(params.orderBy
        ? {
            orderBy: [
              {
                field: { fieldPath: params.orderBy.field },
                direction: params.orderBy.direction,
              },
            ],
          }
        : {}),
      ...(params.startAfterValues
        ? {
            startAt: {
              values: params.startAfterValues.map(toFirestoreValue),
              before: false,
            },
          }
        : {}),
      ...(params.limit !== undefined ? { limit: params.limit } : {}),
    };
  }

  private async runQuery<T>(params: {
    collectionId: string;
    filters?: QueryFilter[];
    orderBy?: { field: string; direction: 'ASCENDING' | 'DESCENDING' };
    startAfterValues?: unknown[];
    limit?: number;
  }): Promise<T[]> {
    const rows = await this.requestJson<Array<{ document?: FirestoreRestDocument }>>(
      `${this.baseUrl}:runQuery`,
      {
        method: 'POST',
        body: JSON.stringify({ structuredQuery: this.buildStructuredQuery(params) }),
      },
    );
    const items: T[] = [];
    for (const row of rows) {
      if (row.document) {
        items.push(fromFirestoreFields<T>(row.document.fields));
      }
    }
    return items;
  }

  private async runCountQuery(collectionId: string, filters?: QueryFilter[]): Promise<number> {
    const rows = await this.requestJson<
      Array<{ result?: { aggregateFields?: { count?: { integerValue?: string } } } }>
    >(`${this.baseUrl}:runAggregationQuery`, {
      method: 'POST',
      body: JSON.stringify({
        structuredAggregationQuery: {
          structuredQuery: this.buildStructuredQuery({ collectionId, filters }),
          aggregations: [{ alias: 'count', count: {} }],
        },
      }),
    });
    const rawCount = rows[0]?.result?.aggregateFields?.count?.integerValue;
    return Number(rawCount ?? 0);
  }

  async getUserById(uid: string): Promise<StoredUserRecord | null> {
    const found = await this.getDocument<StoredUserRecord>('users', uid);
    return found ? found.data : null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const clean = email.trim().toLowerCase();
    const items = await this.runQuery<StoredUserRecord>({
      collectionId: 'users',
      filters: [{ field: 'email', op: 'EQUAL', value: clean }],
      limit: 1,
    });
    return items[0] ?? null;
  }

  async createUser(params: {
    uid?: string;
    email: string;
    displayName: string;
    role: UserRole;
    passwordHash?: string;
    skipDuplicateCheck?: boolean;
  }): Promise<StoredUserRecord> {
    const cleanEmail = params.email.trim().toLowerCase();
    const requestedUid = params.uid?.trim();
    if (!params.skipDuplicateCheck) {
      const existing = await this.getUserByEmail(cleanEmail);
      if (existing) {
        throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
      }
      if (requestedUid) {
        const existingById = await this.getUserById(requestedUid);
        if (existingById) {
          throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
        }
      }
    }

    const now = new Date().toISOString();
    const record: StoredUserRecord = {
      uid: requestedUid || `usr_${crypto.randomUUID()}`,
      email: cleanEmail,
      displayName: params.displayName.trim(),
      role: params.role,
      passwordHash: params.passwordHash ?? '',
      createdAtIso: now,
      updatedAtIso: now,
    };

    await this.setDocument('users', record.uid, record as unknown as Record<string, unknown>);
    return record;
  }

  async updateUserProfile(
    uid: string,
    params: { displayName: string },
    knownRecord?: StoredUserRecord,
  ): Promise<StoredUserRecord> {
    const existing = knownRecord ?? (await this.getUserById(uid));
    if (!existing) {
      throw new NotFoundError('User account not found.', 'UNAUTHORIZED');
    }
    const cleanName = params.displayName.trim();
    const updatedAtIso = new Date().toISOString();
    await this.patchDocument('users', uid, {
      displayName: cleanName,
      updatedAtIso,
    });
    return {
      ...existing,
      displayName: cleanName,
      updatedAtIso,
    };
  }

  async promoteUserToAdmin(uid: string, knownRecord?: StoredUserRecord): Promise<StoredUserRecord> {
    const existing = knownRecord ?? (await this.getUserById(uid));
    if (!existing) {
      throw new NotFoundError('User account not found.', 'UNAUTHORIZED');
    }
    if (existing.role === 'admin') {
      return existing;
    }
    const updatedAtIso = new Date().toISOString();
    await this.patchDocument('users', uid, {
      role: 'admin',
      updatedAtIso,
    });
    return {
      ...existing,
      role: 'admin',
      updatedAtIso,
    };
  }

  async countUsers(): Promise<number> {
    const items = await this.runQuery<StoredUserRecord>({
      collectionId: 'users',
      limit: 1,
    });
    return items.length;
  }

  async hasAnyEvents(): Promise<boolean> {
    const items = await this.runQuery<EventRecord>({
      collectionId: 'events',
      limit: 1,
    });
    return items.length > 0;
  }

  async listEvents(): Promise<EventRecord[]> {
    return this.runQuery<EventRecord>({
      collectionId: 'events',
      orderBy: { field: 'dateTimeIso', direction: 'ASCENDING' },
      limit: 200,
    });
  }

  async listUpcomingEvents(nowIso: string = new Date().toISOString()): Promise<EventRecord[]> {
    return this.runQuery<EventRecord>({
      collectionId: 'events',
      filters: [{ field: 'dateTimeIso', op: 'GREATER_THAN', value: nowIso }],
      orderBy: { field: 'dateTimeIso', direction: 'ASCENDING' },
      limit: 200,
    });
  }

  async listEventsPage(
    pageSize: number,
    cursorId?: string | null,
  ): Promise<{ items: EventRecord[]; pagination: PaginationPageInfo }> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(pageSize)));
    let startAfterValues: unknown[] | undefined;

    if (cursorId) {
      const cursorDoc = await this.getDocument<EventRecord>('events', cursorId);
      if (cursorDoc) {
        startAfterValues = [cursorDoc.data.dateTimeIso];
      }
    }

    const fetched = await this.runQuery<EventRecord>({
      collectionId: 'events',
      orderBy: { field: 'dateTimeIso', direction: 'ASCENDING' },
      startAfterValues,
      limit: safeLimit + 1,
    });

    const hasMore = fetched.length > safeLimit;
    const items = hasMore ? fetched.slice(0, safeLimit) : fetched;

    return {
      items,
      pagination: {
        pageSize: safeLimit,
        hasMore,
        nextCursor: hasMore && items.length > 0 ? items[items.length - 1]!.id : null,
      },
    };
  }

  async getEventById(eventId: string): Promise<EventRecord | null> {
    const found = await this.getDocument<EventRecord>('events', eventId);
    return found ? found.data : null;
  }

  async createEvent(createdBy: string, input: Required<CreateEventInput>): Promise<EventRecord> {
    const id = `evt_${crypto.randomUUID()}`;
    const existingCode = await this.getDocument('eventCodes', input.eventCode);
    if (existingCode) {
      throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
    }

    const now = new Date().toISOString();
    const record: EventRecord = {
      id,
      eventCode: input.eventCode,
      title: input.title,
      venue: input.venue,
      googleMapsUrl: input.googleMapsUrl,
      stageLineup: input.stageLineup ?? '',
      venueAbout: input.venueAbout ?? '',
      category: input.category,
      description: input.description,
      imageUrl: input.imageUrl,
      dateTimeIso: input.dateTimeIso,
      ticketPricePaise: input.ticketPricePaise,
      ticketTiers: input.ticketTiers,
      totalSeats: input.totalSeats,
      seatsAvailable: input.totalSeats,
      createdBy,
      createdAtIso: now,
      updatedAtIso: now,
    };

    try {
      await this.commitWrites([
        {
          currentDocument: { exists: false },
          update: {
            name: this.docName('eventCodes', input.eventCode),
            fields: toFirestoreFields({ eventId: id, createdAtIso: now }),
          },
        },
        {
          currentDocument: { exists: false },
          update: {
            name: this.docName('events', id),
            fields: toFirestoreFields(record as unknown as Record<string, unknown>),
          },
        },
      ]);
    } catch (err) {
      if (isWriteConflictError(err)) {
        throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
      }
      throw err;
    }

    return record;
  }

  async updateEvent(eventId: string, patch: UpdateEventInput): Promise<EventRecord> {
    const cleanPatch = stripUndefined(patch as Record<string, unknown>) as UpdateEventInput;
    const found = await this.getDocument<EventRecord>('events', eventId);
    if (!found) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const existing = found.data;
    const writes: Array<Record<string, unknown>> = [];

    if (cleanPatch.eventCode && cleanPatch.eventCode !== existing.eventCode) {
      const nextCode = await this.getDocument('eventCodes', cleanPatch.eventCode);
      if (nextCode) {
        throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
      }
      writes.push({ delete: this.docName('eventCodes', existing.eventCode) });
      writes.push({
        currentDocument: { exists: false },
        update: {
          name: this.docName('eventCodes', cleanPatch.eventCode),
          fields: toFirestoreFields({ eventId, createdAtIso: new Date().toISOString() }),
        },
      });
    }

    const updatedAtIso = new Date().toISOString();
    const updated: EventRecord = {
      ...existing,
      ...cleanPatch,
      updatedAtIso,
    };
    const updateFields = {
      ...(cleanPatch as Record<string, unknown>),
      updatedAtIso,
    };
    writes.push({
      update: {
        name: this.docName('events', eventId),
        fields: toFirestoreFields(updateFields),
      },
      updateMask: { fieldPaths: Object.keys(updateFields) },
      ...(found.updateTime ? { currentDocument: { updateTime: found.updateTime } } : {}),
    });

    try {
      await this.commitWrites(writes);
    } catch (err) {
      if (isWriteConflictError(err)) {
        if ((err as { code?: unknown }).code === 'already-exists') {
          throw new ConflictError('An event with this code already exists.', 'EVENT_CODE_EXISTS');
        }
        throw new ConflictError(
          'This event was updated concurrently. Please reload and try again.',
          'CONCURRENT_UPDATE',
        );
      }
      throw err;
    }
    return updated;
  }

  async adjustSeats(eventId: string, delta: number): Promise<EventRecord> {
    if (!Number.isInteger(delta) || delta === 0) {
      throw new ValidationError('Seat adjustment must be a non-zero integer.', 'SEAT_DELTA_INVALID');
    }

    const found = await this.getDocument<EventRecord>('events', eventId);
    if (!found) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const existing = found.data;
    const nextAvailable = existing.seatsAvailable + delta;
    const nextTotal = existing.totalSeats + delta;

    if (nextAvailable < 0 || nextTotal < 1) {
      throw new ValidationError(
        'Cannot decrease seats below currently booked tickets.',
        'INSUFFICIENT_SEATS_TO_REDUCE',
      );
    }

    const updatedAtIso = new Date().toISOString();
    const updated: EventRecord = {
      ...existing,
      totalSeats: nextTotal,
      seatsAvailable: nextAvailable,
      updatedAtIso,
    };

    try {
      await this.commitWrites([
        {
          update: {
            name: this.docName('events', eventId),
            fields: toFirestoreFields({
              totalSeats: nextTotal,
              seatsAvailable: nextAvailable,
              updatedAtIso,
            }),
          },
          updateMask: { fieldPaths: ['totalSeats', 'seatsAvailable', 'updatedAtIso'] },
          ...(found.updateTime ? { currentDocument: { updateTime: found.updateTime } } : {}),
        },
      ]);
    } catch (err) {
      if (isWriteConflictError(err)) {
        throw new ConflictError(
          'Seat count changed concurrently. Please try again.',
          'CONCURRENT_UPDATE',
        );
      }
      throw err;
    }

    return updated;
  }

  async deleteEvent(eventId: string): Promise<void> {
    const found = await this.getDocument<EventRecord>('events', eventId);
    if (!found) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const existing = found.data;

    let hasConfirmedBooking = false;
    try {
      const confirmed = await this.runQuery<BookingRecord>({
        collectionId: 'bookings',
        filters: [
          { field: 'eventId', op: 'EQUAL', value: eventId },
          { field: 'status', op: 'EQUAL', value: 'confirmed' },
        ],
        limit: 1,
      });
      hasConfirmedBooking = confirmed.length > 0;
    } catch (err) {
      if (!isFailedPreconditionError(err)) {
        throw err;
      }
      const eventBookings = await this.runQuery<BookingRecord>({
        collectionId: 'bookings',
        filters: [{ field: 'eventId', op: 'EQUAL', value: eventId }],
      });
      hasConfirmedBooking = eventBookings.some((b) => b.status === 'confirmed');
    }

    if (hasConfirmedBooking) {
      throw new ConflictError(
        'Cannot delete an event with confirmed bookings.',
        'HAS_CONFIRMED_BOOKINGS',
      );
    }

    await this.commitWrites([
      { delete: this.docName('events', eventId) },
      { delete: this.docName('eventCodes', existing.eventCode) },
    ]);
  }

  async listBookingsByUser(userId: string): Promise<BookingRecord[]> {
    try {
      return await this.runQuery<BookingRecord>({
        collectionId: 'bookings',
        filters: [{ field: 'userId', op: 'EQUAL', value: userId }],
        orderBy: { field: 'createdAtIso', direction: 'DESCENDING' },
        limit: 100,
      });
    } catch (err) {
      if (!isFailedPreconditionError(err)) {
        throw err;
      }
      const items = await this.runQuery<BookingRecord>({
        collectionId: 'bookings',
        filters: [{ field: 'userId', op: 'EQUAL', value: userId }],
        limit: 100,
      });
      return items.sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso));
    }
  }

  async listBookingsByEvent(eventId: string): Promise<BookingRecord[]> {
    const items = await this.runQuery<BookingRecord>({
      collectionId: 'bookings',
      filters: [{ field: 'eventId', op: 'EQUAL', value: eventId }],
      limit: 200,
    });
    return items.sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso));
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    return this.runQuery<BookingRecord>({
      collectionId: 'bookings',
      orderBy: { field: 'createdAtIso', direction: 'DESCENDING' },
      limit: 200,
    });
  }

  async listBookingsPage(
    pageSize: number,
    cursorId?: string | null,
  ): Promise<{ items: BookingRecord[]; pagination: PaginationPageInfo }> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(pageSize)));
    let startAfterValues: unknown[] | undefined;

    if (cursorId) {
      const cursorDoc = await this.getDocument<BookingRecord>('bookings', cursorId);
      if (cursorDoc) {
        startAfterValues = [cursorDoc.data.createdAtIso];
      }
    }

    const fetched = await this.runQuery<BookingRecord>({
      collectionId: 'bookings',
      orderBy: { field: 'createdAtIso', direction: 'DESCENDING' },
      startAfterValues,
      limit: safeLimit + 1,
    });

    const hasMore = fetched.length > safeLimit;
    const items = hasMore ? fetched.slice(0, safeLimit) : fetched;

    return {
      items,
      pagination: {
        pageSize: safeLimit,
        hasMore,
        nextCursor: hasMore && items.length > 0 ? items[items.length - 1]!.id : null,
      },
    };
  }

  async getOverviewStats(nowIso: string = new Date().toISOString()): Promise<AdminOverviewStats> {
    const [totalEvents, upcomingEvents, totalBookings, confirmedBookings] = await Promise.all([
      this.runCountQuery('events'),
      this.runCountQuery('events', [{ field: 'dateTimeIso', op: 'GREATER_THAN', value: nowIso }]),
      this.runCountQuery('bookings'),
      this.runQuery<BookingRecord>({
        collectionId: 'bookings',
        filters: [{ field: 'status', op: 'EQUAL', value: 'confirmed' }],
      }),
    ]);

    let ticketsSold = 0;
    let confirmedRevenuePaise = 0;
    for (const item of confirmedBookings) {
      ticketsSold += Number(item.tickets ?? 0);
      confirmedRevenuePaise += Number(item.totalPricePaise ?? 0);
    }

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings: confirmedBookings.length,
      ticketsSold,
      confirmedRevenuePaise,
    };
  }

  async getBookingById(bookingId: string): Promise<BookingRecord | null> {
    const found = await this.getDocument<BookingRecord>('bookings', bookingId);
    return found ? found.data : null;
  }

  async findBookingByShortCode(shortCode: string): Promise<BookingRecord | null> {
    const clean = shortCode.trim().toLowerCase();
    if (!clean) {
      return null;
    }

    if (clean.length >= 8) {
      const exactItems = await this.runQuery<BookingRecord>({
        collectionId: 'bookings',
        filters: [{ field: 'shortPassCode', op: 'EQUAL', value: clean.slice(0, 8) }],
        limit: 5,
      });
      for (const record of exactItems) {
        if (record.id.replace(/^bkg_/, '').toLowerCase().startsWith(clean)) {
          return record;
        }
      }
    }

    const prefixStart = `bkg_${clean}`;
    const prefixEnd = `${prefixStart}\uf8ff`;
    const rangeItems = await this.runQuery<BookingRecord>({
      collectionId: 'bookings',
      filters: [
        { field: 'id', op: 'GREATER_THAN_OR_EQUAL', value: prefixStart },
        { field: 'id', op: 'LESS_THAN_OR_EQUAL', value: prefixEnd },
      ],
      limit: 5,
    });
    for (const record of rangeItems) {
      if (record.id.replace(/^bkg_/, '').toLowerCase().startsWith(clean)) {
        return record;
      }
    }
    return null;
  }

  async createBookingAtomic(
    user: PublicUser,
    eventId: string,
    tickets: number,
    tierRaw?: TicketTier,
  ): Promise<BookingRecord> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError(
        'Ticket count must be a whole number of at least 1.',
        'TICKET_COUNT_INVALID',
      );
    }

    const tierId = validateTicketTier(tierRaw);
    const foundEvent = await this.getDocument<EventRecord>('events', eventId);
    if (!foundEvent) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    const evt = foundEvent.data;

    if (new Date(evt.dateTimeIso).getTime() <= Date.now()) {
      throw new ValidationError('Cannot book tickets for a past event.', 'PAST_EVENT');
    }
    if (tickets > evt.seatsAvailable) {
      throw new ValidationError('Requested tickets exceed available seats.', 'INSUFFICIENT_SEATS');
    }

    const bill = calculateEventTierBill(evt, tierId, tickets);
    const now = new Date().toISOString();
    const bookingId = `bkg_${crypto.randomUUID()}`;

    const booking: BookingRecord = {
      id: bookingId,
      userId: user.uid,
      userEmail: user.email,
      userName: user.displayName,
      eventId: evt.id,
      eventCode: evt.eventCode,
      eventTitle: evt.title,
      eventVenue: evt.venue,
      ...(evt.googleMapsUrl ? { eventGoogleMapsUrl: evt.googleMapsUrl } : {}),
      eventCategory: evt.category,
      eventDateTimeIso: evt.dateTimeIso,
      tickets,
      tier: bill.tier,
      tierName: bill.tierName,
      unitPricePaise: bill.unitPricePaise,
      subtotalPaise: bill.subtotalPaise,
      convenienceFeePaise: bill.convenienceFeePaise,
      totalPricePaise: bill.totalPricePaise,
      entryQrPayload: buildEntryQrPayload({
        id: bookingId,
        eventCode: evt.eventCode,
        tickets,
        userEmail: user.email,
        tier: bill.tier,
      }),
      shortPassCode: buildShortPassCode(bookingId),
      status: 'confirmed',
      createdAtIso: now,
      cancelledAtIso: null,
      checkedInAtIso: null,
      checkedInBy: null,
    };

    const seatPatch = {
      seatsAvailable: evt.seatsAvailable - tickets,
      updatedAtIso: now,
    };

    try {
      await this.commitWrites([
        {
          update: {
            name: this.docName('events', eventId),
            fields: toFirestoreFields(seatPatch),
          },
          updateMask: { fieldPaths: ['seatsAvailable', 'updatedAtIso'] },
          ...(foundEvent.updateTime
            ? { currentDocument: { updateTime: foundEvent.updateTime } }
            : {}),
        },
        {
          currentDocument: { exists: false },
          update: {
            name: this.docName('bookings', bookingId),
            fields: toFirestoreFields(booking as unknown as Record<string, unknown>),
          },
        },
      ]);
    } catch (err) {
      if (isWriteConflictError(err)) {
        throw new ConflictError(
          'Seat availability changed while completing your booking. Please try again.',
          'CONCURRENT_UPDATE',
        );
      }
      throw err;
    }

    return booking;
  }

  async cancelBookingAtomic(userId: string, bookingId: string): Promise<BookingRecord> {
    const foundBooking = await this.getDocument<BookingRecord>('bookings', bookingId);
    if (!foundBooking) {
      throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
    }
    const booking = foundBooking.data;

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings.', 'FORBIDDEN');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError('This booking has already been cancelled.', 'ALREADY_CANCELLED');
    }

    const foundEvent = await this.getDocument<EventRecord>('events', booking.eventId);
    const evt = foundEvent ? foundEvent.data : null;

    const eventTimeMs = evt
      ? new Date(evt.dateTimeIso).getTime()
      : new Date(booking.eventDateTimeIso).getTime();
    if (eventTimeMs <= Date.now()) {
      throw new ValidationError(
        'Cannot cancel booking after the event has started.',
        'EVENT_ALREADY_STARTED',
      );
    }

    const now = new Date().toISOString();
    const writes: Array<Record<string, unknown>> = [];

    if (evt) {
      writes.push({
        update: {
          name: this.docName('events', booking.eventId),
          fields: toFirestoreFields({
            seatsAvailable: evt.seatsAvailable + booking.tickets,
            updatedAtIso: now,
          }),
        },
        updateMask: { fieldPaths: ['seatsAvailable', 'updatedAtIso'] },
        ...(foundEvent?.updateTime
          ? { currentDocument: { updateTime: foundEvent.updateTime } }
          : {}),
      });
    }

    const updatedBooking: BookingRecord = {
      ...booking,
      status: 'cancelled',
      cancelledAtIso: now,
    };
    writes.push({
      update: {
        name: this.docName('bookings', bookingId),
        fields: toFirestoreFields({
          status: 'cancelled',
          cancelledAtIso: now,
        }),
      },
      updateMask: { fieldPaths: ['status', 'cancelledAtIso'] },
      ...(foundBooking.updateTime
        ? { currentDocument: { updateTime: foundBooking.updateTime } }
        : {}),
    });

    try {
      await this.commitWrites(writes);
    } catch (err) {
      if (isWriteConflictError(err)) {
        throw new ConflictError(
          'Booking or seat count changed concurrently. Please refresh and try again.',
          'CONCURRENT_UPDATE',
        );
      }
      throw err;
    }
    return updatedBooking;
  }

  async markBookingCheckedIn(bookingId: string, adminUid: string): Promise<BookingRecord> {
    const found = await this.getDocument<BookingRecord>('bookings', bookingId);
    if (!found) {
      throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
    }
    const booking = found.data;
    if (booking.status === 'cancelled') {
      throw new ConflictError('Cannot check in a cancelled booking.', 'ALREADY_CANCELLED');
    }
    if (booking.checkedInAtIso) {
      return booking;
    }

    const checkedInAtIso = new Date().toISOString();
    const updated: BookingRecord = {
      ...booking,
      checkedInAtIso,
      checkedInBy: adminUid,
    };

    try {
      await this.commitWrites([
        {
          update: {
            name: this.docName('bookings', bookingId),
            fields: toFirestoreFields({ checkedInAtIso, checkedInBy: adminUid }),
          },
          updateMask: { fieldPaths: ['checkedInAtIso', 'checkedInBy'] },
          ...(found.updateTime ? { currentDocument: { updateTime: found.updateTime } } : {}),
        },
      ]);
    } catch (err) {
      if (isWriteConflictError(err)) {
        throw new ConflictError(
          'Check-in status changed concurrently. Please scan again.',
          'CONCURRENT_UPDATE',
        );
      }
      throw err;
    }

    return updated;
  }

  async checkInBookingAtomic(
    bookingId: string,
    adminUid: string,
    expectedMatch?: { eventCode?: string; email?: string },
  ): Promise<AtomicCheckInResult> {
    const found = await this.getDocument<BookingRecord>('bookings', bookingId);
    if (!found) {
      return { status: 'not_found' as const, booking: null };
    }
    const booking = found.data;
    if (expectedMatch) {
      if (
        (expectedMatch.eventCode &&
          expectedMatch.eventCode !== booking.eventCode.toUpperCase()) ||
        (expectedMatch.email && expectedMatch.email !== booking.userEmail.toLowerCase())
      ) {
        return { status: 'mismatch' as const, booking: null };
      }
    }
    if (booking.status === 'cancelled') {
      return { status: 'cancelled' as const, booking };
    }
    if (booking.checkedInAtIso) {
      return { status: 'already_checked_in' as const, booking };
    }

    const checkedInAtIso = new Date().toISOString();
    const updated: BookingRecord = {
      ...booking,
      checkedInAtIso,
      checkedInBy: adminUid,
    };

    try {
      await this.commitWrites([
        {
          update: {
            name: this.docName('bookings', bookingId),
            fields: toFirestoreFields({ checkedInAtIso, checkedInBy: adminUid }),
          },
          updateMask: { fieldPaths: ['checkedInAtIso', 'checkedInBy'] },
          ...(found.updateTime ? { currentDocument: { updateTime: found.updateTime } } : {}),
        },
      ]);
    } catch (err) {
      if (isWriteConflictError(err)) {
        const latest = await this.getDocument<BookingRecord>('bookings', bookingId);
        if (latest?.data.checkedInAtIso) {
          return { status: 'already_checked_in' as const, booking: latest.data };
        }
        throw new ConflictError(
          'Booking state changed concurrently. Please scan again.',
          'CONCURRENT_UPDATE',
        );
      }
      throw err;
    }

    return { status: 'checked_in' as const, booking: updated };
  }
}
