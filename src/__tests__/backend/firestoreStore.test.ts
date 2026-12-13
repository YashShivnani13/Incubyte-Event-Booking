// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError } from '../../shared/errors.ts';

const firestoreMock = vi.hoisted(() => ({
  collection: vi.fn((_db: unknown, name: string) => ({ __type: 'collection', name })),
  doc: vi.fn((_db: unknown, name: string, id: string) => ({ __type: 'doc', name, id })),
  query: vi.fn((target: unknown, ...constraints: unknown[]) => ({
    __type: 'query',
    target,
    constraints,
  })),
  where: vi.fn((field: string, op: string, value: unknown) => ({ __type: 'where', field, op, value })),
  orderBy: vi.fn((field: string, dir: string) => ({ __type: 'orderBy', field, dir })),
  limit: vi.fn((n: number) => ({ __type: 'limit', n })),
  startAfter: vi.fn((snap: unknown) => ({ __type: 'startAfter', snap })),
  increment: vi.fn((n: number) => ({ __type: 'increment', n })),
  sum: vi.fn((field: string) => ({ __type: 'sum', field })),
  getAggregateFromServer: vi.fn(),
  getCountFromServer: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  runTransaction: vi.fn(),
  writeBatch: vi.fn(),
  getFirestore: vi.fn(),
}));

vi.mock('firebase/firestore', () => firestoreMock);

import { FirestoreStore } from '../../server/repositories/FirestoreStore.ts';

describe('FirestoreStore composite-index avoidance & fallbacks (TDD)', () => {
  const fakeDb = {} as never;
  let store: FirestoreStore;

  beforeEach(() => {
    vi.clearAllMocks();
    store = new FirestoreStore(fakeDb);
    firestoreMock.setDoc.mockResolvedValue(undefined);
  });

  it('computes getOverviewStats backfill without composite getAggregateFromServer/sum queries', async () => {
    firestoreMock.getDoc.mockResolvedValue({
      exists: () => false,
      data: () => undefined,
    });

    firestoreMock.getCountFromServer.mockImplementation(async (target: { target?: { name: string }; name?: string }) => {
      const colName = target?.target?.name ?? target?.name;
      if (colName === 'events' && target.target) {
        return { data: () => ({ count: 4 }) }; // upcoming
      }
      if (colName === 'events') {
        return { data: () => ({ count: 6 }) }; // totalEvents
      }
      return { data: () => ({ count: 5 }) }; // totalBookings
    });

    firestoreMock.getDocs.mockResolvedValue({
      size: 2,
      empty: false,
      docs: [
        { data: () => ({ id: 'bkg_1', status: 'confirmed', tickets: 2, totalPricePaise: 150000 }) },
        { data: () => ({ id: 'bkg_2', status: 'confirmed', tickets: 3, totalPricePaise: 300000 }) },
      ],
    });

    const stats = await store.getOverviewStats('2026-12-13T00:00:00.000Z');

    expect(firestoreMock.getAggregateFromServer).not.toHaveBeenCalled();
    expect(firestoreMock.sum).not.toHaveBeenCalled();
    expect(stats).toEqual({
      totalEvents: 6,
      upcomingEvents: 4,
      totalBookings: 5,
      confirmedBookings: 2,
      ticketsSold: 5,
      confirmedRevenuePaise: 450000,
    });
    expect(firestoreMock.setDoc).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'analytics', id: 'overview' }),
      expect.objectContaining({
        initialized: true,
        confirmedBookings: 2,
        ticketsSold: 5,
        confirmedRevenuePaise: 450000,
      }),
    );
  });

  it('uses initialized analytics/overview fast path without querying bookings collection', async () => {
    firestoreMock.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        initialized: true,
        totalEvents: 8,
        totalBookings: 12,
        confirmedBookings: 10,
        ticketsSold: 24,
        confirmedRevenuePaise: 960000,
      }),
    });
    firestoreMock.getCountFromServer.mockResolvedValue({ data: () => ({ count: 5 }) });

    const stats = await store.getOverviewStats('2026-12-13T00:00:00.000Z');

    expect(stats).toEqual({
      totalEvents: 8,
      upcomingEvents: 5,
      totalBookings: 12,
      confirmedBookings: 10,
      ticketsSold: 24,
      confirmedRevenuePaise: 960000,
    });
    expect(firestoreMock.getDocs).not.toHaveBeenCalled();
    expect(firestoreMock.getAggregateFromServer).not.toHaveBeenCalled();
  });

  it('falls back gracefully on failed-precondition in deleteEvent and still blocks confirmed bookings', async () => {
    firestoreMock.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ id: 'evt_1', eventCode: 'CODE1' }),
    });

    const batchDelete = vi.fn();
    const batchSet = vi.fn();
    const batchCommit = vi.fn().mockResolvedValue(undefined);
    firestoreMock.writeBatch.mockReturnValue({
      delete: batchDelete,
      set: batchSet,
      commit: batchCommit,
    });

    // First call (composite eventId + status query) throws failed-precondition; fallback single-field query returns confirmed booking
    firestoreMock.getDocs
      .mockRejectedValueOnce(Object.assign(new Error('The query requires an index.'), { code: 'failed-precondition' }))
      .mockResolvedValueOnce({
        empty: false,
        docs: [{ data: () => ({ id: 'bkg_c', eventId: 'evt_1', status: 'confirmed' }) }],
      });

    await expect(store.deleteEvent('evt_1')).rejects.toThrow(ConflictError);
    expect(batchCommit).not.toHaveBeenCalled();

    // When fallback returns only cancelled bookings, delete proceeds cleanly
    firestoreMock.getDocs
      .mockRejectedValueOnce(Object.assign(new Error('The query requires an index.'), { code: 'failed-precondition' }))
      .mockResolvedValueOnce({
        empty: false,
        docs: [{ data: () => ({ id: 'bkg_x', eventId: 'evt_1', status: 'cancelled' }) }],
      });

    await store.deleteEvent('evt_1');
    expect(batchCommit).toHaveBeenCalledTimes(1);
  });

  it('falls back gracefully on failed-precondition in listBookingsByUser and sorts descending by createdAtIso', async () => {
    firestoreMock.getDocs
      .mockRejectedValueOnce(Object.assign(new Error('The query requires an index.'), { code: 'failed-precondition' }))
      .mockResolvedValueOnce({
        docs: [
          { data: () => ({ id: 'bkg_old', userId: 'u1', createdAtIso: '2026-01-01T10:00:00.000Z' }) },
          { data: () => ({ id: 'bkg_new', userId: 'u1', createdAtIso: '2026-02-01T10:00:00.000Z' }) },
        ],
      });

    const items = await store.listBookingsByUser('u1');
    expect(items.map((b) => b.id)).toEqual(['bkg_new', 'bkg_old']);
  });
});
