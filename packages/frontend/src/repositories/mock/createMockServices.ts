import { createMockEventsSeed } from '../../data/mockEventsSeed.ts';
import type { StagepassServices } from '../../context/ServicesContext.tsx';
import { AdminService } from '../../services/AdminService.ts';
import { AuthService } from '../../services/AuthService.ts';
import { BookingService } from '../../services/BookingService.ts';
import { EventService } from '../../services/EventService.ts';
import { MockAuthGateway } from './MockAuthGateway.ts';
import { MockBookingRepository } from './MockBookingRepository.ts';
import { MockEventRepository } from './MockEventRepository.ts';
import { MockUserRepository } from './MockUserRepository.ts';

export const PREDEFINED_MOCK_ACCOUNTS = {
  admin: {
    uid: 'mock-admin-1',
    email: 'admin@stagepass.in',
    displayName: 'Stagepass Ops',
    password: 'AdminPass123!',
  },
  attendee: {
    uid: 'seed-attendee',
    email: 'ananya@stagepass.in',
    displayName: 'Ananya Rao',
    password: 'Stagepass123!',
  },
} as const;

export function createSeededMockServices(storage?: Storage | null): StagepassServices {
  const authGateway = new MockAuthGateway(storage === undefined ? undefined : { storage });
  const userRepo = new MockUserRepository();
  const eventRepo = new MockEventRepository();
  const bookingRepo = new MockBookingRepository(eventRepo);

  authGateway.seedAccount(PREDEFINED_MOCK_ACCOUNTS.admin);
  authGateway.seedAccount(PREDEFINED_MOCK_ACCOUNTS.attendee);

  userRepo.seedAdmin(
    PREDEFINED_MOCK_ACCOUNTS.admin.uid,
    PREDEFINED_MOCK_ACCOUNTS.admin.email,
    PREDEFINED_MOCK_ACCOUNTS.admin.displayName,
  );
  void userRepo.ensureUserProfile(
    PREDEFINED_MOCK_ACCOUNTS.attendee.uid,
    PREDEFINED_MOCK_ACCOUNTS.attendee.email,
    PREDEFINED_MOCK_ACCOUNTS.attendee.displayName,
  );

  for (const entry of createMockEventsSeed()) {
    const evt = eventRepo.seedDirectEventSync(entry.input);
    if (entry.prebookTickets && entry.prebookTickets > 0 && !entry.isPast) {
      bookingRepo.seedBookingSync(evt, {
        userId: PREDEFINED_MOCK_ACCOUNTS.attendee.uid,
        userEmail: PREDEFINED_MOCK_ACCOUNTS.attendee.email,
        eventId: evt.id,
        tickets: entry.prebookTickets,
      });
    }
  }

  return {
    authService: new AuthService(authGateway, userRepo),
    eventService: new EventService(eventRepo, eventRepo, userRepo, bookingRepo),
    bookingService: new BookingService(bookingRepo, eventRepo),
    adminService: new AdminService(userRepo, eventRepo, bookingRepo),
  };
}
