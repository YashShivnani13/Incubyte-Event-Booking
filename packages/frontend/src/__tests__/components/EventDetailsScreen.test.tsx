import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { StagepassEvent } from '@stagepass/shared';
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

describe('Stagepass Event Details & Ticket Booking Interface', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;
  let services: StagepassServices;

  let upcomingEvent: StagepassEvent;
  let soldOutEvent: StagepassEvent;
  let startedEvent: StagepassEvent;

  const futureDate = (daysAhead: number) => {
    const d = new Date(Date.now() + daysAhead * 86_400_000);
    d.setHours(19, 30, 0, 0);
    return d;
  };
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

    upcomingEvent = await eventRepo.createEvent({
      eventCode: 'MUM-CON-101',
      name: 'Prateek Kuhad Silhouettes Tour',
      venue: 'Jio World Garden, Mumbai',
      category: 'concert',
      description: 'Full acoustic and live band set under the open Mumbai sky.',
      dateTime: futureDate(5),
      ticketPricePaise: 149900,
      totalSeats: 5,
      imageUrl: '/src/assets/images/cat_concert_1796966454643.jpg',
    });

    soldOutEvent = await eventRepo.createEvent({
      eventCode: 'DEL-SPT-303',
      name: 'Capital Derby Finals',
      venue: 'JLN Stadium, New Delhi',
      category: 'sports',
      description: 'Championship match under floodlights.',
      dateTime: futureDate(7),
      ticketPricePaise: 99900,
      totalSeats: 1,
    });

    await bookingRepo.bookTickets({
      userId: 'other-user',
      userEmail: 'other@stagepass.in',
      eventId: soldOutEvent.id,
      tickets: 1,
    });

    startedEvent = await eventRepo.seedDirectEvent({
      eventCode: 'OLD-TH-404',
      name: 'Archived Stage Matinee',
      venue: 'Prithvi Theatre',
      category: 'theatre',
      description: 'Performance has already started.',
      dateTime: pastDate(1),
      ticketPricePaise: 75000,
      totalSeats: 10,
    });
  });

  function renderAt(initialRoute: string) {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('navigates between marketplace and event details and displays full event metadata', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const eventLink = await screen.findByRole('link', { name: 'Prateek Kuhad Silhouettes Tour' });
    await user.click(eventLink);

    expect(
      await screen.findByRole('heading', { name: 'Prateek Kuhad Silhouettes Tour' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Prateek Kuhad Silhouettes Tour' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Full acoustic and live band set under the open Mumbai sky.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Jio World Garden, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('5 of 5 seats')).toBeInTheDocument();
    expect(screen.getByText('Date')).toBeInTheDocument();
    expect(screen.getByText('Time')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /back to events/i }));
    expect(
      await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();
  });

  it('enforces quantity bounds (1 to available seats) and updates live price summary', async () => {
    const user = userEvent.setup();
    renderAt(`/events/${upcomingEvent.id}`);

    await screen.findByRole('heading', { name: 'Prateek Kuhad Silhouettes Tour' });

    const qtyInput = screen.getByRole('spinbutton', { name: /^ticket quantity$/i });
    const decrementBtn = screen.getByRole('button', { name: /decrease ticket quantity/i });
    const incrementBtn = screen.getByRole('button', { name: /increase ticket quantity/i });

    expect(qtyInput).toHaveValue(1);
    expect(qtyInput).toHaveAttribute('min', '1');
    expect(qtyInput).toHaveAttribute('max', '5');
    expect(decrementBtn).toBeDisabled();
    expect(screen.getByTestId('live-total-price')).toHaveTextContent('₹1,499.00');

    await user.click(incrementBtn);
    await user.click(incrementBtn);

    expect(qtyInput).toHaveValue(3);
    expect(decrementBtn).toBeEnabled();
    expect(screen.getByTestId('live-total-price')).toHaveTextContent('₹4,497.00');

    await user.click(incrementBtn);
    await user.click(incrementBtn);

    expect(qtyInput).toHaveValue(5);
    expect(incrementBtn).toBeDisabled();
    expect(screen.getByTestId('live-total-price')).toHaveTextContent('₹7,495.00');

    await user.clear(qtyInput);
    await user.type(qtyInput, '8');

    expect(screen.getByRole('alert')).toHaveTextContent(/between 1 and 5/i);
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeDisabled();
  });

  it('opens confirmation modal, updates mock seat availability, and creates a mock booking', async () => {
    const user = userEvent.setup();
    authGateway.setMockIdentityForTest({
      uid: 'attendee-1',
      email: 'ananya@stagepass.in',
      displayName: 'Ananya Rao',
    });

    renderAt(`/events/${upcomingEvent.id}`);

    await screen.findByRole('heading', { name: 'Prateek Kuhad Silhouettes Tour' });

    const incrementBtn = screen.getByRole('button', { name: /increase ticket quantity/i });
    await user.click(incrementBtn);
    await user.click(incrementBtn);

    expect(screen.getByTestId('live-total-price')).toHaveTextContent('₹4,497.00');

    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /confirm your booking/i })).toBeInTheDocument();
    expect(within(dialog).getByText('3 tickets')).toBeInTheDocument();
    expect(within(dialog).getByText('₹4,497.00')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(screen.getByText('2 of 5 seats')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(
      /reserved 3 tickets for ₹4,497\.00/i,
    );

    await user.click(screen.getByRole('link', { name: /view my bookings/i }));
    const main = screen.getByRole('main');
    expect(await within(main).findByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
    expect(within(main).getByText(/3 tickets/i)).toBeInTheDocument();
    expect(within(main).getByText('₹4,497.00')).toBeInTheDocument();
  });

  it('prevents booking sold-out events', async () => {
    renderAt(`/events/${soldOutEvent.id}`);

    await screen.findByRole('heading', { name: 'Capital Derby Finals' });
    expect(screen.getByText(/all seats for this event are currently sold out/i)).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /^ticket quantity$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /decrease ticket quantity/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /increase ticket quantity/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('prevents booking events that have already started', async () => {
    renderAt(`/events/${startedEvent.id}`);
    await screen.findByRole('heading', { name: 'Archived Stage Matinee' });
    expect(
      screen.getByText(/this event has already started and ticket booking is closed/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /^ticket quantity$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });

  it('shows a clean not-found view when eventId does not exist', async () => {
    renderAt('/events/missing-event-999');

    expect(await screen.findByRole('heading', { name: /event not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');
  });
});
