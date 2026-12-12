import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('Settings Modal, Tiered Ticket Bill & Entry QR Pass (Frontend TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('supports editing profile, switching language, and signing out from Settings', async () => {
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

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();

    // Header should NOT render Sign Out or inline language switcher buttons anymore
    const banner = screen.getByRole('banner');
    expect(within(banner).queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
    expect(within(banner).queryByRole('button', { name: 'हिन्दी' })).not.toBeInTheDocument();

    // Open Settings modal from TopBar
    await user.click(screen.getByRole('button', { name: /settings/i }));
    const dialog = await screen.findByRole('dialog', { name: /account settings/i });

    // Email must be read-only / disabled inside Settings
    const emailInput = within(dialog).getByLabelText(/email address/i);
    expect(emailInput).toBeDisabled();
    expect(emailInput).toHaveValue('user@stagepass.local');

    // Edit user profile display name & save
    const nameInput = within(dialog).getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Priya Menon');
    await user.click(within(dialog).getByRole('button', { name: /save profile/i }));

    expect(await screen.findByText('Priya Menon')).toBeInTheDocument();

    // Re-open Settings, switch language inside Settings to Hindi, then Sign Out
    await user.click(screen.getByRole('button', { name: /settings/i }));
    const reopenedDialog = await screen.findByRole('dialog', { name: /account settings/i });
    await user.click(within(reopenedDialog).getByRole('button', { name: 'हिन्दी' }));

    expect(await screen.findByRole('heading', { name: /खाता सेटिंग्स/i })).toBeInTheDocument();

    await user.click(within(reopenedDialog).getByRole('button', { name: /लॉग आउट करें/i }));
    expect(await screen.findByRole('heading', { name: /वापसी पर स्वागत है/i })).toBeInTheDocument();
  });

  it('selects VIP tier with live bill breakdown and displays scannable Entry QR in My Bookings', async () => {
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

    expect(await screen.findByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /monsoon strings & acoustic evening/i }));

    expect(
      await screen.findByRole('heading', { name: /monsoon strings & acoustic evening/i }),
    ).toBeInTheDocument();

    // Base ticket is ₹2,499; selecting VIP (2.2x) sets unit price to ₹5,497.80, 2 tickets => ₹10,995.60
    await user.click(screen.getByTestId('tier-option-vip'));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));

    const bill = screen.getByTestId('booking-bill');
    expect(within(bill).getByText('VIP Lounge')).toBeInTheDocument();
    expect(within(bill).getByText('× 2')).toBeInTheDocument();
    expect(within(bill).getByTestId('bill-total')).toHaveTextContent('10,995.60');

    await user.click(screen.getByRole('button', { name: /book 2 tickets/i }));

    // Animated Ticket Booked confirmation screen with VIP tier, QR pass & interactive stub tear
    const bookedScreen = await screen.findByTestId('ticket-booked-screen');
    expect(within(bookedScreen).getByRole('heading', { name: /ticket confirmed!/i })).toBeInTheDocument();
    expect(within(bookedScreen).getByText('VIP Lounge')).toBeInTheDocument();
    const tearBtn = within(bookedScreen).getByRole('button', { name: /tap stub to preview tear/i });
    await user.click(tearBtn);
    expect(within(bookedScreen).getByText(/stub detached/i)).toBeInTheDocument();

    await user.click(within(bookedScreen).getByRole('link', { name: /view my bookings/i }));

    // In My Bookings, confirmed ticket shows VIP tier & Entry QR SVG
    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    const card = await screen.findByTestId('booking-item');
    expect(within(card).getByText(/vip lounge/i)).toBeInTheDocument();
    expect(
      within(card).getByRole('img', { name: /digital entry pass - monsoon strings/i }),
    ).toBeInTheDocument();

    // Clicking Entry QR opens enlarged pass dialog
    await user.click(within(card).getByRole('button', { name: /^entry qr$/i }));
    const qrDialog = await screen.findByRole('dialog', { name: /digital entry pass/i });
    expect(
      within(qrDialog).getByRole('img', { name: /digital entry pass - monsoon strings/i }),
    ).toBeInTheDocument();
    await user.click(within(qrDialog).getAllByRole('button', { name: /close pass/i })[0]!);
    expect(screen.queryByRole('dialog', { name: /digital entry pass/i })).not.toBeInTheDocument();

    // Cancelling hides the Entry QR button/pass
    await user.click(within(card).getByRole('button', { name: /cancel booking/i }));
    expect(await within(card).findByText(/cancelled/i)).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: /^entry qr$/i })).not.toBeInTheDocument();
  });
});
