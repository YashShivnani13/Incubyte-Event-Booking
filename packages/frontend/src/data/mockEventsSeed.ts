import { CATEGORY_DEFAULT_IMAGES, type CreateEventInput } from '@stagepass/shared';

export interface MockEventSeedEntry {
  readonly input: CreateEventInput;
  readonly prebookTickets?: number;
  readonly isPast?: boolean;
}

function daysFromNow(days: number, hour: number, minute = 0): Date {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setHours(hour, minute, 0, 0);
  return date;
}

export function createMockEventsSeed(): readonly MockEventSeedEntry[] {
  return [
    {
      input: {
        eventCode: 'MUM-CON-101',
        name: 'Prateek Kuhad Silhouettes Tour',
        venue: 'Jio World Garden, Mumbai',
        category: 'concert',
        description:
          'An intimate open-air live acoustic and full-band concert featuring songs from Silhouettes and classic fan favorites under the Mumbai skyline.',
        dateTime: daysFromNow(6, 19, 30),
        ticketPricePaise: 149900,
        totalSeats: 40,
        imageUrl: CATEGORY_DEFAULT_IMAGES.concert,
      },
    },
    {
      input: {
        eventCode: 'BLR-TECH-202',
        name: 'India Systems Engineering Summit',
        venue: 'BIEC, Bengaluru',
        category: 'conference',
        description:
          'A full-day technical summit exploring distributed databases, resilient payments architecture, and production observability with principal engineers.',
        dateTime: daysFromNow(11, 9, 30),
        ticketPricePaise: 299900,
        totalSeats: 120,
        imageUrl: CATEGORY_DEFAULT_IMAGES.conference,
      },
    },
    {
      input: {
        eventCode: 'DEL-SPT-303',
        name: 'Capital Derby Finals',
        venue: 'JLN Stadium, New Delhi',
        category: 'sports',
        description:
          'High-stakes championship finale under floodlights with reserved grandstand seating and live matchday atmosphere.',
        dateTime: daysFromNow(8, 18, 0),
        ticketPricePaise: 99900,
        totalSeats: 10,
        imageUrl: CATEGORY_DEFAULT_IMAGES.sports,
      },
      prebookTickets: 10,
    },
    {
      input: {
        eventCode: 'BOM-TH-404',
        name: 'Shadows at Prithvi Stage',
        venue: 'Prithvi Theatre, Mumbai',
        category: 'theatre',
        description:
          'An acclaimed contemporary stage drama blending live chamber percussion with razor-sharp ensemble storytelling.',
        dateTime: daysFromNow(4, 20, 0),
        ticketPricePaise: 85000,
        totalSeats: 15,
        imageUrl: CATEGORY_DEFAULT_IMAGES.theatre,
      },
      prebookTickets: 9,
    },
    {
      input: {
        eventCode: 'GOA-CON-505',
        name: 'Sunset Coastal Jazz Sessions',
        venue: 'Vagator Amphitheatre, Goa',
        category: 'concert',
        description:
          'Brass, keys, and coastal grooves performed live at dusk overlooking the Arabian Sea.',
        dateTime: daysFromNow(14, 17, 45),
        ticketPricePaise: 175000,
        totalSeats: 60,
        imageUrl: '/src/assets/images/hero_concert_arena_1796966430992.jpg',
      },
    },
    {
      input: {
        eventCode: 'PUN-TH-099',
        name: 'Classical Monsoon Matinee',
        venue: 'Bal Gandharva Rang Mandir, Pune',
        category: 'theatre',
        description: 'Matinee performance that has already commenced.',
        dateTime: daysFromNow(-1, 15, 0),
        ticketPricePaise: 60000,
        totalSeats: 25,
        imageUrl: CATEGORY_DEFAULT_IMAGES.theatre,
      },
      isPast: true,
    },
  ];
}
