import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('Rich Event Guide Sections & Custom Stage/Venue Fields', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('displays Start Timing, Who’s Taking the Stage, About the Venue, Things to Know, and More (T&C, FAQs) in Events card and Detail view', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();

    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    const monsoonCard = await screen.findByTestId('event-card-MUM-CON-101');
    expect(within(monsoonCard).getByText(/starts:/i)).toBeInTheDocument();
    expect(within(monsoonCard).queryByText(/who's taking the stage/i)).not.toBeInTheDocument();
    expect(within(monsoonCard).queryByText(/about the venue/i)).not.toBeInTheDocument();
    expect(
      within(monsoonCard).queryByRole('button', { name: /things to know & more/i }),
    ).not.toBeInTheDocument();

    // Open Event Detail view and verify prominent Start Timing, Stage, Venue, Things to Know, and More (T&C + FAQs)
    await user.click(
      within(monsoonCard).getByRole('link', { name: /monsoon strings & acoustic evening/i }),
    );

    const timingBar = await screen.findByTestId('event-start-timing');
    expect(within(timingBar).getByText(/start timing/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /who's taking the stage/i })).toBeInTheDocument();
    expect(screen.getByText(/rohan & the acoustic ensemble/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /about the venue/i })).toBeInTheDocument();
    expect(screen.getByText(/open-air landscaped concert lawn/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /things to know/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^more$/i })).toBeInTheDocument();

    // Switch More tabs on Detail page
    expect(screen.getByText(/each entry qr pass admits only/i)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /^faqs$/i }));
    expect(
      await screen.findByRole('button', { name: /when should i reach the venue/i }),
    ).toBeInTheDocument();
  });

  it('allows admins to specify custom Who’s Taking the Stage and About the Venue details when creating an event', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();

    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'admin@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'Admin@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await user.click(await screen.findByRole('button', { name: /create event/i }));
    const modal = await screen.findByRole('dialog');

    await user.type(within(modal).getByLabelText(/event code/i), 'JAZZ-99');
    await user.type(within(modal).getByLabelText(/event title/i), 'Midnight Jazz Courtyard');
    await user.type(within(modal).getByLabelText(/venue/i), 'Kala Ghoda Studio');
    await user.type(within(modal).getByLabelText(/description/i), 'Late evening quartet set.');
    await user.type(
      within(modal).getByLabelText(/who's taking the stage/i),
      'Rohan Quartet featuring Maya on Saxophone',
    );
    await user.type(
      within(modal).getByLabelText(/location & seating notes/i),
      'Heritage sandstone courtyard with 120 acoustic seats.',
    );

    await user.click(within(modal).getByRole('button', { name: /publish event/i }));
    expect(await screen.findByText('Midnight Jazz Courtyard')).toBeInTheDocument();

    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('link', { name: /^events$/i }));

    const newCard = await screen.findByTestId('event-card-JAZZ-99');
    expect(
      within(newCard).queryByText(/rohan quartet featuring maya on saxophone/i),
    ).not.toBeInTheDocument();
    expect(
      within(newCard).queryByText(/heritage sandstone courtyard with 120 acoustic seats/i),
    ).not.toBeInTheDocument();

    await user.click(within(newCard).getByRole('link', { name: /midnight jazz courtyard/i }));
    expect(
      await screen.findByText(/rohan quartet featuring maya on saxophone/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/heritage sandstone courtyard with 120 acoustic seats/i),
    ).toBeInTheDocument();
  });

  it('shows footer only on Events dashboard, pins the right-side ticket card on EventDetailPage, and keeps TicketBookedScreen single-viewport', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();

    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    // Footer is visible on Events dashboard
    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    // Navigate to My Bookings -> footer must NOT render
    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('link', { name: /my bookings/i }));
    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();

    // Return to Events dashboard and open an event detail page -> footer must NOT render
    await user.click(within(header).getByRole('link', { name: /^events$/i }));
    const monsoonCard = await screen.findByTestId('event-card-MUM-CON-101');
    await user.click(
      within(monsoonCard).getByRole('link', { name: /monsoon strings & acoustic evening/i }),
    );
    expect(
      await screen.findByRole('heading', { name: /monsoon strings & acoustic evening/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();

    // Right-side ticket price card must be pinned with sticky/viewport-fit styling
    const priceCard = screen.getByTestId('ticket-price-card');
    expect(priceCard.className).toMatch(/lg:sticky/);
    expect(priceCard.className).toMatch(/lg:max-h-/);

    // Complete booking -> TicketBookedScreen uses single-viewport layout and no footer
    await user.click(screen.getByRole('button', { name: /book 1 ticket/i }));
    const bookedScreen = await screen.findByTestId('ticket-booked-screen');
    expect(bookedScreen.className).toMatch(/min-h-\[calc\(100dvh-4rem\)\]/);
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });
});
