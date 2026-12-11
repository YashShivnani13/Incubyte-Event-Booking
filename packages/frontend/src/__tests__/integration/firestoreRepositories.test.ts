import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  connectFirestoreEmulator,
  doc,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { FirestoreBookingRepository } from '../../repositories/firestore/FirestoreBookingRepository.ts';
import { FirestoreEventRepository } from '../../repositories/firestore/FirestoreEventRepository.ts';
import { FirestoreUserRepository } from '../../repositories/firestore/FirestoreUserRepository.ts';

const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST;
const describeEmulator = EMULATOR_HOST ? describe : describe.skip;

describeEmulator('Firestore Repositories Integration Suite (Firebase Emulator)', () => {
  const eventRepo = new FirestoreEventRepository();
  const bookingRepo = new FirestoreBookingRepository();
  const userRepo = new FirestoreUserRepository();

  beforeAll(() => {
    const app = getApps().length
      ? getApp()
      : initializeApp({
          apiKey: 'demo-key',
          authDomain: 'incubyte-ebp.firebaseapp.com',
          projectId: 'incubyte-ebp',
        });
    const db = getFirestore(app);
    const auth = getAuth(app);
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  });

  beforeEach(async () => {
    await signOut(getAuth());
  });

  afterAll(async () => {
    await signOut(getAuth());
  });

  it('persists Firestore Timestamp event dates, integer paise pricing, and atomic transactions', async () => {
    const auth = getAuth();
    const adminCred = await createUserWithEmailAndPassword(
      auth,
      `admin-${Date.now()}@stagepass.in`,
      'Password123!',
    );

    const db = getFirestore();
    await setDoc(doc(db, 'admins', adminCred.user.uid), {
      uid: adminCred.user.uid,
      email: adminCred.user.email,
      grantedBy: 'emulator-seed',
      grantedAt: Timestamp.now(),
    });

    const created = await eventRepo.createEvent({
      eventCode: `EMU-${Date.now()}`,
      name: 'Emulator Integration Concert',
      venue: 'Test Arena',
      category: 'concert',
      description: 'Emulator transaction verification.',
      dateTime: new Date(Date.now() + 86_400_000),
      ticketPricePaise: 79900,
      totalSeats: 10,
    });

    expect(created.ticketPricePaise).toBe(79900);
    expect(created.seatsAvailable).toBe(10);

    const attendeeCred = await createUserWithEmailAndPassword(
      auth,
      `user-${Date.now()}@stagepass.in`,
      'Password123!',
    );
    await userRepo.ensureUserProfile(
      attendeeCred.user.uid,
      attendeeCred.user.email ?? '',
      'Test Attendee',
    );

    const booking = await bookingRepo.bookTickets({
      userId: attendeeCred.user.uid,
      userEmail: attendeeCred.user.email ?? '',
      eventId: created.id,
      tickets: 2,
    });

    expect(booking.totalPricePaise).toBe(159800);
    const afterBook = await eventRepo.getById(created.id);
    expect(afterBook?.seatsAvailable).toBe(8);

    const cancelled = await bookingRepo.cancelBooking({
      userId: attendeeCred.user.uid,
      bookingId: booking.id,
    });
    expect(cancelled.status).toBe('cancelled');
    const afterCancel = await eventRepo.getById(created.id);
    expect(afterCancel?.seatsAvailable).toBe(10);
  });
});
