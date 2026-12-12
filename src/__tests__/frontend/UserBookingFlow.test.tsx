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
    expect(await screen.findByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /open in google maps: jio world garden, mumbai/i }),
    ).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=Jio%20World%20Garden%2C%20Mumbai',
    );

    // Filter by category Sports
    await user.click(screen.getByRole('button', { name: /^sports$/i }));
    expect(screen.getByText('North Zone Night Football Cup')).toBeInTheDocument();
    expect(screen.queryByText('Monsoon Strings & Acoustic Evening')).not.toBeInTheDocument();

    // Reset filter and open Monsoon Strings event
    await user.click(screen.getByRole('button', { name: /^all$/i }));
    await user.click(screen.getByRole('link', { name: /monsoon strings & acoustic evening/i }));

    expect(
      await screen.findByRole('heading', { name: /monsoon strings & acoustic evening/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open in google maps/i })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=Jio%20World%20Garden%2C%20Mumbai',
    );

    // Increase ticket count to 3
    const increaseTicketsBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(increaseTicketsBtn);
    await user.click(increaseTicketsBtn);

    expect(screen.getByTestId('ticket-quantity')).toHaveTextContent('3');
    await user.click(screen.getByRole('button', { name: /book 3 tickets/i }));

    // Displays animated Ticket Booked confirmation screen with QR pass & replay action
    const bookedScreen = await screen.findByTestId('ticket-booked-screen');
    expect(within(bookedScreen).getByRole('heading', { name: /ticket confirmed!/i })).toBeInTheDocument();
    expect(within(bookedScreen).getByRole('img', { name: /digital entry pass/i })).toBeInTheDocument();
    expect(within(bookedScreen).getByRole('button', { name: /replay animation/i })).toBeInTheDocument();
    await user.click(within(bookedScreen).getByRole('link', { name: /view my bookings/i }));

    // Navigates to My Bookings with confirmed booking and Google Maps link
    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    expect(await screen.findByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();
    expect(screen.getByText(/3 tickets/i)).toBeInTheDocument();

    const bookingCard = screen.getByTestId('booking-item');
    expect(
      within(bookingCard).getByRole('link', {
        name: /open in google maps: jio world garden, mumbai/i,
      }),
    ).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=Jio%20World%20Garden%2C%20Mumbai',
    );

    // Cancel booking before event start
    await user.click(within(bookingCard).getByRole('button', { name: /cancel booking/i }));

    expect(await within(bookingCard).findByText(/cancelled/i)).toBeInTheDocument();
  });
});
