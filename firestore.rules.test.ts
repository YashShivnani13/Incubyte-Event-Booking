import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  Timestamp,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'incubyte-ebp-test';
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST;

const describeIfEmulator = EMULATOR_HOST ? describe : describe.skip;

describeIfEmulator('Stagepass Firestore Security Rules (Dirty Dozen + Atomic Transactions)', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    const [host, portStr] = (EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: readFileSync('firestore.rules', 'utf8'),
        host: host ?? '127.0.0.1',
        port: Number(portStr ?? '8080'),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'admins', 'admin-1'), {
        uid: 'admin-1',
        email: 'admin@stagepass.in',
        grantedBy: 'console-seed',
        grantedAt: Timestamp.now(),
      });
      await setDoc(doc(db, 'users', 'user-1'), {
        uid: 'user-1',
        email: 'user1@stagepass.in',
        displayName: 'Aarav Mehta',
        role: 'user',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      await setDoc(doc(db, 'users', 'user-2'), {
        uid: 'user-2',
        email: 'user2@stagepass.in',
        displayName: 'Diya Nair',
        role: 'user',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      const futureDate = Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
      const pastDate = Timestamp.fromDate(new Date(Date.now() - 24 * 60 * 60 * 1000));

      await setDoc(doc(db, 'eventCodes', 'MUM-LIVE-01'), {
        eventId: 'evt-future',
        eventCode: 'MUM-LIVE-01',
        updatedAt: Timestamp.now(),
      });
      await setDoc(doc(db, 'events', 'evt-future'), {
        id: 'evt-future',
        eventCode: 'MUM-LIVE-01',
        name: 'Indie Horizon Live',
        nameLower: 'indie horizon live',
        venue: 'Jio World Garden, Mumbai',
        venueLower: 'jio world garden, mumbai',
        category: 'concert',
        description: 'Live indie concert evening.',
        dateTime: futureDate,
        ticketPricePaise: 149900,
        seatsAvailable: 10,
        totalSeats: 10,
        lastBookingId: null,
        imageUrl: '/src/assets/images/category_concert_live_1796966430253.jpg',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      await setDoc(doc(db, 'eventCodes', 'OLD-SHOW-01'), {
        eventId: 'evt-past',
        eventCode: 'OLD-SHOW-01',
        updatedAt: Timestamp.now(),
      });
      await setDoc(doc(db, 'events', 'evt-past'), {
        id: 'evt-past',
        eventCode: 'OLD-SHOW-01',
        name: 'Past Theatre Gala',
        nameLower: 'past theatre gala',
        venue: 'NCPA, Mumbai',
        venueLower: 'ncpa, mumbai',
        category: 'theatre',
        description: 'Past event.',
        dateTime: pastDate,
        ticketPricePaise: 99900,
        seatsAvailable: 20,
        totalSeats: 20,
        lastBookingId: null,
        imageUrl: '/src/assets/images/category_theatre_stage_1796966432239.jpg',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    });
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  it('1. rejects self-assigned role: admin on public user registration', async () => {
    const db = testEnv.authenticatedContext('new-user').firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'new-user'), {
        uid: 'new-user',
        email: 'attacker@stagepass.in',
        displayName: 'Attacker',
        role: 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('2. rejects unprivileged user writing into admins/{uid}', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      setDoc(doc(db, 'admins', 'user-1'), {
        uid: 'user-1',
        email: 'user1@stagepass.in',
        grantedBy: 'user-1',
        grantedAt: serverTimestamp(),
      }),
    );
  });

  it('3. isolates user PII profiles to owner or admin', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertSucceeds(getDoc(doc(db, 'users', 'user-1')));
    await assertFails(getDoc(doc(db, 'users', 'user-2')));
  });

  it('4. rejects event creation/deletion by regular users', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      setDoc(doc(db, 'events', 'evt-hack'), {
        id: 'evt-hack',
        eventCode: 'HACK-01',
        name: 'Fake Event',
        nameLower: 'fake event',
        venue: 'Nowhere',
        venueLower: 'nowhere',
        category: 'concert',
        description: 'Hack',
        dateTime: Timestamp.fromDate(new Date(Date.now() + 86400000)),
        ticketPricePaise: 1000,
        seatsAvailable: 5,
        totalSeats: 5,
        imageUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('5. rejects admin creating an event without atomic eventCodes lock', async () => {
    const db = testEnv.authenticatedContext('admin-1').firestore();
    await assertFails(
      setDoc(doc(db, 'events', 'evt-nolock'), {
        id: 'evt-nolock',
        eventCode: 'NOLOCK-01',
        name: 'Unlocked Event',
        nameLower: 'unlocked event',
        venue: 'Arena',
        venueLower: 'arena',
        category: 'sports',
        description: 'Missing code lock',
        dateTime: Timestamp.fromDate(new Date(Date.now() + 86400000)),
        ticketPricePaise: 50000,
        seatsAvailable: 10,
        totalSeats: 10,
        imageUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('6. rejects shadow/ghost field injection', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'user-1'), {
        uid: 'user-1',
        email: 'user1@stagepass.in',
        displayName: 'Aarav',
        role: 'user',
        isVerified: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('7. rejects oversized ID poisoning (> 128 chars)', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    const badId = 'a'.repeat(130);
    await assertFails(getDoc(doc(db, 'events', badId)));
  });

  it('8. rejects booking a past event', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      runTransaction(db, async (tx) => {
        const evtRef = doc(db, 'events', 'evt-past');
        const evtSnap = await tx.get(evtRef);
        const evt = evtSnap.data()!;
        const bookingRef = doc(db, 'bookings', 'bkg-past-1');
        tx.update(evtRef, {
          seatsAvailable: evt.seatsAvailable - 1,
          lastBookingId: 'bkg-past-1',
          updatedAt: serverTimestamp(),
        });
        tx.set(bookingRef, {
          id: 'bkg-past-1',
          userId: 'user-1',
          userEmail: 'user1@stagepass.in',
          eventId: 'evt-past',
          eventCode: evt.eventCode,
          eventName: evt.name,
          venue: evt.venue,
          eventDateTime: evt.dateTime,
          tickets: 1,
          unitPricePaise: evt.ticketPricePaise,
          totalPricePaise: evt.ticketPricePaise,
          status: 'confirmed',
          bookedAt: serverTimestamp(),
          cancelledAt: null,
        });
      }),
    );
  });

  it('9. rejects booking with tampered totalPricePaise', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      runTransaction(db, async (tx) => {
        const evtRef = doc(db, 'events', 'evt-future');
        const evtSnap = await tx.get(evtRef);
        const evt = evtSnap.data()!;
        const bookingRef = doc(db, 'bookings', 'bkg-tamper-1');
        tx.update(evtRef, {
          seatsAvailable: evt.seatsAvailable - 2,
          lastBookingId: 'bkg-tamper-1',
          updatedAt: serverTimestamp(),
        });
        tx.set(bookingRef, {
          id: 'bkg-tamper-1',
          userId: 'user-1',
          userEmail: 'user1@stagepass.in',
          eventId: 'evt-future',
          eventCode: evt.eventCode,
          eventName: evt.name,
          venue: evt.venue,
          eventDateTime: evt.dateTime,
          tickets: 2,
          unitPricePaise: evt.ticketPricePaise,
          totalPricePaise: 1,
          status: 'confirmed',
          bookedAt: serverTimestamp(),
          cancelledAt: null,
        });
      }),
    );
  });

  it('10. rejects zero or fractional tickets', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      runTransaction(db, async (tx) => {
        const evtRef = doc(db, 'events', 'evt-future');
        const evtSnap = await tx.get(evtRef);
        const evt = evtSnap.data()!;
        const bookingRef = doc(db, 'bookings', 'bkg-frac-1');
        tx.update(evtRef, {
          seatsAvailable: evt.seatsAvailable - 1.5,
          lastBookingId: 'bkg-frac-1',
          updatedAt: serverTimestamp(),
        });
        tx.set(bookingRef, {
          id: 'bkg-frac-1',
          userId: 'user-1',
          userEmail: 'user1@stagepass.in',
          eventId: 'evt-future',
          eventCode: evt.eventCode,
          eventName: evt.name,
          venue: evt.venue,
          eventDateTime: evt.dateTime,
          tickets: 1.5,
          unitPricePaise: evt.ticketPricePaise,
          totalPricePaise: Math.round(evt.ticketPricePaise * 1.5),
          status: 'confirmed',
          bookedAt: serverTimestamp(),
          cancelledAt: null,
        });
      }),
    );
  });

  it('11. rejects direct seat tampering on events without matching atomic booking', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(
      updateDoc(doc(db, 'events', 'evt-future'), {
        seatsAvailable: 1,
        lastBookingId: 'nonexistent-booking',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('12. allows valid atomic booking and owner-only single cancellation, rejecting double cancel or other user cancel', async () => {
    const user1Db = testEnv.authenticatedContext('user-1').firestore();
    const user2Db = testEnv.authenticatedContext('user-2').firestore();

    await assertSucceeds(
      runTransaction(user1Db, async (tx) => {
        const evtRef = doc(user1Db, 'events', 'evt-future');
        const evtSnap = await tx.get(evtRef);
        const evt = evtSnap.data()!;
        const bookingRef = doc(user1Db, 'bookings', 'bkg-valid-1');
        tx.update(evtRef, {
          seatsAvailable: evt.seatsAvailable - 2,
          lastBookingId: 'bkg-valid-1',
          updatedAt: serverTimestamp(),
        });
        tx.set(bookingRef, {
          id: 'bkg-valid-1',
          userId: 'user-1',
          userEmail: 'user1@stagepass.in',
          eventId: 'evt-future',
          eventCode: evt.eventCode,
          eventName: evt.name,
          venue: evt.venue,
          eventDateTime: evt.dateTime,
          tickets: 2,
          unitPricePaise: evt.ticketPricePaise,
          totalPricePaise: evt.ticketPricePaise * 2,
          status: 'confirmed',
          bookedAt: serverTimestamp(),
          cancelledAt: null,
        });
      }),
    );

    // Other user cannot cancel user-1's booking
    await assertFails(
      runTransaction(user2Db, async (tx) => {
        const evtRef = doc(user2Db, 'events', 'evt-future');
        const bkgRef = doc(user2Db, 'bookings', 'bkg-valid-1');
        const evtSnap = await tx.get(evtRef);
        tx.update(evtRef, {
          seatsAvailable: evtSnap.data()!.seatsAvailable + 2,
          lastBookingId: 'bkg-valid-1',
          updatedAt: serverTimestamp(),
        });
        tx.update(bkgRef, {
          status: 'cancelled',
          cancelledAt: serverTimestamp(),
        });
      }),
    );

    // Owner cancels once -> succeeds
    await assertSucceeds(
      runTransaction(user1Db, async (tx) => {
        const evtRef = doc(user1Db, 'events', 'evt-future');
        const bkgRef = doc(user1Db, 'bookings', 'bkg-valid-1');
        const evtSnap = await tx.get(evtRef);
        tx.update(evtRef, {
          seatsAvailable: evtSnap.data()!.seatsAvailable + 2,
          lastBookingId: 'bkg-valid-1',
          updatedAt: serverTimestamp(),
        });
        tx.update(bkgRef, {
          status: 'cancelled',
          cancelledAt: serverTimestamp(),
        });
      }),
    );

    // Owner double-cancelling -> fails
    await assertFails(
      runTransaction(user1Db, async (tx) => {
        const evtRef = doc(user1Db, 'events', 'evt-future');
        const bkgRef = doc(user1Db, 'bookings', 'bkg-valid-1');
        const evtSnap = await tx.get(evtRef);
        tx.update(evtRef, {
          seatsAvailable: evtSnap.data()!.seatsAvailable + 2,
          lastBookingId: 'bkg-valid-1',
          updatedAt: serverTimestamp(),
        });
        tx.update(bkgRef, {
          status: 'cancelled',
          cancelledAt: serverTimestamp(),
        });
      }),
    );
  });
});
