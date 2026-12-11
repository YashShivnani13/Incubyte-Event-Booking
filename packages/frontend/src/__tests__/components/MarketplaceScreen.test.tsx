import { beforeEach, describe, expect, it } from 'vitest';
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

describe('Stagepass Marketplace Screen', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;
  let services: StagepassServices;

  const futureDate = (daysAhead: number) => new Date(Date.now() + daysAhead * 86_400_000);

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

    await bookingRepo.bookTickets({
      userId: 'other-user',
      userEmail: 'other@stagepass.in',
      eventId: soldOut.id,
      tickets: 1,
    });
  });

  function renderMarketplace() {
    return render(
      <MemoryRouter initialEntries={['/']}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('renders hero copy, primary navigation links, and upcoming event cards', async () => {
    renderMarketplace();

    expect(
      screen.getByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse upcoming events/i })).toHaveAttribute(
      'href',
      '#upcoming-events',
    );
    expect(screen.getByRole('button', { name: /view my bookings/i })).toBeInTheDocument();

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Stagepass' })).toHaveAttribute('href', '/');
    const nav = within(header).getByRole('navigation', { name: /primary navigation/i });
    expect(within(nav).getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: 'My Bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
    expect(within(nav).queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(within(header).getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/auth');

    expect(await screen.findByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
    expect(screen.getByText('India Systems Engineering Summit')).toBeInTheDocument();
    expect(screen.getByText('Capital Derby Finals')).toBeInTheDocument();
    expect(screen.getByText('Showing 3 upcoming events')).toBeInTheDocument();
    expect(screen.getByText('MUM-CON-101')).toBeInTheDocument();
    expect(screen.getByText('₹1,499.00')).toBeInTheDocument();
    expect(screen.getByText('25 seats available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('renders search and filter controls and supports typing, toggling advanced filters, and resetting', async () => {
    const user = userEvent.setup();
    renderMarketplace();

    await screen.findByText('Prateek Kuhad Silhouettes Tour');

    const searchInput = screen.getByRole('searchbox', {
      name: /search events by name, venue, or code/i,
    });
    expect(searchInput).toHaveValue('');

    await user.type(searchInput, 'Bengaluru');
    expect(searchInput).toHaveValue('Bengaluru');

    await waitFor(() => {
      expect(screen.getByText('India Systems Engineering Summit')).toBeInTheDocument();
      expect(screen.queryByText('Prateek Kuhad Silhouettes Tour')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^reset$/i }));

    await waitFor(() => {
      expect(screen.getByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
      expect(searchInput).toHaveValue('');
    });

    await user.click(screen.getByRole('button', { name: /date & price/i }));
    expect(screen.getByRole('button', { name: /hide filters/i })).toBeInTheDocument();

    const fromDateInput = screen.getByLabelText(/from date/i);
    const toDateInput = screen.getByLabelText(/to date/i);
    const minPriceInput = screen.getByLabelText(/min price/i);
    const maxPriceInput = screen.getByLabelText(/max price/i);

    expect(fromDateInput).toHaveAttribute('type', 'date');
    expect(toDateInput).toHaveAttribute('type', 'date');
    expect(minPriceInput).toHaveAttribute('type', 'number');
    expect(maxPriceInput).toHaveAttribute('type', 'number');

    await user.type(minPriceInput, '2000');

    await waitFor(() => {
      expect(screen.getByText('India Systems Engineering Summit')).toBeInTheDocument();
      expect(screen.queryByText('Prateek Kuhad Silhouettes Tour')).not.toBeInTheDocument();
    });
  });

  it('shows empty state when no events match and clears filters via Reset Filters', async () => {
    const user = userEvent.setup();
    renderMarketplace();

    await screen.findByText('Prateek Kuhad Silhouettes Tour');

    const searchInput = screen.getByRole('searchbox', {
      name: /search events by name, venue, or code/i,
    });
    await user.type(searchInput, 'NonexistentFestival2099');

    expect(
      await screen.findByRole('heading', { name: /no upcoming events match your search/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));

    await waitFor(() => {
      expect(screen.getByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
      expect(screen.getByText('Showing 3 upcoming events')).toBeInTheDocument();
    });
  });

  it('navigates from marketplace Sign In link to the authentication screen', async () => {
    const user = userEvent.setup();
    renderMarketplace();

    await screen.findByText('Prateek Kuhad Silhouettes Tour');
    await user.click(screen.getByRole('link', { name: 'Sign In' }));

    expect(await screen.findByRole('heading', { name: /sign in to stagepass/i })).toBeInTheDocument();
  });
});
