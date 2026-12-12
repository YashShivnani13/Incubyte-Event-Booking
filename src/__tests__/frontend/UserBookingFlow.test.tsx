import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('User Event Discovery, Multi-Ticket Booking & Cancellation (Frontend TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('filters events, books multiple tickets, views personal bookings, and cancels before start', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();

    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    // Log in as seeded attendee
    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(await screen.findByText('Arijit & Symphony Acoustic Night')).toBeInTheDocument();

    // Filter by category Sports
    await user.click(screen.getByRole('button', { name: /^sports$/i }));
    expect(screen.getByText('Capital Premier Night Derby')).toBeInTheDocument();
    expect(screen.queryByText('Arijit & Symphony Acoustic Night')).not.toBeInTheDocument();

    // Reset filter and open Arijit event
    await user.click(screen.getByRole('button', { name: /^all$/i }));
    await user.click(screen.getByRole('link', { name: /arijit & symphony acoustic night/i }));

    expect(
      await screen.findByRole('heading', { name: /arijit & symphony acoustic night/i }),
    ).toBeInTheDocument();

    // Increase ticket count to 3
    const increaseTicketsBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(increaseTicketsBtn);
    await user.click(increaseTicketsBtn);

    expect(screen.getByTestId('ticket-quantity')).toHaveTextContent('3');
    await user.click(screen.getByRole('button', { name: /book 3 tickets/i }));

    // Navigates to My Bookings with confirmed booking
    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    expect(await screen.findByText('Arijit & Symphony Acoustic Night')).toBeInTheDocument();
    expect(screen.getByText(/3 tickets/i)).toBeInTheDocument();

    // Cancel booking before event start
    const bookingCard = screen.getByTestId('booking-item');
    await user.click(within(bookingCard).getByRole('button', { name: /cancel booking/i }));

    expect(await within(bookingCard).findByText(/cancelled/i)).toBeInTheDocument();
  });
});
