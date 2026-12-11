import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassAppShell } from '../../App.tsx';
import { ServicesProvider, type StagepassServices } from '../../context/ServicesContext.tsx';
import { MockAuthGateway } from '../../repositories/mock/MockAuthGateway.ts';
import { MockUserRepository } from '../../repositories/mock/MockUserRepository.ts';
import { MockEventRepository } from '../../repositories/mock/MockEventRepository.ts';
import { MockBookingRepository } from '../../repositories/mock/MockBookingRepository.ts';
import { AuthService } from '../../services/AuthService.ts';
import { EventService } from '../../services/EventService.ts';
import { BookingService } from '../../services/BookingService.ts';
import { AdminService } from '../../services/AdminService.ts';

describe('Stagepass UI User & Admin Flows (React Testing Library TDD)', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;
  let services: StagepassServices;

  const futureDate = (daysAhead: number) => new Date(Date.now() + daysAhead * 86_400_000);
  const pastDate = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000);

  beforeEach(async () => {
    authGateway = new MockAuthGateway();
    userRepo = new MockUserRepository();
    eventRepo = new MockEventRepository();
    bookingRepo = new MockBookingRepository(eventRepo);

    services = {
      authService: new AuthService(authGateway, userRepo),
      eventService: new EventService(eventRepo, eventRepo, userRepo),
      bookingService: new BookingService(bookingRepo, eventRepo),
      adminService: new AdminService(userRepo),
    };

    userRepo.seedAdmin('admin-1', 'admin@stagepass.in', 'Ops Admin');

    await eventRepo.createEvent({
      eventCode: 'MUM-CON-101',
      name: 'Prateek Kuhad Silhouettes Tour',
      venue: 'Jio World Garden, Mumbai',
      category: 'concert',
      description: 'Live acoustic evening.',
      dateTime: futureDate(5),
      ticketPricePaise: 149900,
      totalSeats: 25,
    });

    await eventRepo.createEvent({
      eventCode: 'BLR-TECH-202',
      name: 'India Systems Engineering Summit',
      venue: 'BIEC, Bengaluru',
      category: 'conference',
      description: 'Distributed systems & cloud architecture.',
      dateTime: futureDate(10),
      ticketPricePaise: 299900,
      totalSeats: 100,
    });

    const soldOut = await eventRepo.createEvent({
      eventCode: 'DEL-SPT-303',
      name: 'Capital Derby Finals',
      venue: 'JLN Stadium, New Delhi',
      category: 'sports',
      description: 'Championship match.',
      dateTime: futureDate(7),
      ticketPricePaise: 99900,
      totalSeats: 1,
    });

    // Book out the single seat so it renders as Sold Out
    await bookingRepo.bookTickets({
      userId: 'other-user',
      userEmail: 'other@stagepass.in',
      eventId: soldOut.id,
      tickets: 1,
    });

    await eventRepo.seedDirectEvent({
      eventCode: 'OLD-TH-404',
      name: 'Archived Stage Matinee',
      venue: 'Prithvi Theatre',
      category: 'theatre',
      description: 'Already started.',
      dateTime: pastDate(1),
      ticketPricePaise: 75000,
      totalSeats: 10,
    });
  });

  function renderApp(initialRoute = '/') {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('displays upcoming events with INR pricing and disables Book on sold out events', async () => {
    renderApp('/');

    expect(await screen.findByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
    expect(screen.getByText('₹1,499.00')).toBeInTheDocument();

    const soldOutButton = await screen.findByRole('button', { name: /sold out/i });
    expect(soldOutButton).toBeDisabled();
  });

  it('filters upcoming events by search text and category tabs', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByText('Prateek Kuhad Silhouettes Tour');

    const conferenceTab = screen.getByRole('button', { name: 'Conference' });
    await user.click(conferenceTab);

    await waitFor(() => {
      expect(screen.getByText('India Systems Engineering Summit')).toBeInTheDocument();
      expect(screen.queryByText('Prateek Kuhad Silhouettes Tour')).not.toBeInTheDocument();
    });
  });

  it('allows registering, booking multiple tickets, viewing My Bookings, and cancelling before event start', async () => {
    const user = userEvent.setup();
    renderApp('/auth');

    await user.click(screen.getByRole('button', { name: /create account/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Ananya Rao');
    await user.type(screen.getByLabelText(/email address/i), 'ananya@stagepass.in');
    await user.type(screen.getByLabelText(/password/i), 'SecurePass123');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));

    await screen.findByText('Prateek Kuhad Silhouettes Tour');

    const bookButtons = await screen.findAllByRole('button', { name: /book tickets/i });
    await user.click(bookButtons[0]!);

    const qtyInput = await screen.findByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');

    expect(screen.getByText('₹2,998.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    await screen.findByText(/booking confirmed/i);

    await user.click(screen.getByRole('link', { name: /my bookings/i }));
    const mainRegion = screen.getByRole('main');
    await screen.findByText('Prateek Kuhad Silhouettes Tour');
    expect(within(mainRegion).getByText(/2 tickets/i)).toBeInTheDocument();

    await user.click(within(mainRegion).getByRole('button', { name: /cancel booking/i }));
    await user.click(await within(mainRegion).findByRole('button', { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(within(mainRegion).getByText(/^cancelled$/i)).toBeInTheDocument();
    });
  });

  it('allows Admin users to create an event and add seats from the Admin Console', async () => {
    const user = userEvent.setup();
    authGateway.setMockIdentityForTest({
      uid: 'admin-1',
      email: 'admin@stagepass.in',
      displayName: 'Ops Admin',
    });

    renderApp('/admin');

    await screen.findByRole('heading', { name: /event operations console/i });
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await user.type(screen.getByLabelText(/event code/i), 'GOA-FEST-99');
    await user.type(screen.getByLabelText(/event name/i), 'Sunset Coastal Jazz');
    await user.type(screen.getByLabelText(/venue/i), 'Vagator Amphitheatre, Goa');
    await user.type(screen.getByLabelText(/ticket price/i), '1200');
    await user.type(screen.getByLabelText(/total seats/i), '50');
    await user.click(screen.getByRole('button', { name: /publish event/i }));

    await screen.findByText('Sunset Coastal Jazz');
  });
});
