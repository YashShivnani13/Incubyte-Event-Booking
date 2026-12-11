import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Booking, StagepassEvent } from '@stagepass/shared';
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

describe('Stagepass My Bookings Page (TDD)', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;
  let services: StagepassServices;

  let upcomingEvent: StagepassEvent;
  let pastEvent: StagepassEvent;
  let userUpcomingBooking: Booking;

  const futureDate = (daysAhead: number) => {
    const d = new Date(Date.now() + daysAhead * 86_400_000);
    d.setHours(19, 0, 0, 0);
    return d;
  };
  const pastDate = (daysAgo: number) => {
    const d = new Date(Date.now() - daysAgo * 86_400_000);
    d.setHours(18, 0, 0, 0);
    return d;
  };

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

    upcomingEvent = await eventRepo.createEvent({
      eventCode: 'MUM-CON-101',
      name: 'Prateek Kuhad Silhouettes Tour',
      venue: 'Jio World Garden, Mumbai',
      category: 'concert',
      description: 'Live acoustic evening.',
      dateTime: futureDate(6),
      ticketPricePaise: 149900,
      totalSeats: 20,
    });

    pastEvent = await eventRepo.seedDirectEvent({
      eventCode: 'PUN-TH-099',
      name: 'Classical Monsoon Matinee',
      venue: 'Bal Gandharva Rang Mandir, Pune',
      category: 'theatre',
      description: 'Past matinee showcase.',
      dateTime: pastDate(2),
      ticketPricePaise: 60000,
      totalSeats: 15,
    });

    userUpcomingBooking = await bookingRepo.bookTickets({
      userId: 'user-a',
      userEmail: 'ananya@stagepass.in',
      eventId: upcomingEvent.id,
      tickets: 3,
    });

    // Seed a past booking for user-a by mocking Date.now during booking creation
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(pastEvent.dateTime.getTime() - 3_600_000);
    try {
      await bookingRepo.bookTickets({
        userId: 'user-a',
        userEmail: 'ananya@stagepass.in',
        eventId: pastEvent.id,
        tickets: 2,
      });
    } finally {
      nowSpy.mockRestore();
    }

    // Seed another user's booking to test ownership isolation
    await bookingRepo.bookTickets({
      userId: 'user-b',
      userEmail: 'rohan@stagepass.in',
      eventId: upcomingEvent.id,
      tickets: 4,
    });
  });

  function renderAt(initialRoute = '/bookings') {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('navigates from header My Bookings link and prompts sign-in when unauthenticated', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: 'My Bookings' }));

    expect(
      await screen.findByRole('heading', { name: /sign in to view your bookings/i }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Sign In' }),
    ).toBeInTheDocument();
  });

  it('renders loading skeleton, error state with retry, and empty state for user with no bookings', async () => {
    const user = userEvent.setup();
    authGateway.setMockIdentityForTest({
      uid: 'user-empty',
      email: 'newuser@stagepass.in',
      displayName: 'New Attendee',
    });

    let rejectFirst = true;
    const listSpy = vi.spyOn(services.bookingService, 'listMyBookings').mockImplementation(
      async (uid) => {
        if (rejectFirst) {
          rejectFirst = false;
          throw new Error('Temporary mock network failure');
        }
        await new Promise((r) => setTimeout(r, 20));
        return bookingRepo.listUserBookings(uid);
      },
    );

    renderAt('/bookings');

    expect(await screen.findByRole('alert')).toHaveTextContent(/temporary mock network failure/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(screen.getByLabelText(/loading bookings/i)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /no bookings yet/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');

    listSpy.mockRestore();
  });

  it('displays only the current user bookings separated into Upcoming and Past sections with required fields', async () => {
    authGateway.setMockIdentityForTest({
      uid: 'user-a',
      email: 'ananya@stagepass.in',
      displayName: 'Ananya Rao',
    });

    renderAt('/bookings');

    const upcomingSection = await screen.findByRole('region', { name: /upcoming bookings/i });
    const pastSection = screen.getByRole('region', { name: /past bookings/i });

    expect(
      within(upcomingSection).getByRole('heading', { name: 'Prateek Kuhad Silhouettes Tour' }),
    ).toBeInTheDocument();
    expect(within(upcomingSection).getByText('Jio World Garden, Mumbai')).toBeInTheDocument();
    expect(within(upcomingSection).getByText(/3 tickets/i)).toBeInTheDocument();
    expect(within(upcomingSection).getByText('₹4,497.00')).toBeInTheDocument();
    expect(within(upcomingSection).getByText(/^confirmed$/i)).toBeInTheDocument();
    expect(within(upcomingSection).getByText(/booked on/i)).toBeInTheDocument();
    expect(
      within(upcomingSection).getByRole('button', { name: /cancel booking/i }),
    ).toBeEnabled();

    expect(
      within(pastSection).getByRole('heading', { name: 'Classical Monsoon Matinee' }),
    ).toBeInTheDocument();
    expect(within(pastSection).getByText('Bal Gandharva Rang Mandir, Pune')).toBeInTheDocument();
    expect(within(pastSection).getByText(/2 tickets/i)).toBeInTheDocument();
    expect(within(pastSection).getByText('₹1,200.00')).toBeInTheDocument();
    expect(within(pastSection).getByText(/event already started/i)).toBeInTheDocument();
    expect(
      within(pastSection).queryByRole('button', { name: /cancel booking/i }),
    ).not.toBeInTheDocument();

    // Ensure user-b's 4-ticket booking is never exposed to user-a
    expect(screen.queryByText(/4 tickets/i)).not.toBeInTheDocument();
  });

  it('opens a booking details modal displaying complete booking metadata', async () => {
    const user = userEvent.setup();
    authGateway.setMockIdentityForTest({
      uid: 'user-a',
      email: 'ananya@stagepass.in',
      displayName: 'Ananya Rao',
    });

    renderAt('/bookings');

    const upcomingSection = await screen.findByRole('region', { name: /upcoming bookings/i });
    await user.click(within(upcomingSection).getByRole('button', { name: /view details/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /booking details/i })).toBeInTheDocument();
    expect(within(dialog).getByText(userUpcomingBooking.id)).toBeInTheDocument();
    expect(within(dialog).getByText('ananya@stagepass.in')).toBeInTheDocument();
    expect(within(dialog).getByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
    expect(within(dialog).getByText('₹4,497.00')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: /view event/i })).toHaveAttribute(
      'href',
      `/events/${upcomingEvent.id}`,
    );

    await user.click(within(dialog).getByRole('button', { name: /^close$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('requires confirmation dialog to cancel, restores mock seats, and prevents duplicate or cross-user cancellation', async () => {
    const user = userEvent.setup();
    authGateway.setMockIdentityForTest({
      uid: 'user-a',
      email: 'ananya@stagepass.in',
      displayName: 'Ananya Rao',
    });

    // Before cancellation: 20 total - 3 (user-a) - 4 (user-b) = 13 seats available
    const beforeEvent = await eventRepo.getById(upcomingEvent.id);
    expect(beforeEvent?.seatsAvailable).toBe(13);

    renderAt('/bookings');

    const upcomingSection = await screen.findByRole('region', { name: /upcoming bookings/i });
    await user.click(within(upcomingSection).getByRole('button', { name: /cancel booking/i }));

    const confirmDialog = await screen.findByRole('dialog');
    expect(
      within(confirmDialog).getByRole('heading', { name: /cancel booking\?/i }),
    ).toBeInTheDocument();
    expect(within(confirmDialog).getByText(/3 tickets/i)).toBeInTheDocument();

    // Dismissing keeps booking confirmed
    await user.click(within(confirmDialog).getByRole('button', { name: /keep booking/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(within(upcomingSection).getByText(/^confirmed$/i)).toBeInTheDocument();

    // Confirming cancellation updates status and restores seats
    await user.click(within(upcomingSection).getByRole('button', { name: /cancel booking/i }));
    const secondDialog = await screen.findByRole('dialog');
    await user.click(
      within(secondDialog).getByRole('button', { name: /yes, cancel booking/i }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(within(upcomingSection).getByText(/^cancelled$/i)).toBeInTheDocument();
    expect(
      within(upcomingSection).queryByRole('button', { name: /cancel booking/i }),
    ).not.toBeInTheDocument();

    const afterEvent = await eventRepo.getById(upcomingEvent.id);
    expect(afterEvent?.seatsAvailable).toBe(16);

    // Duplicate cancellation & cross-user cancellation are rejected by service/repository
    await expect(
      services.bookingService.cancelBooking('user-a', userUpcomingBooking.id),
    ).rejects.toThrow(/already been cancelled/i);
    await expect(
      services.bookingService.cancelBooking('user-b', userUpcomingBooking.id),
    ).rejects.toThrow(/only the user who made this booking/i);
  });
});
