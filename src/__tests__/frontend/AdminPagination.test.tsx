import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';
import type { IApiClient } from '../../client/api/types.ts';

describe('AdminDashboardPage Cursor Pagination (TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('loads paginated overview and fetches next pages when Load More Events / Load More Bookings are clicked', async () => {
    const user = userEvent.setup();
    const base = createInMemoryApiClient();

    // Seed an extra event and 3 bookings so both lists have 3 items
    await base.login('admin@stagepass.local', 'Admin@123');
    await base.createEvent({
      eventCode: 'P3-EVT',
      title: 'Third Paginated Event',
      venue: 'Jaipur Palace',
      category: 'concert',
      description: 'Third event for pagination.',
      dateTimeIso: new Date(Date.now() + 25 * 86_400_000).toISOString(),
      ticketPricePaise: 150000,
      totalSeats: 90,
    });
    await base.logout();

    await base.login('user@stagepass.local', 'User@123');
    const allEvts = await base.listEvents();
    await base.bookTickets(allEvts[0]!.id, 1, 'silver');
    await base.bookTickets(allEvts[1]!.id, 2, 'silver');
    await base.bookTickets(allEvts[2]!.id, 1, 'silver');
    await base.logout();

    const getOverviewSpy = vi.fn((opts?: Parameters<IApiClient['getAdminOverview']>[0]) =>
      base.getAdminOverview({
        eventsLimit: 2,
        bookingsLimit: 2,
        ...opts,
      }),
    );

    const api: IApiClient = {
      ...base,
      getAdminOverview: getOverviewSpy,
    };

    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'admin@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'Admin@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();

    // Page 1 shows 2 events + Load more events button, while stats reflect all 3 events
    expect(await screen.findByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();
    expect(screen.getByText('North Zone Night Football Cup')).toBeInTheDocument();
    expect(screen.queryByText('Third Paginated Event')).not.toBeInTheDocument();

    const loadMoreEventsBtn = screen.getByRole('button', { name: /load more events/i });
    await user.click(loadMoreEventsBtn);

    expect(await screen.findByText('Third Paginated Event')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /load more events/i })).not.toBeInTheDocument();

    // Switch to Bookings tab and load more bookings
    await user.click(screen.getByRole('tab', { name: /all bookings/i }));
    const tableRowsBefore = screen.getAllByRole('row');
    // 1 header row + 2 data rows
    expect(tableRowsBefore).toHaveLength(3);

    const loadMoreBookingsBtn = screen.getByRole('button', { name: /load more bookings/i });
    await user.click(loadMoreBookingsBtn);

    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(screen.queryByRole('button', { name: /load more bookings/i })).not.toBeInTheDocument();
  });
});
