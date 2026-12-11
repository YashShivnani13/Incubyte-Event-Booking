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

export function createSeededMockServices(): StagepassServices {
  const authGateway = new MockAuthGateway();
  const userRepo = new MockUserRepository();
  const eventRepo = new MockEventRepository();
  const bookingRepo = new MockBookingRepository(eventRepo);

  userRepo.seedAdmin('mock-admin-1', 'admin@stagepass.in', 'Stagepass Ops');

  for (const entry of createMockEventsSeed()) {
    void eventRepo.seedDirectEvent(entry.input).then(async (evt) => {
      if (entry.prebookTickets && entry.prebookTickets > 0 && !entry.isPast) {
        await bookingRepo.bookTickets({
          userId: 'seed-attendee',
          userEmail: 'seed.attendee@stagepass.in',
          eventId: evt.id,
          tickets: entry.prebookTickets,
        });
      }
    });
  }

  return {
    authService: new AuthService(authGateway, userRepo),
    eventService: new EventService(eventRepo, eventRepo, userRepo, bookingRepo),
    bookingService: new BookingService(bookingRepo, eventRepo),
    adminService: new AdminService(userRepo, eventRepo, bookingRepo),
  };
}
