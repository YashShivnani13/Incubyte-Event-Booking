import path from 'node:path';
import { DEFAULT_CATEGORY_IMAGES } from '../../shared/types.ts';
import { buildDefaultTicketTiers } from '../../shared/validators.ts';
import type { ServerConfig } from '../config/env.ts';
import { hashPassword } from '../services/passwordHash.ts';
import { FirestoreStore } from './FirestoreStore.ts';
import type { IAppStore } from './interfaces.ts';
import { LocalJsonStore } from './LocalJsonStore.ts';

export type StorageBackendLabel = 'firestore-cloud' | 'local-json';

function daysAheadIso(days: number, hour: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

export async function createConfiguredStore(config: ServerConfig): Promise<{
  store: IAppStore;
  label: StorageBackendLabel;
}> {
  let store: IAppStore;
  let label: StorageBackendLabel;

  if (config.firebaseConfig) {
    store = FirestoreStore.fromServerConfig(config);
    label = 'firestore-cloud';
  } else {
    const localDbPath = path.resolve(process.cwd(), '.local-db', 'stagepass.json');
    store = new LocalJsonStore({ filePath: localDbPath });
    label = 'local-json';
  }

  await ensureInitialSeedData(store, config);
  return { store, label };
}

export async function ensureInitialSeedData(store: IAppStore, config: ServerConfig): Promise<void> {
  try {
    const userCount = await store.countUsers();
    let adminUid = 'seed-admin';

  if (config.initialAdminEmail) {
    const existingConfiguredAdmin = await store.getUserByEmail(config.initialAdminEmail);
    if (!existingConfiguredAdmin && config.initialAdminPassword) {
      const createdAdmin = await store.createUser({
        email: config.initialAdminEmail,
        displayName: config.initialAdminName,
        role: 'admin',
        passwordHash: hashPassword(config.initialAdminPassword),
      });
      adminUid = createdAdmin.uid;
    } else if (existingConfiguredAdmin && existingConfiguredAdmin.role !== 'admin') {
      const promoted = await store.promoteUserToAdmin(existingConfiguredAdmin.uid);
      adminUid = promoted.uid;
    } else if (existingConfiguredAdmin) {
      adminUid = existingConfiguredAdmin.uid;
    }
  }

  if (userCount === 0) {
    await store.createUser({
      email: 'user@stagepass.local',
      displayName: 'Ananya Verma',
      role: 'user',
      passwordHash: hashPassword('User@123'),
    });
  }

  const hasEvents = await store.hasAnyEvents();
  if (!hasEvents) {
    const initialEvents = [
      {
        eventCode: 'MUM-CON-101',
        title: 'Monsoon Strings & Acoustic Evening',
        venue: 'Jio World Garden, Mumbai',
        googleMapsUrl: '',
        stageLineup: 'Rohan & The Acoustic Ensemble · Aarti Kulkarni (Vocals) · Kabir Deshmukh (Sarod)',
        venueAbout:
          'Open-air landscaped concert lawn at Bandra Kurla Complex with tiered lawn seating, rain-sheltered acoustic canopies, and metro access.',
        category: 'concert' as const,
        description:
          'Two-hour open-air acoustic set featuring Hindustani folk fusion, acoustic guitars, and a six-piece string section. Gates open at 6:15 PM.',
        imageUrl: DEFAULT_CATEGORY_IMAGES.concert,
        dateTimeIso: daysAheadIso(6, 19),
        ticketPricePaise: 249900,
        ticketTiers: buildDefaultTicketTiers(249900),
        totalSeats: 180,
      },
      {
        eventCode: 'BLR-TECH-202',
        title: 'India Systems & Cloud Summit',
        venue: 'KTPO Convention Centre, Bengaluru',
        googleMapsUrl: '',
        stageLineup: 'Ananya Krishnan (Principal Architect) · Vikram Sethi (Staff SRE) · 10 Engineering Speakers',
        venueAbout:
          'Main exhibition and auditorium complex in Whitefield featuring 3 parallel halls, high-speed badge check-in, and indoor dining concourse.',
        category: 'conference' as const,
        description:
          'Single-day engineering summit with 12 practitioner talks on distributed storage, database reliability, and production security. Lunch included.',
        imageUrl: DEFAULT_CATEGORY_IMAGES.conference,
        dateTimeIso: daysAheadIso(11, 10),
        ticketPricePaise: 179900,
        ticketTiers: buildDefaultTicketTiers(179900),
        totalSeats: 240,
      },
      {
        eventCode: 'DEL-SPT-303',
        title: 'North Zone Night Football Cup',
        venue: 'Jawaharlal Nehru Stadium, New Delhi',
        googleMapsUrl: '',
        stageLineup: 'Delhi United FC vs. Chandigarh Rovers XI (Knockout Quarter-Final)',
        venueAbout:
          'Floodlit international athletics and football bowl on Lodhi Road with covered midfield lower stands and JLN Stadium Metro Gate 2 access.',
        category: 'sports' as const,
        description:
          'Ninety-minute knockout football fixture under floodlights. East and West stands open 90 minutes before kick-off.',
        imageUrl: DEFAULT_CATEGORY_IMAGES.sports,
        dateTimeIso: daysAheadIso(15, 18),
        ticketPricePaise: 99900,
        ticketTiers: buildDefaultTicketTiers(99900),
        totalSeats: 320,
      },
      {
        eventCode: 'MUM-TH-404',
        title: 'Doosra Parda (Two-Act Play)',
        venue: 'Prithvi Theatre, Juhu, Mumbai',
        googleMapsUrl: '',
        stageLineup: 'Directed by Farhan Qureshi · Featuring Ira Sen, Devika Nair & Nikhil Joshi',
        venueAbout:
          'Intimate 95-seat thrust-stage brick auditorium in Juhu known for natural acoustics, courtyard café, and zero late-seating discipline.',
        category: 'theatre' as const,
        description:
          'A 100-minute Hindi and English drama set inside a family bookshop in Dadar. Doors close sharply at curtain rise with no late seating.',
        imageUrl: DEFAULT_CATEGORY_IMAGES.theatre,
        dateTimeIso: daysAheadIso(20, 20),
        ticketPricePaise: 79900,
        ticketTiers: buildDefaultTicketTiers(79900),
        totalSeats: 95,
      },
    ];

    for (const evt of initialEvents) {
      await store.createEvent(adminUid, evt);
    }
    }
  } catch (err) {
    console.warn(
      '[stagepass-api] Initial store seed skipped:',
      err instanceof Error ? err.message : err,
    );
  }
}
