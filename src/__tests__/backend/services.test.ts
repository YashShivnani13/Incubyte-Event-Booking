// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from '../../shared/errors.ts';
import { LocalJsonStore } from '../../server/repositories/LocalJsonStore.ts';
import { AuthService } from '../../server/services/AuthService.ts';
import {
  FirebaseIdentityToolkitProvider,
  type IFirebaseAuthProvider,
} from '../../server/services/firebaseAuthProvider.ts';
import { EventService } from '../../server/services/EventService.ts';
import { BookingService } from '../../server/services/BookingService.ts';
import { hashPassword } from '../../server/services/passwordHash.ts';

describe('Backend Domain Services (TDD Red-Green-Refactor)', () => {
  let store: LocalJsonStore;
  let authService: AuthService;
  let eventService: EventService;
  let bookingService: BookingService;
  let adminId: string;

  const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  const pastIso = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

  beforeEach(async () => {
    store = new LocalJsonStore({ filePath: null });
    authService = new AuthService(store, 'test-session-secret');
    eventService = new EventService(store, store, store);
    bookingService = new BookingService(store, store, store);

    const admin = await store.seedAdmin({
      email: 'admin@stagepass.local',
      displayName: 'Stagepass Admin',
      passwordPlain: 'Admin@123',
    });
    adminId = admin.uid;
  });

  it('registers users strictly with role user, rejects duplicates, and authenticates credentials', async () => {
    const reg = await authService.register({
      displayName: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'UserPass123',
    });

    expect(reg.user.role).toBe('user');
    expect('passwordHash' in reg.user).toBe(false);

    await expect(
      authService.register({
        displayName: 'Duplicate',
        email: 'aarav@example.com',
        password: 'UserPass123',
      }),
    ).rejects.toThrow(ConflictError);

    await expect(authService.login('aarav@example.com', 'WrongPass')).rejects.toThrow(
      UnauthorizedError,
    );

    const loggedIn = await authService.login('aarav@example.com', 'UserPass123');
    expect(loggedIn.user.uid).toBe(reg.user.uid);
  });

  it('allows only admins to create, update, delete, and increase/decrease seats on events', async () => {
    const userSession = await authService.register({
      displayName: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'UserPass123',
    });

    await expect(
      eventService.createEvent(userSession.user.uid, {
        eventCode: 'USER-01',
        title: 'Unauthorized Event',
        venue: 'Hall A',
        category: 'concert',
        description: 'Should be blocked.',
        dateTimeIso: futureIso(5),
        ticketPricePaise: 50000,
        totalSeats: 20,
      }),
    ).rejects.toThrow(ForbiddenError);

    const created = await eventService.createEvent(adminId, {
      eventCode: 'MUM-LIVE',
      title: 'Indie Monsoon Concert',
      venue: 'NCPA Mumbai',
      category: 'concert',
      description: 'Live acoustic evening by the sea.',
      stageLineup: 'Ananya & Trio',
      venueAbout: 'Harbourfront acoustic theatre.',
      dateTimeIso: futureIso(7),
      ticketPricePaise: 120000,
      totalSeats: 50,
    });

    expect(created.seatsAvailable).toBe(50);
    expect(created.totalSeats).toBe(50);
    expect(created.stageLineup).toBe('Ananya & Trio');
    expect(created.venueAbout).toBe('Harbourfront acoustic theatre.');

    // Increase seats by 30
    const increased = await eventService.adjustSeats(adminId, created.id, 30);
    expect(increased.seatsAvailable).toBe(80);
    expect(increased.totalSeats).toBe(80);

    // Decrease seats by 20
    const decreased = await eventService.adjustSeats(adminId, created.id, -20);
    expect(decreased.seatsAvailable).toBe(60);
    expect(decreased.totalSeats).toBe(60);

    // Reject zero delta or decreasing beyond seatsAvailable
    await expect(eventService.adjustSeats(adminId, created.id, 0)).rejects.toThrow(ValidationError);
    await expect(eventService.adjustSeats(adminId, created.id, -61)).rejects.toThrow(
      ValidationError,
    );

    // Update event details
    const updated = await eventService.updateEvent(adminId, created.id, {
      title: 'Indie Monsoon Concert Finale',
      ticketPricePaise: 149900,
      stageLineup: 'Ananya & Guests',
    });
    expect(updated.title).toBe('Indie Monsoon Concert Finale');
    expect(updated.ticketPricePaise).toBe(149900);
    expect(updated.stageLineup).toBe('Ananya & Guests');
    expect(updated.venueAbout).toBe('Harbourfront acoustic theatre.');
  });

  it('filters upcoming events by keyword, category, date range, and price range', async () => {
    await eventService.createEvent(adminId, {
      eventCode: 'CON-1',
      title: 'Sitar & Synth Live',
      venue: 'Mumbai Arena',
      category: 'concert',
      description: 'Fusion concert.',
      dateTimeIso: futureIso(2),
      ticketPricePaise: 99900,
      totalSeats: 100,
    });
    await eventService.createEvent(adminId, {
      eventCode: 'TECH-2',
      title: 'Cloud Builders Day',
      venue: 'Bengaluru Hub',
      category: 'conference',
      description: 'Engineering talks.',
      dateTimeIso: futureIso(6),
      ticketPricePaise: 249900,
      totalSeats: 200,
    });
    await store.seedRawEvent({
      eventCode: 'OLD-1',
      title: 'Past Match',
      venue: 'Delhi Stadium',
      category: 'sports',
      description: 'Already finished.',
      dateTimeIso: pastIso(2),
      ticketPricePaise: 50000,
      totalSeats: 40,
      seatsAvailable: 10,
      createdBy: adminId,
    });

    const upcoming = await eventService.listUpcomingEvents({});
    expect(upcoming.map((e) => e.eventCode)).toEqual(['CON-1', 'TECH-2']);

    const filtered = await eventService.listUpcomingEvents({
      query: 'mumbai',
      category: 'concert',
      maxPricePaise: 150000,
    });
    expect(filtered.map((e) => e.eventCode)).toEqual(['CON-1']);
  });

  it('books multiple tickets atomically, prevents overbooking, and cancels before start', async () => {
    const userA = await authService.register({
      displayName: 'Kabir',
      email: 'kabir@example.com',
      password: 'UserPass123',
    });
    const userB = await authService.register({
      displayName: 'Meera',
      email: 'meera@example.com',
      password: 'UserPass123',
    });

    const evt = await eventService.createEvent(adminId, {
      eventCode: 'THEA-9',
      title: 'Classical Stage Play',
      venue: 'Prithvi Theatre',
      category: 'theatre',
      description: 'Two-act play.',
      dateTimeIso: futureIso(4),
      ticketPricePaise: 75000,
      totalSeats: 10,
    });

    const booking = await bookingService.bookTickets(userA.user.uid, evt.id, 4);
    expect(booking.tickets).toBe(4);
    expect(booking.totalPricePaise).toBe(300000);
    expect((await eventService.getEventById(evt.id))?.seatsAvailable).toBe(6);

    // Admin cannot delete an event with confirmed bookings
    await expect(eventService.deleteEvent(adminId, evt.id)).rejects.toThrow(ConflictError);

    // Another user cannot cancel someone else's booking
    await expect(bookingService.cancelBooking(userB.user.uid, booking.id)).rejects.toThrow(
      ForbiddenError,
    );

    // Owner cancels booking before event start -> seats restored
    const cancelled = await bookingService.cancelBooking(userA.user.uid, booking.id);
    expect(cancelled.status).toBe('cancelled');
    expect((await eventService.getEventById(evt.id))?.seatsAvailable).toBe(10);

    // Double cancellation rejected
    await expect(bookingService.cancelBooking(userA.user.uid, booking.id)).rejects.toThrow(
      ConflictError,
    );

    // Now event deletion succeeds
    await expect(eventService.deleteEvent(adminId, evt.id)).resolves.toBeUndefined();
  });

  it('updates user display name securely without changing email and computes tiered booking totals', async () => {
    const userA = await authService.register({
      displayName: 'Ananya',
      email: 'ananya@example.com',
      password: 'UserPass123',
    });

    const updatedUser = await authService.updateProfile(userA.user.uid, {
      displayName: 'Ananya Rao',
    });
    expect(updatedUser.displayName).toBe('Ananya Rao');
    expect(updatedUser.email).toBe('ananya@example.com');
    expect(updatedUser.role).toBe('user');

    const evt = await eventService.createEvent(adminId, {
      eventCode: 'GALA-1',
      title: 'Symphony Gala',
      venue: 'NCPA Mumbai',
      category: 'concert',
      description: 'Orchestral evening.',
      dateTimeIso: futureIso(5),
      ticketPricePaise: 100000,
      totalSeats: 20,
    });

    const vipBooking = await bookingService.bookTickets(userA.user.uid, evt.id, 2, 'vip');
    expect(vipBooking.tier).toBe('vip');
    expect(vipBooking.unitPricePaise).toBe(220000);
    expect(vipBooking.totalPricePaise).toBe(440000);
    expect(vipBooking.entryQrPayload).toContain('GALA-1');
    expect(vipBooking.entryQrPayload).toContain('VIP');
  });

  it('blocks admins from booking tickets, lists event attendees for admins, and verifies QR check-in', async () => {
    const attendee = await authService.register({
      displayName: 'Vikram Joshi',
      email: 'vikram@example.com',
      password: 'UserPass123',
    });

    const evt = await eventService.createEvent(adminId, {
      eventCode: 'CUST-1',
      title: 'Indie Courtyard Set',
      venue: 'Pune Amphitheatre',
      googleMapsUrl: 'https://maps.google.com/?q=Pune',
      category: 'concert',
      description: 'Custom tier test event.',
      dateTimeIso: futureIso(5),
      ticketPricePaise: 60000,
      ticketTiers: [
        { id: 'lawn', name: 'Lawn Pass', pricePaise: 60000 },
        { id: 'backstage', name: 'Backstage Deck', pricePaise: 240000 },
      ],
      totalSeats: 30,
    });

    expect(evt.googleMapsUrl).toBe('https://maps.google.com/?q=Pune');
    expect(evt.ticketTiers).toHaveLength(2);

    // Admins must not be allowed to book tickets
    await expect(bookingService.bookTickets(adminId, evt.id, 1, 'lawn')).rejects.toThrow(
      ForbiddenError,
    );

    const booking = await bookingService.bookTickets(attendee.user.uid, evt.id, 3, 'backstage');
    expect(booking.tierName).toBe('Backstage Deck');
    expect(booking.unitPricePaise).toBe(240000);
    expect(booking.totalPricePaise).toBe(720000);

    // Attendee listing restricted to admins
    await expect(bookingService.listEventBookings(attendee.user.uid, evt.id)).rejects.toThrow(
      ForbiddenError,
    );
    const attendees = await bookingService.listEventBookings(adminId, evt.id);
    expect(attendees).toHaveLength(1);
    expect(attendees[0]?.userEmail).toBe('vikram@example.com');
    expect(attendees[0]?.tickets).toBe(3);

    // QR verification & duplicate check-in protection
    const qrPayload = booking.entryQrPayload ?? '';
    expect(qrPayload).toBeTruthy();
    const checkValid = await bookingService.verifyAndCheckInQr(adminId, qrPayload, false);
    expect(checkValid.status).toBe('valid');

    const checkedIn = await bookingService.verifyAndCheckInQr(adminId, qrPayload, true);
    expect(checkedIn.status).toBe('checked_in');
    expect(checkedIn.booking?.checkedInAtIso).toBeTruthy();

    const duplicate = await bookingService.verifyAndCheckInQr(adminId, qrPayload, true);
    expect(duplicate.status).toBe('already_checked_in');
  });

  it('integrates AuthService with Firebase Authentication for signup, login, profile auto-sync, and legacy migration', async () => {
    const firebaseAccounts = new Map<
      string,
      { uid: string; email: string; password: string; displayName: string }
    >();

    const mockProvider: IFirebaseAuthProvider = {
      async signUp({ email, password, displayName }) {
        const clean = email.trim().toLowerCase();
        if (firebaseAccounts.has(clean)) {
          throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
        }
        const uid = `fb_${clean}`;
        firebaseAccounts.set(clean, { uid, email: clean, password, displayName });
        return { uid, email: clean, displayName, idToken: `tok_${uid}` };
      },
      async signInWithPassword({ email, password }) {
        const clean = email.trim().toLowerCase();
        const acct = firebaseAccounts.get(clean);
        if (!acct || acct.password !== password) {
          throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
        }
        return {
          uid: acct.uid,
          email: acct.email,
          displayName: acct.displayName,
          idToken: `tok_${acct.uid}`,
        };
      },
      async updateProfile() {
        // no-op
      },
    };

    const fbAuthService = new AuthService(store, 'test-secret', {
      firebaseAuth: mockProvider,
      initialAdminEmail: 'admin@stagepass.local',
    });

    // 1. Public registration provisions in Firebase Auth and creates Firestore profile with role user
    const reg = await fbAuthService.register({
      displayName: 'Nandini Rao',
      email: 'nandini@example.com',
      password: 'UserPass123',
    });
    expect(reg.user.uid).toBe('fb_nandini@example.com');
    expect(reg.user.role).toBe('user');
    expect(firebaseAccounts.has('nandini@example.com')).toBe(true);

    // 2. Existing Firebase Auth user (created directly in console) auto-creates profile on login
    firebaseAccounts.set('consoleuser@example.com', {
      uid: 'fb_console_1',
      email: 'consoleuser@example.com',
      password: 'UserPass123',
      displayName: 'Console Attendee',
    });
    const consoleLogin = await fbAuthService.login('consoleuser@example.com', 'UserPass123');
    expect(consoleLogin.user.uid).toBe('fb_console_1');
    expect(consoleLogin.user.role).toBe('user');

    // 3. Seeded legacy admin in store migrates into Firebase Auth on first login and keeps admin role
    const adminLogin = await fbAuthService.login('admin@stagepass.local', 'Admin@123');
    expect(adminLogin.user.uid).toBe(adminId);
    expect(adminLogin.user.role).toBe('admin');
    expect(firebaseAccounts.has('admin@stagepass.local')).toBe(true);

    // 4. Wrong password is rejected
    await expect(fbAuthService.login('nandini@example.com', 'WrongPass')).rejects.toThrow(
      UnauthorizedError,
    );

    // 5. Provider-disabled error surfaces explicitly instead of invalid credentials
    const disabledProvider: IFirebaseAuthProvider = {
      ...mockProvider,
      async signInWithPassword() {
        throw new AppError(
          500,
          'AUTH_PROVIDER_DISABLED',
          'Email/Password sign-in is disabled in Firebase Authentication settings.',
        );
      },
    };
    const disabledService = new AuthService(store, 'test-secret', {
      firebaseAuth: disabledProvider,
    });
    await expect(disabledService.login('nandini@example.com', 'UserPass123')).rejects.toMatchObject(
      { code: 'AUTH_PROVIDER_DISABLED' },
    );
  });

  it('maps Firebase Identity Toolkit REST responses accurately', async () => {
    const provider = new FirebaseIdentityToolkitProvider('fake-api-key', async (url) => {
      const endpoint = String(url);
      if (endpoint.includes('accounts:signUp')) {
        return new Response(
          JSON.stringify({ localId: 'uid-99', email: 'test@example.com', idToken: 'id-99' }),
          { status: 200 },
        );
      }
      if (endpoint.includes('accounts:update')) {
        return new Response(JSON.stringify({ localId: 'uid-99' }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ error: { code: 400, message: 'OPERATION_NOT_ALLOWED' } }),
        { status: 400 },
      );
    });

    const signedUp = await provider.signUp({
      email: 'Test@Example.com',
      password: 'UserPass123',
      displayName: 'Test User',
    });
    expect(signedUp.uid).toBe('uid-99');
    expect(signedUp.email).toBe('test@example.com');

    await expect(
      provider.signInWithPassword({ email: 'test@example.com', password: 'UserPass123' }),
    ).rejects.toMatchObject({ code: 'AUTH_PROVIDER_DISABLED' });
  });

  it('grants admin role when yash@admin.com signs in with yash@admin.com across migration and existing Firebase profiles', async () => {
    const firebaseAccounts = new Map<
      string,
      { uid: string; email: string; password: string; displayName: string }
    >();

    const mockProvider: IFirebaseAuthProvider = {
      async signUp({ email, password, displayName }) {
        const clean = email.trim().toLowerCase();
        if (firebaseAccounts.has(clean)) {
          throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
        }
        const uid = `fb_${clean}`;
        firebaseAccounts.set(clean, { uid, email: clean, password, displayName });
        return { uid, email: clean, displayName, idToken: `tok_${uid}` };
      },
      async signInWithPassword({ email, password }) {
        const clean = email.trim().toLowerCase();
        const acct = firebaseAccounts.get(clean);
        if (!acct || acct.password !== password) {
          throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
        }
        return {
          uid: acct.uid,
          email: acct.email,
          displayName: acct.displayName,
          idToken: `tok_${acct.uid}`,
        };
      },
      async updateProfile() {
        // no-op
      },
    };

    const yashSeed = await store.seedAdmin({
      email: 'yash@admin.com',
      displayName: 'Yash Admin',
      passwordPlain: 'yash@admin.com',
    });

    const fbAuthService = new AuthService(store, 'test-secret', {
      firebaseAuth: mockProvider,
      initialAdminEmail: 'yash@admin.com',
    });

    // First sign-in provisions into Firebase Auth and returns admin role
    const firstLogin = await fbAuthService.login('yash@admin.com', 'yash@admin.com');
    expect(firstLogin.user.uid).toBe(yashSeed.uid);
    expect(firstLogin.user.role).toBe('admin');
    expect(firebaseAccounts.has('yash@admin.com')).toBe(true);

    // Second sign-in authenticates directly via Firebase Auth and retains admin role
    const secondLogin = await fbAuthService.login('yash@admin.com', 'yash@admin.com');
    expect(secondLogin.user.role).toBe('admin');

    // If an existing user profile with initialAdminEmail had role 'user', login promotes it to 'admin'
    const store2 = new LocalJsonStore({ filePath: null });
    const fbAccounts2 = new Map([
      [
        'yash@admin.com',
        {
          uid: 'fb_yash_existing',
          email: 'yash@admin.com',
          password: 'yash@admin.com',
          displayName: 'Yash',
        },
      ],
    ]);
    await store2.createUser({
      uid: 'fb_yash_existing',
      email: 'yash@admin.com',
      displayName: 'Yash',
      role: 'user',
      passwordHash: '',
    });
    const fbAuth2 = new AuthService(store2, 'test-secret', {
      firebaseAuth: {
        ...mockProvider,
        async signInWithPassword({ email, password }) {
          const acct = fbAccounts2.get(email.trim().toLowerCase());
          if (!acct || acct.password !== password) {
            throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
          }
          return { ...acct, idToken: 'tok_yash' };
        },
      },
      initialAdminEmail: 'yash@admin.com',
    });
    const promotedLogin = await fbAuth2.login('yash@admin.com', 'yash@admin.com');
    expect(promotedLogin.user.role).toBe('admin');

    // Local login also promotes matching initialAdminEmail if previously stored as user
    const localStore = new LocalJsonStore({ filePath: null });
    const localAuth = new AuthService(localStore, 'test-secret', {
      initialAdminEmail: 'yash@admin.com',
    });
    const createdLocal = await localStore.createUser({
      displayName: 'Yash',
      email: 'yash@admin.com',
      role: 'user',
      passwordHash: hashPassword('yash@admin.com'),
    });
    expect(createdLocal.role).toBe('user');
    const loginLocal = await localAuth.login('yash@admin.com', 'yash@admin.com');
    expect(loginLocal.user.role).toBe('admin');

    // If Firestore blocks promoteUserToAdmin, login must surface the error rather than silently returning role 'user'
    const deniedStore = new LocalJsonStore({ filePath: null });
    await deniedStore.createUser({
      uid: 'fb_yash_existing',
      email: 'yash@admin.com',
      displayName: 'Yash',
      role: 'user',
      passwordHash: '',
    });
    deniedStore.promoteUserToAdmin = async () => {
      throw Object.assign(new Error('Missing or insufficient permissions.'), {
        code: 'permission-denied',
      });
    };
    const deniedAuth = new AuthService(deniedStore, 'test-secret', {
      firebaseAuth: {
        ...mockProvider,
        async signInWithPassword({ email, password }) {
          const acct = fbAccounts2.get(email.trim().toLowerCase());
          if (!acct || acct.password !== password) {
            throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
          }
          return { ...acct, idToken: 'tok_yash' };
        },
      },
      initialAdminEmail: 'yash@admin.com',
    });
    await expect(deniedAuth.login('yash@admin.com', 'yash@admin.com')).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });
});
