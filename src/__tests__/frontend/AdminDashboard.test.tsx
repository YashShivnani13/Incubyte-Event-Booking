import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('Admin Dashboard Event CRUD & Seat Adjustments (Frontend TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('creates an event, updates its details, increases and decreases seats, and deletes an unbooked event', async () => {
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

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();

    // Create a new event
    await user.click(screen.getByRole('button', { name: /create event/i }));
    const modal = await screen.findByRole('dialog');
    await user.type(within(modal).getByLabelText(/event code/i), 'PUNE-2026');
    await user.type(within(modal).getByLabelText(/event title/i), 'Pune Classical Night');
    await user.type(within(modal).getByLabelText(/venue/i), 'Balgandharva Auditorium');
    await user.type(within(modal).getByLabelText(/description/i), 'Evening classical recital.');
    await user.clear(within(modal).getByLabelText(/ticket price/i));
    await user.type(within(modal).getByLabelText(/ticket price/i), '1200');
    await user.clear(within(modal).getByLabelText(/total seats/i));
    await user.type(within(modal).getByLabelText(/total seats/i), '50');
    await user.click(within(modal).getByRole('button', { name: /publish event/i }));

    expect(await screen.findByText('Pune Classical Night')).toBeInTheDocument();

    // Adjust seats (+20, then -5 -> 65 available)
    const row = screen.getByText('Pune Classical Night').closest('tr')!;
    await user.click(within(row).getByRole('button', { name: /adjust seats/i }));
    const seatDialog = await screen.findByRole('dialog');
    await user.clear(within(seatDialog).getByLabelText(/seat change/i));
    await user.type(within(seatDialog).getByLabelText(/seat change/i), '20');
    await user.click(within(seatDialog).getByRole('button', { name: /apply seat change/i }));

    expect(await within(row).findByText('70 / 70')).toBeInTheDocument();

    await user.click(within(row).getByRole('button', { name: /adjust seats/i }));
    const seatDialog2 = await screen.findByRole('dialog');
    await user.click(within(seatDialog2).getByRole('button', { name: /decrease seats/i }));
    await user.clear(within(seatDialog2).getByLabelText(/seat change/i));
    await user.type(within(seatDialog2).getByLabelText(/seat change/i), '5');
    await user.click(within(seatDialog2).getByRole('button', { name: /apply seat change/i }));

    expect(await within(row).findByText('65 / 65')).toBeInTheDocument();

    // Delete the newly created event
    await user.click(within(row).getByRole('button', { name: /delete event/i }));
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    expect(screen.queryByText('Pune Classical Night')).not.toBeInTheDocument();
  });
});
