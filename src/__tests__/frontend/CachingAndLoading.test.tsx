import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { ApiCache } from '../../client/api/apiCache.ts';
import { HttpApiClient } from '../../client/api/httpClient.ts';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';
import type { IApiClient } from '../../client/api/types.ts';
import type { EventRecord, PublicUser } from '../../shared/types.ts';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('Client Caching & Loading Spinners (TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('ApiCache & HttpApiClient Caching', () => {
    it('caches GET requests within TTL, deduplicates concurrent calls, invalidates on mutations, and clears on logout', async () => {
      const sampleEvent: EventRecord = {
        id: 'evt_1',
        eventCode: 'CON-1',
        title: 'Acoustic Sunset',
        venue: 'Mumbai Lawn',
        category: 'concert',
        description: 'Live concert',
        imageUrl: '',
        dateTimeIso: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPricePaise: 100000,
        totalSeats: 100,
        seatsAvailable: 100,
        createdBy: 'adm_1',
        createdAtIso: new Date().toISOString(),
        updatedAtIso: new Date().toISOString(),
      };

      const sampleUser: PublicUser = {
        uid: 'usr_1',
        email: 'user@stagepass.local',
        displayName: 'Aarav',
        role: 'user',
        createdAtIso: new Date().toISOString(),
        updatedAtIso: new Date().toISOString(),
      };

      let seatsLeft = 100;
      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = (init?.method ?? 'GET').toUpperCase();

        if (url === '/api/events' && method === 'GET') {
          return new Response(
            JSON.stringify({ events: [{ ...sampleEvent, seatsAvailable: seatsLeft }] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/events/evt_1' && method === 'GET') {
          return new Response(
            JSON.stringify({ event: { ...sampleEvent, seatsAvailable: seatsLeft } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/bookings/me' && method === 'GET') {
          return new Response(JSON.stringify({ bookings: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url === '/api/bookings' && method === 'POST') {
          seatsLeft -= 2;
          return new Response(
            JSON.stringify({
              booking: {
                id: 'bkg_1',
                userId: sampleUser.uid,
                userEmail: sampleUser.email,
                userName: sampleUser.displayName,
                eventId: 'evt_1',
                eventCode: 'CON-1',
                eventTitle: 'Acoustic Sunset',
                eventVenue: 'Mumbai Lawn',
                eventCategory: 'concert',
                eventDateTimeIso: sampleEvent.dateTimeIso,
                tickets: 2,
                tier: 'silver',
                tierName: 'Silver Standard',
                unitPricePaise: 100000,
                subtotalPaise: 200000,
                convenienceFeePaise: 0,
                totalPricePaise: 200000,
                status: 'confirmed',
                createdAtIso: new Date().toISOString(),
                cancelledAtIso: null,
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/auth/me' && method === 'GET') {
          return new Response(JSON.stringify({ user: sampleUser }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url === '/api/auth/logout' && method === 'POST') {
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({}), { status: 404 });
      });

      vi.stubGlobal('fetch', fetchMock);

      const client = new HttpApiClient(new ApiCache());

      // Concurrent listEvents calls deduplicate into a single fetch
      const [listA, listB] = await Promise.all([client.listEvents({}), client.listEvents({})]);
      expect(listA).toHaveLength(1);
      expect(listB).toHaveLength(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Subsequent cached call within TTL does not trigger fetch
      const listC = await client.listEvents({});
      expect(listC[0]?.seatsAvailable).toBe(100);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // getEvent caches too
      await client.getEvent('evt_1');
      await client.getEvent('evt_1');
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Mutation invalidates event & booking caches so next reads fetch fresh seats
      await client.bookTickets('evt_1', 2, 'silver');
      const updatedEvent = await client.getEvent('evt_1');
      expect(updatedEvent.seatsAvailable).toBe(98);
      const updatedList = await client.listEvents({});
      expect(updatedList[0]?.seatsAvailable).toBe(98);

      // getSessionUser caches and clears completely on logout
      await client.getSessionUser();
      await client.getSessionUser();
      const meCallsBeforeLogout = fetchMock.mock.calls.filter(
        (call) => String(call[0]) === '/api/auth/me',
      ).length;
      expect(meCallsBeforeLogout).toBe(1);

      await client.logout();
      await client.getSessionUser();
      const meCallsAfterLogout = fetchMock.mock.calls.filter(
        (call) => String(call[0]) === '/api/auth/me',
      ).length;
      expect(meCallsAfterLogout).toBe(2);
    });

    it('throws API_UNAVAILABLE when the server responds with HTML instead of JSON', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response('<!doctype html><html><body>Static SPA</body></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html' },
          }),
        ),
      );

      const client = new HttpApiClient(new ApiCache());
      await expect(client.login('user@example.com', 'Password123')).rejects.toMatchObject({
        code: 'API_UNAVAILABLE',
      });
    });
  });

  describe('Loading Spinners Across All Loading States', () => {
    it('shows a loading spinner during auth initialization, page loads, and action submissions', async () => {
      const user = userEvent.setup();
      const base = createInMemoryApiClient();

      const sessionGate = deferred<PublicUser | null>();
      const eventsGate = deferred<EventRecord[]>();
      const detailGate = deferred<EventRecord>();
      const bookingsGate = deferred<Awaited<ReturnType<IApiClient['listMyBookings']>>>();

      let delayEvents = false;
      let delayDetail = false;
      let delayBookings = false;

      const wrappedApi: IApiClient = {
        ...base,
        getSessionUser: () => sessionGate.promise,
        login: (email, password) => base.login(email, password),
        demoUserLogin: () => base.demoUserLogin(),
        register: (input) => base.register(input),
        logout: () => base.logout(),
        updateProfile: (input) => base.updateProfile(input),
        listEvents: async (filters) => {
          if (delayEvents) {
            return eventsGate.promise;
          }
          return base.listEvents(filters);
        },
        getEvent: async (eventId) => {
          if (delayDetail) {
            return detailGate.promise;
          }
          return base.getEvent(eventId);
        },
        listMyBookings: async () => {
          if (delayBookings) {
            return bookingsGate.promise;
          }
          return base.listMyBookings();
        },
        createEvent: (input) => base.createEvent(input),
        updateEvent: (id, patch) => base.updateEvent(id, patch),
        adjustSeats: (id, delta) => base.adjustSeats(id, delta),
        deleteEvent: (id) => base.deleteEvent(id),
        bookTickets: (id, tickets, tier) => base.bookTickets(id, tickets, tier),
        listEventBookings: (id) => base.listEventBookings(id),
        verifyEntryQr: (payload, markCheckedIn) => base.verifyEntryQr(payload, markCheckedIn),
        cancelBooking: (id) => base.cancelBooking(id),
        getAdminOverview: (opts) => base.getAdminOverview(opts),
      };

      render(
        <MemoryRouter initialEntries={['/']}>
          <StagepassRoot apiClient={wrappedApi} />
        </MemoryRouter>,
      );

      // 1. Initial auth check shows loading spinner
      expect(await screen.findByTestId('loading-spinner')).toBeInTheDocument();

      // Resolve auth session as null -> AuthPage renders
      sessionGate.resolve(null);
      await screen.findByRole('heading', { name: /welcome back/i });

      // 2. Sign in and pause EventsPage loading
      delayEvents = true;
      await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.local');
      await user.type(screen.getByLabelText(/^password$/i), 'User@123');
      await user.click(screen.getByRole('button', { name: /^sign in$/i }));

      expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();

      const seededEvents = await base.listEvents({});
      eventsGate.resolve(seededEvents);
      expect(await screen.findByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();

      // 3. Navigate to EventDetailPage and pause getEvent loading
      delayEvents = false;
      delayDetail = true;
      await user.click(screen.getByRole('link', { name: /monsoon strings & acoustic evening/i }));
      expect(await screen.findByTestId('loading-spinner')).toBeInTheDocument();

      detailGate.resolve(seededEvents[0]!);
      expect(
        await screen.findByRole('heading', { name: /monsoon strings & acoustic evening/i }),
      ).toBeInTheDocument();

      // 4. Navigate to BookingsPage and pause listMyBookings loading
      delayDetail = false;
      delayBookings = true;
      const header = screen.getByRole('banner');
      await user.click(within(header).getByRole('link', { name: /my bookings/i }));
      expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();

      bookingsGate.resolve([]);
      await waitFor(() => {
        expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument();
      });
    });
  });
});
