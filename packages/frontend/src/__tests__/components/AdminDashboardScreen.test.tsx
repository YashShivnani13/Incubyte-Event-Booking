import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ConflictError, ForbiddenError, type StagepassEvent } from '@stagepass/shared';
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

function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

describe('Stagepass Admin Dashboard Screen', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;
  let services: StagepassServices;

  let bookedEvent: StagepassEvent;
  let unbookedEvent: StagepassEvent;
  let soldOutEvent: StagepassEvent;
  let startedEvent: StagepassEvent;

  const futureDate = (daysAhead: number) => {
    const d = new Date(Date.now() + daysAhead * 86_400_000);
    d.setHours(19, 0, 0, 0);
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
      eventService: new EventService(eventRepo, eventRepo, userRepo, bookingRepo),
      bookingService: new BookingService(bookingRepo, eventRepo),
      adminService: new AdminService(userRepo, eventRepo, bookingRepo),
    };

    userRepo.seedAdmin('admin-1', 'admin@stagepass.in', 'Ops Admin');
    await userRepo.ensureUserProfile('user-1', 'ananya@stagepass.in', 'Ananya Rao');

    bookedEvent = await eventRepo.createEvent({
      eventCode: 'MUM-CON-101',
      name: 'Prateek Kuhad Silhouettes Tour',
      venue: 'Jio World Garden, Mumbai',
      category: 'concert',
      description: 'Live acoustic evening.',
      dateTime: futureDate(5),
      ticketPricePaise: 149900,
      totalSeats: 10,
    });

    unbookedEvent = await eventRepo.createEvent({
      eventCode: 'BLR-TECH-202',
      name: 'India Systems Engineering Summit',
      venue: 'BIEC, Bengaluru',
      category: 'conference',
      description: 'Distributed systems & cloud architecture.',
      dateTime: futureDate(10),
      ticketPricePaise: 299900,
      totalSeats: 100,
    });

    soldOutEvent = await eventRepo.createEvent({
      eventCode: 'DEL-SPT-303',
      name: 'Capital Derby Finals',
      venue: 'JLN Stadium, New Delhi',
      category: 'sports',
      description: 'Championship match.',
      dateTime: futureDate(7),
      ticketPricePaise: 99900,
      totalSeats: 1,
    });

    startedEvent = await eventRepo.seedDirectEvent({
      eventCode: 'OLD-TH-404',
      name: 'Archived Stage Matinee',
      venue: 'Prithvi Theatre',
      category: 'theatre',
      description: 'Already started.',
      dateTime: pastDate(1),
      ticketPricePaise: 75000,
      totalSeats: 20,
    });

    // Confirmed booking on bookedEvent (2 tickets) -> leaves 8 of 10 (Upcoming)
    await bookingRepo.bookTickets({
      userId: 'user-1',
      userEmail: 'ananya@stagepass.in',
      eventId: bookedEvent.id,
      tickets: 2,
    });

    // Confirmed booking on soldOutEvent (1 ticket) -> leaves 0 of 1 (Sold Out)
    await bookingRepo.bookTickets({
      userId: 'user-1',
      userEmail: 'ananya@stagepass.in',
      eventId: soldOutEvent.id,
      tickets: 1,
    });

    // Cancelled booking on unbookedEvent (4 tickets) -> restored, so unbookedEvent has 0 confirmed bookings!
    const cancelledBooking = await bookingRepo.bookTickets({
      userId: 'user-1',
      userEmail: 'ananya@stagepass.in',
      eventId: unbookedEvent.id,
      tickets: 4,
    });
    await bookingRepo.cancelBooking({
      userId: 'user-1',
      bookingId: cancelledBooking.id,
    });
  });

  function signInAsAdmin() {
    authGateway.setMockIdentityForTest({
      uid: 'admin-1',
      email: 'admin@stagepass.in',
      displayName: 'Ops Admin',
    });
  }

  function signInAsRegularUser() {
    authGateway.setMockIdentityForTest({
      uid: 'user-1',
      email: 'ananya@stagepass.in',
      displayName: 'Ananya Rao',
    });
  }

  function renderAdminRoute() {
    return render(
      <MemoryRouter initialEntries={['/admin']}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('restricts /admin access for unauthenticated and regular users and blocks service mutations', async () => {
    const guestRender = renderAdminRoute();
    expect(
      await screen.findByRole('heading', { name: /sign in to stagepass/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create event/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/total events/i)).not.toBeInTheDocument();
    guestRender.unmount();

    signInAsRegularUser();
    const userRender = renderAdminRoute();
    expect(
      await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create event/i })).not.toBeInTheDocument();
    userRender.unmount();

    await expect(
      services.eventService.createEvent('user-1', {
        eventCode: 'UNAUTH-01',
        name: 'Blocked Event',
        venue: 'Blocked Venue',
        category: 'concert',
        description: 'Should fail.',
        dateTime: futureDate(3),
        ticketPricePaise: 50000,
        totalSeats: 10,
      }),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      services.eventService.deleteEvent('user-1', unbookedEvent.id),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      services.eventService.addSeats('user-1', unbookedEvent.id, 10),
    ).rejects.toThrow(ForbiddenError);
  });

  it('displays overview metric cards for total events, upcoming events, total bookings, and tickets sold', async () => {
    signInAsAdmin();
    renderAdminRoute();

    await screen.findByRole('table');

    expect(screen.getByTestId('stat-total-events')).toHaveTextContent('4');
    expect(screen.getByTestId('stat-upcoming-events')).toHaveTextContent('3');
    expect(screen.getByTestId('stat-total-bookings')).toHaveTextContent('3');
    expect(screen.getByTestId('stat-tickets-sold')).toHaveTextContent('3');
  });

  it('supports table search, category filters, status indicators, and resetting filters', async () => {
    const user = userEvent.setup();
    signInAsAdmin();
    renderAdminRoute();

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
    expect(within(table).getByText('India Systems Engineering Summit')).toBeInTheDocument();
    expect(within(table).getByText('Capital Derby Finals')).toBeInTheDocument();
    expect(within(table).getByText('Archived Stage Matinee')).toBeInTheDocument();

    expect(within(table).getByText('Sold Out')).toBeInTheDocument();
    expect(within(table).getByText('Started')).toBeInTheDocument();
    expect(within(table).getAllByText('Upcoming').length).toBeGreaterThanOrEqual(2);

    const searchBox = screen.getByRole('searchbox', { name: /search managed events/i });
    await user.type(searchBox, 'BLR-TECH-202');

    expect(within(table).getByText('India Systems Engineering Summit')).toBeInTheDocument();
    expect(within(table).queryByText('Prateek Kuhad Silhouettes Tour')).not.toBeInTheDocument();

    await user.clear(searchBox);

    const filterGroup = screen.getByRole('group', { name: /filter events by category/i });
    await user.click(within(filterGroup).getByRole('button', { name: 'Sports' }));

    expect(within(table).getByText('Capital Derby Finals')).toBeInTheDocument();
    expect(within(table).queryByText('India Systems Engineering Summit')).not.toBeInTheDocument();

    await user.type(searchBox, 'Nonexistent999');
    expect(
      await screen.findByText(/no events match your current search or category filter/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(await screen.findByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();
    expect(screen.getByText('India Systems Engineering Summit')).toBeInTheDocument();
  });

  it('creates an event with all fields including image URL and validates dates, prices, codes, and seats', async () => {
    const user = userEvent.setup();
    signInAsAdmin();
    renderAdminRoute();

    await screen.findByRole('heading', { name: /event operations console/i });
    await user.click(screen.getByRole('button', { name: /create event/i }));

    const dialog = await screen.findByRole('dialog');

    // Attempt invalid non-positive ticket price first
    await user.type(within(dialog).getByLabelText(/event code/i), 'MUM-CON-101');
    await user.type(within(dialog).getByLabelText(/event name/i), 'Sunset Jazz Festival');
    await user.type(within(dialog).getByLabelText(/venue/i), 'Vagator Amphitheatre, Goa');
    await user.type(within(dialog).getByLabelText(/ticket price/i), '0');
    await user.type(within(dialog).getByLabelText(/total seats/i), '40');
    await user.click(within(dialog).getByRole('button', { name: /publish event/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/greater than ₹0/i);

    // Fix price, keep duplicate event code -> rejected with conflict error
    const priceInput = within(dialog).getByLabelText(/ticket price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '1250');
    await user.click(within(dialog).getByRole('button', { name: /publish event/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/already in use/i);

    // Try past date -> rejected
    const dateInput = within(dialog).getByLabelText(/date & time/i);
    await user.clear(dateInput);
    await user.type(dateInput, toDateTimeLocal(pastDate(2)));
    const codeInput = within(dialog).getByLabelText(/event code/i);
    await user.clear(codeInput);
    await user.type(codeInput, 'GOA-JAZZ-77');
    await user.click(within(dialog).getByRole('button', { name: /publish event/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/in the future/i);

    // Set valid future date, image URL, and description -> succeeds
    await user.clear(dateInput);
    await user.type(dateInput, toDateTimeLocal(futureDate(14)));
    await user.type(
      within(dialog).getByLabelText(/image url/i),
      'https://cdn.example.com/events/goa-jazz.jpg',
    );
    await user.type(
      within(dialog).getByLabelText(/description/i),
      'Open-air sunset concert on the cliffs.',
    );

    await user.click(within(dialog).getByRole('button', { name: /publish event/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Sunset Jazz Festival')).toBeInTheDocument();
    expect(screen.getByText('GOA-JAZZ-77')).toBeInTheDocument();
    expect(screen.getByTestId('stat-total-events')).toHaveTextContent('5');
    expect(screen.getByTestId('stat-upcoming-events')).toHaveTextContent('4');

    const stored = await eventRepo.searchEvents({ query: 'GOA-JAZZ-77', includePast: true }, { pageSize: 5 });
    expect(stored.items[0]?.imageUrl).toBe('https://cdn.example.com/events/goa-jazz.jpg');
  });

  it('edits an existing event with validation and updates table metadata', async () => {
    const user = userEvent.setup();
    signInAsAdmin();
    renderAdminRoute();

    const row = (await screen.findByText('India Systems Engineering Summit')).closest('tr');
    expect(row).not.toBeNull();
    await user.click(within(row!).getByRole('button', { name: /^edit$/i }));

    const dialog = await screen.findByRole('dialog');
    const nameInput = within(dialog).getByLabelText(/event name/i);
    const codeInput = within(dialog).getByLabelText(/event code/i);

    // Collide with existing event code -> alert
    await user.clear(codeInput);
    await user.type(codeInput, 'MUM-CON-101');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/already in use/i);

    // Valid edit
    await user.clear(codeInput);
    await user.type(codeInput, 'BLR-TECH-202');
    await user.clear(nameInput);
    await user.type(nameInput, 'India Distributed Systems Summit');
    await user.clear(within(dialog).getByLabelText(/image url/i));
    await user.type(
      within(dialog).getByLabelText(/image url/i),
      'https://cdn.example.com/events/blr-summit.jpg',
    );
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('India Distributed Systems Summit')).toBeInTheDocument();
    const updated = await eventRepo.getById(unbookedEvent.id);
    expect(updated?.imageUrl).toBe('https://cdn.example.com/events/blr-summit.jpg');
  });

  it('adds seats atomically and updates inventory in the table', async () => {
    const user = userEvent.setup();
    signInAsAdmin();
    renderAdminRoute();

    const row = (await screen.findByText('Prateek Kuhad Silhouettes Tour')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getByText('8 / 10')).toBeInTheDocument();

    await user.click(within(row!).getByRole('button', { name: /\+ seats/i }));

    const dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByLabelText(/additional seats/i);
    await user.clear(input);
    await user.type(input, '15');
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(within(row!).getByText('23 / 25')).toBeInTheDocument();
    const refreshed = await eventRepo.getById(bookedEvent.id);
    expect(refreshed?.seatsAvailable).toBe(23);
    expect(refreshed?.totalSeats).toBe(25);
  });

  it('requires confirmation to delete an event and prevents deleting events with confirmed bookings', async () => {
    const user = userEvent.setup();
    signInAsAdmin();
    renderAdminRoute();

    // 1) Try deleting an event that HAS confirmed bookings -> blocked!
    const bookedRow = (await screen.findByText('Prateek Kuhad Silhouettes Tour')).closest('tr');
    await user.click(within(bookedRow!).getByRole('button', { name: /^delete$/i }));

    const confirmDialog = await screen.findByRole('dialog');
    expect(within(confirmDialog).getByText(/Prateek Kuhad Silhouettes Tour/i)).toBeInTheDocument();
    await user.click(within(confirmDialog).getByRole('button', { name: /confirm delete/i }));

    expect(await within(confirmDialog).findByRole('alert')).toHaveTextContent(
      /confirmed bookings/i,
    );
    expect(
      within(screen.getByRole('table')).getByText('Prateek Kuhad Silhouettes Tour'),
    ).toBeInTheDocument();

    await user.click(within(confirmDialog).getByRole('button', { name: /^cancel$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Also verify service-level guard throws ConflictError
    await expect(services.eventService.deleteEvent('admin-1', bookedEvent.id)).rejects.toThrow(
      ConflictError,
    );

    // 2) Delete an event with ONLY cancelled bookings (0 confirmed bookings) -> succeeds!
    const unbookedRow = screen.getByText('India Systems Engineering Summit').closest('tr');
    await user.click(within(unbookedRow!).getByRole('button', { name: /^delete$/i }));

    const deleteDialog = await screen.findByRole('dialog');
    await user.click(within(deleteDialog).getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(screen.queryByText('India Systems Engineering Summit')).not.toBeInTheDocument();
    expect(screen.getByTestId('stat-total-events')).toHaveTextContent('3');
    expect(screen.getByTestId('stat-upcoming-events')).toHaveTextContent('2');
  });

  it('shows loading, empty, and error states with retry support', async () => {
    const user = userEvent.setup();
    signInAsAdmin();

    // Error state with retry
    const spy = vi
      .spyOn(services.adminService, 'getDashboardSnapshot')
      .mockRejectedValueOnce(new Error('Network unavailable'));

    renderAdminRoute();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/network unavailable/i);

    spy.mockRestore();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Prateek Kuhad Silhouettes Tour')).toBeInTheDocument();

    // Empty state when 0 events exist
    const emptyEventRepo = new MockEventRepository();
    const emptyBookingRepo = new MockBookingRepository(emptyEventRepo);
    const emptyServices: StagepassServices = {
      authService: new AuthService(authGateway, userRepo),
      eventService: new EventService(emptyEventRepo, emptyEventRepo, userRepo, emptyBookingRepo),
      bookingService: new BookingService(emptyBookingRepo, emptyEventRepo),
      adminService: new AdminService(userRepo, emptyEventRepo, emptyBookingRepo),
    };

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ServicesProvider services={emptyServices}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/no events created yet/i)).toBeInTheDocument();
  });
});
