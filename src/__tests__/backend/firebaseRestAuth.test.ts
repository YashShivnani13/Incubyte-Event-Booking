// @vitest-environment node
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../../server/app.ts';
import { CachedAppStore } from '../../server/repositories/CachedAppStore.ts';
import { FirestoreRestStore } from '../../server/repositories/FirestoreRestStore.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';
import type { IFirebaseAuthProvider } from '../../server/services/firebaseAuthProvider.ts';
import {
  getCurrentFirebaseIdToken,
  runWithFirebaseIdToken,
  sealTokenSecret,
  unsealTokenSecret,
} from '../../server/services/firebaseRequestContext.ts';

describe('Authenticated Firebase REST Store & Request Token Context (TDD)', () => {
  it('seals and unseals refresh tokens with AES-256-GCM and rejects tampered payloads', () => {
    const secret = 'a'.repeat(64);
    const sealed = sealTokenSecret('rt_sample_token_123', secret);
    expect(sealed).not.toContain('rt_sample_token_123');
    expect(unsealTokenSecret(sealed, secret)).toBe('rt_sample_token_123');
    expect(unsealTokenSecret(`${sealed}x`, secret)).toBeNull();
    expect(unsealTokenSecret(sealed, 'b'.repeat(64))).toBeNull();
  });

  it('sends Authorization Bearer idToken on authenticated FirestoreRestStore calls and skips analytics write during user booking', async () => {
    const requests: Array<{ url: string; method: string; authHeader: string | null; body?: unknown }> = [];

    const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      const headers = new Headers(init?.headers);
      const authHeader = headers.get('Authorization');
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      requests.push({ url, method, authHeader, body });

      if (url.endsWith(':beginTransaction')) {
        return new Response(JSON.stringify({ transaction: 'tx_1' }), { status: 200 });
      }
      if (url.includes('/documents/events/evt_1')) {
        return new Response(
          JSON.stringify({
            name: 'projects/test-proj/databases/(default)/documents/events/evt_1',
            fields: {
              id: { stringValue: 'evt_1' },
              eventCode: { stringValue: 'EVT-1' },
              title: { stringValue: 'Concert Night' },
              venue: { stringValue: 'Mumbai' },
              googleMapsUrl: { stringValue: '' },
              stageLineup: { stringValue: '' },
              venueAbout: { stringValue: '' },
              category: { stringValue: 'concert' },
              description: { stringValue: 'Live show' },
              imageUrl: { stringValue: '' },
              dateTimeIso: { stringValue: new Date(Date.now() + 86_400_000).toISOString() },
              ticketPricePaise: { integerValue: '100000' },
              ticketTiers: {
                arrayValue: {
                  values: [
                    {
                      mapValue: {
                        fields: {
                          id: { stringValue: 'silver' },
                          name: { stringValue: 'Silver Standard' },
                          pricePaise: { integerValue: '100000' },
                        },
                      },
                    },
                  ],
                },
              },
              totalSeats: { integerValue: '50' },
              seatsAvailable: { integerValue: '50' },
              createdBy: { stringValue: 'admin_1' },
              createdAtIso: { stringValue: '2026-01-01T00:00:00.000Z' },
              updatedAtIso: { stringValue: '2026-01-01T00:00:00.000Z' },
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith(':commit')) {
        return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: { message: 'Unhandled mock URL' } }), { status: 404 });
    });

    const restStore = new FirestoreRestStore(
      {
        apiKey: 'k',
        authDomain: 'test.firebaseapp.com',
        projectId: 'test-proj',
        storageBucket: 'test.appspot.com',
        messagingSenderId: '1',
        appId: '1:1:web:1',
      },
      mockFetch as unknown as typeof fetch,
    );

    const booking = await runWithFirebaseIdToken('fb_id_tok_user_1', () =>
      restStore.createBookingAtomic(
        {
          uid: 'user_1',
          email: 'user@example.com',
          displayName: 'Test User',
          role: 'user',
          createdAtIso: '2026-01-01T00:00:00.000Z',
          updatedAtIso: '2026-01-01T00:00:00.000Z',
        },
        'evt_1',
        2,
        'silver',
      ),
    );

    expect(booking.tickets).toBe(2);
    expect(requests.every((r) => r.authHeader === 'Bearer fb_id_tok_user_1')).toBe(true);
    expect(requests.some((r) => r.url.endsWith(':beginTransaction'))).toBe(false);

    const commitReq = requests.find((r) => r.url.endsWith(':commit'));
    expect(commitReq).toBeDefined();
    const body = commitReq!.body as {
      transaction?: string;
      writes: Array<{ update?: { name?: string }; updateMask?: { fieldPaths?: string[] } }>;
    };
    expect(body.transaction).toBeUndefined();
    const writes = body.writes;
    // Must only write event seat decrement + booking create; must NOT write analytics/overview
    expect(writes.some((w) => w.update?.name?.includes('/analytics/'))).toBe(false);
    expect(writes.every((w) => w.update?.name?.includes('/databases/(default)/documents/'))).toBe(true);
    expect(writes.some((w) => w.update?.name?.includes('%28default%29'))).toBe(false);
    const eventWrite = writes.find((w) => w.update?.name?.includes('/events/evt_1'));
    expect(eventWrite?.updateMask?.fieldPaths).toEqual(['seatsAvailable', 'updatedAtIso']);
  });

  it('uses unencoded (default) resource paths for event creation/deletion and maps write conflicts to ConflictError', async () => {
    const commitBodies: Array<{ writes: Array<{ update?: { name?: string }; delete?: string }> }> = [];
    let shouldConflictOnCommit = false;

    const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;

      if (url.includes('/documents/eventCodes/')) {
        return new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 });
      }
      if (url.includes('/documents/events/evt_existing')) {
        return new Response(
          JSON.stringify({
            name: 'projects/test-proj/databases/(default)/documents/events/evt_existing',
            updateTime: '2026-01-01T00:00:00.000Z',
            fields: {
              id: { stringValue: 'evt_existing' },
              eventCode: { stringValue: 'MUM-99' },
              title: { stringValue: 'Existing Show' },
              venue: { stringValue: 'Mumbai' },
              category: { stringValue: 'concert' },
              description: { stringValue: 'Acoustic evening' },
              dateTimeIso: { stringValue: new Date(Date.now() + 86_400_000).toISOString() },
              ticketPricePaise: { integerValue: '50000' },
              totalSeats: { integerValue: '100' },
              seatsAvailable: { integerValue: '100' },
              createdBy: { stringValue: 'admin_1' },
              createdAtIso: { stringValue: '2026-01-01T00:00:00.000Z' },
              updatedAtIso: { stringValue: '2026-01-01T00:00:00.000Z' },
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith(':runQuery')) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.endsWith(':commit')) {
        commitBodies.push(body);
        if (shouldConflictOnCommit) {
          return new Response(
            JSON.stringify({ error: { status: 'ALREADY_EXISTS', message: 'Document exists' } }),
            { status: 409 },
          );
        }
        return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: { message: 'Unhandled mock URL' } }), { status: 404 });
    });

    const restStore = new FirestoreRestStore(
      {
        apiKey: 'k',
        authDomain: 'test.firebaseapp.com',
        projectId: 'test-proj',
        storageBucket: 'test.appspot.com',
        messagingSenderId: '1',
        appId: '1:1:web:1',
      },
      mockFetch as unknown as typeof fetch,
    );

    const created = await runWithFirebaseIdToken('fb_admin_tok', () =>
      restStore.createEvent('admin_1', {
        eventCode: 'MUM-NEW-1',
        title: 'New Show',
        venue: 'Mumbai',
        googleMapsUrl: '',
        stageLineup: '',
        venueAbout: '',
        category: 'concert',
        description: 'Live concert night',
        imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
        dateTimeIso: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPricePaise: 50000,
        ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 50000 }],
        totalSeats: 100,
      }),
    );

    expect(created.eventCode).toBe('MUM-NEW-1');
    expect(commitBodies[0]!.writes[0]!.update?.name).toBe(
      'projects/test-proj/databases/(default)/documents/eventCodes/MUM-NEW-1',
    );
    expect(commitBodies[0]!.writes[1]!.update?.name).toMatch(
      /^projects\/test-proj\/databases\/\(default\)\/documents\/events\/evt_/,
    );

    await runWithFirebaseIdToken('fb_admin_tok', () => restStore.deleteEvent('evt_existing'));
    expect(commitBodies[1]!.writes).toEqual([
      { delete: 'projects/test-proj/databases/(default)/documents/events/evt_existing' },
      { delete: 'projects/test-proj/databases/(default)/documents/eventCodes/MUM-99' },
    ]);

    shouldConflictOnCommit = true;
    await expect(
      runWithFirebaseIdToken('fb_admin_tok', () =>
        restStore.createEvent('admin_1', {
          eventCode: 'MUM-NEW-2',
          title: 'Race Show',
          venue: 'Mumbai',
          googleMapsUrl: '',
          stageLineup: '',
          venueAbout: '',
          category: 'concert',
          description: 'Live concert night',
          imageUrl: '/src/assets/images/concert_mumbai_garden_1797074065550.jpg',
          dateTimeIso: new Date(Date.now() + 86_400_000).toISOString(),
          ticketPricePaise: 50000,
          ticketTiers: [{ id: 'silver', name: 'Silver Standard', pricePaise: 50000 }],
          totalSeats: 100,
        }),
      ),
    ).rejects.toMatchObject({ code: 'EVENT_CODE_EXISTS', statusCode: 409 });
  });

  it('propagates Firebase idToken from login/register/demo into downstream requests via session token & refresh', async () => {
    const baseStore = new LocalJsonStore({ filePath: null });
    const seenTokens: Array<string | undefined> = [];

    const origListBookingsByUser = baseStore.listBookingsByUser.bind(baseStore);
    vi.spyOn(baseStore, 'listBookingsByUser').mockImplementation(async (uid) => {
      seenTokens.push(getCurrentFirebaseIdToken());
      return origListBookingsByUser(uid);
    });

    const getByEmailSpy = vi.spyOn(baseStore, 'getUserByEmail');

    const mockAuth: IFirebaseAuthProvider = {
      async signUp({ email, displayName }) {
        return {
          uid: `fb_${email.split('@')[0]}`,
          email,
          displayName,
          idToken: 'id_tok_signup_1',
          refreshToken: 'rt_signup_1',
        };
      },
      async signInWithPassword({ email }) {
        return {
          uid: `fb_${email.split('@')[0]}`,
          email,
          displayName: 'Demo Member',
          idToken: 'id_tok_signin_1',
          refreshToken: 'rt_signin_1',
        };
      },
      async updateProfile() {},
      async refreshIdToken(refreshToken) {
        return {
          idToken: `refreshed_${refreshToken}`,
          refreshToken,
          uid: 'fb_newbuyer',
          expiresInSec: 3600,
        };
      },
    };

    const app = createApiApp({
      store: baseStore,
      sessionSecret: 'test-secret-for-encryption',
      storageBackendLabel: 'firestore-cloud',
      firebaseAuth: mockAuth,
    });

    const regRes = await request(app).post('/api/auth/register').send({
      displayName: 'New Buyer',
      email: 'newbuyer@example.com',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    // Must NOT issue unauthenticated getUserByEmail query before Firebase signUp
    expect(getByEmailSpy).not.toHaveBeenCalled();

    const bookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    expect(bookingsRes.status).toBe(200);
    expect(seenTokens[0]).toBe('id_tok_signup_1');

    // Demo login also receives an active Firebase idToken
    const demoRes = await request(app).post('/api/auth/demo').send({});
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.user.role).toBe('user');

    const demoBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${demoRes.body.token}`);
    expect(demoBookingsRes.status).toBe(200);
    expect(seenTokens[1]).toBe('id_tok_signin_1');
  });

  it('ignores stale/failing session lookups on /api/auth/me and allows /api/auth/login with multi-value proxy headers', async () => {
    const baseStore = new LocalJsonStore({ filePath: null });
    const cachedStore = new CachedAppStore(baseStore);
    const mockAuth: IFirebaseAuthProvider = {
      async signUp({ email, displayName }) {
        return {
          uid: `fb_${email.split('@')[0]}`,
          email,
          displayName,
          idToken: 'id_tok_signup',
          refreshToken: 'rt_signup',
        };
      },
      async signInWithPassword({ email }) {
        return {
          uid: `fb_${email.split('@')[0]}`,
          email,
          displayName: 'Member',
          idToken: 'id_tok_signin',
          refreshToken: 'rt_signin',
        };
      },
      async updateProfile() {},
      async refreshIdToken() {
        throw Object.assign(new Error('Token revoked'), { code: 'UNAUTHORIZED' });
      },
    };

    const app = createApiApp({
      store: cachedStore,
      sessionSecret: 'test-secret-for-encryption',
      storageBackendLabel: 'firestore-cloud',
      firebaseAuth: mockAuth,
    });

    const regRes = await request(app).post('/api/auth/register').send({
      displayName: 'First User',
      email: 'first@example.com',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);

    // Simulate getUserById failing with Firestore permission-denied for a stale session token
    vi.spyOn(cachedStore, 'getUserById').mockRejectedValueOnce(
      Object.assign(new Error('Missing or insufficient permissions.'), {
        code: 'permission-denied',
      }),
    );

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toBeNull();

    // Login still works even when sending a stale Authorization header and comma-separated X-Forwarded-Proto
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-Proto', 'https, http')
      .set('Authorization', `Bearer ${regRes.body.token}`)
      .send({
        email: 'first@example.com',
        password: 'Password123',
      });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('first@example.com');
    const setCookie = String(loginRes.headers['set-cookie'] ?? '');
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('SameSite=None');
  });
});
