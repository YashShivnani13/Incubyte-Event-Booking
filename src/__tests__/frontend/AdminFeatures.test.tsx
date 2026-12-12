import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('Admin Google Maps Links, Custom Ticket Tiers, Event Edit/Attendees & QR Scanner', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('replaces My Bookings with QR Scanner for admins, adds custom Maps link & tiers, blocks admin booking, and scans passes', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();

    // Seed a user booking via the API client first so we have an attendee & QR payload to inspect/scan
    const userSession = await api.login('user@stagepass.local', 'User@123');
    const seededEvents = await api.listEvents({});
    const targetEvent = seededEvents[0]!;
    const booked = await api.bookTickets(targetEvent.id, 2, 'gold');
    await api.logout();

    expect(userSession.email).toBe('user@stagepass.local');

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

    // TopBar shows QR Scanner and does NOT show My Bookings
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: /qr scanner/i })).toBeInTheDocument();
    expect(within(header).queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();

    // Create event with Google Maps link and custom ticket tier pricing
    await user.click(screen.getByRole('button', { name: /create event/i }));
    const modal = await screen.findByRole('dialog');
    await user.type(within(modal).getByLabelText(/event code/i), 'INDIE-26');
    await user.type(within(modal).getByLabelText(/event title/i), 'Indie Rooftop Acoustic');
    await user.type(within(modal).getByLabelText(/venue/i), 'AntiSocial Lower Parel');
    await user.type(
      within(modal).getByLabelText(/google maps location link/i),
      'https://maps.google.com/?q=AntiSocial+Mumbai',
    );
    await user.type(within(modal).getByLabelText(/description/i), 'Intimate acoustic showcase.');

    // Customize tier 1 and tier 2 names and prices
    const tier0Name = within(modal).getByLabelText(/tier 1 name/i);
    const tier0Price = within(modal).getByLabelText(/tier 1 price/i);
    await user.clear(tier0Name);
    await user.type(tier0Name, 'Early Bird');
    await user.clear(tier0Price);
    await user.type(tier0Price, '800');

    const tier1Name = within(modal).getByLabelText(/tier 2 name/i);
    const tier1Price = within(modal).getByLabelText(/tier 2 price/i);
    await user.clear(tier1Name);
    await user.type(tier1Name, 'Backstage Pass');
    await user.clear(tier1Price);
    await user.type(tier1Price, '3500');

    await user.click(within(modal).getByRole('button', { name: /publish event/i }));
    expect(await screen.findByText('Indie Rooftop Acoustic')).toBeInTheDocument();

    // Navigate to Events page: admin sees "View & Edit" instead of "View & Book" and custom Maps link
    await user.click(within(header).getByRole('link', { name: /^events$/i }));
    expect(await screen.findByText('Indie Rooftop Acoustic')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /view & book/i })).not.toBeInTheDocument();
    const editLinks = screen.getAllByRole('link', { name: /view & edit/i });
    expect(editLinks.length).toBeGreaterThan(0);

    const customMapsLink = screen.getByRole('link', {
      name: /open in google maps: antisocial lower parel/i,
    });
    expect(customMapsLink).toHaveAttribute('href', 'https://maps.google.com/?q=AntiSocial+Mumbai');

    // Open targetEvent details as admin: cannot book, can edit event, and sees attendee list
    await user.click(screen.getByRole('link', { name: targetEvent.title }));
    expect(await screen.findByRole('heading', { name: targetEvent.title })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /book .* ticket/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit event/i })).toBeInTheDocument();

    // Attendee booking table lists seeded attendee & seat count
    expect(await screen.findByText(/booked attendees & seats/i)).toBeInTheDocument();
    expect(screen.getByText('user@stagepass.local')).toBeInTheDocument();

    // Edit event directly from EventDetailPage
    await user.click(screen.getByRole('button', { name: /edit event/i }));
    const editDialog = await screen.findByRole('dialog');
    const titleField = within(editDialog).getByLabelText(/event title/i);
    await user.clear(titleField);
    await user.type(titleField, `${targetEvent.title} Live`);
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }));

    expect(
      await screen.findByRole('heading', { name: `${targetEvent.title} Live` }),
    ).toBeInTheDocument();

    // Navigate to QR Scanner and verify + check in the attendee's QR payload
    await user.click(within(header).getByRole('link', { name: /qr scanner/i }));
    expect(await screen.findByRole('heading', { name: /gate qr scanner/i })).toBeInTheDocument();

    const qrInput = screen.getByPlaceholderText(/paste qr payload/i);
    await user.type(qrInput, booked.entryQrPayload ?? '');
    await user.click(screen.getByRole('button', { name: /verify pass/i }));

    const resultBox = await screen.findByTestId('qr-verification-result');
    expect(within(resultBox).getByText(/valid pass/i)).toBeInTheDocument();

    await user.click(within(resultBox).getByRole('button', { name: /admit & check in/i }));
    expect(await within(resultBox).findByText(/^checked in$/i)).toBeInTheDocument();

    // Re-verifying detects duplicate check-in
    await user.click(screen.getByRole('button', { name: /verify pass/i }));
    expect(await within(resultBox).findByText(/already checked in/i)).toBeInTheDocument();
  });

  describe('QR Scanner Camera Handling', () => {
    const originalMediaDevices = navigator.mediaDevices;
    const originalPlay = HTMLMediaElement.prototype.play;

    afterEach(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: originalMediaDevices,
      });
      HTMLMediaElement.prototype.play = originalPlay;
      vi.restoreAllMocks();
    });

    it('falls back to generic video constraints when environment facingMode fails and surfaces specific error messages', async () => {
      const user = userEvent.setup();
      const api = createInMemoryApiClient();

      const stopTrack = vi.fn();
      const fakeStream = {
        getTracks: () => [{ stop: stopTrack }],
      } as unknown as MediaStream;

      const getUserMediaMock = vi
        .fn()
        .mockRejectedValueOnce(new DOMException('Overconstrained', 'OverconstrainedError'))
        .mockResolvedValueOnce(fakeStream);

      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: { getUserMedia: getUserMediaMock },
      });
      HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);

      render(
        <MemoryRouter initialEntries={['/']}>
          <StagepassRoot apiClient={api} />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /welcome back/i });
      await user.type(screen.getByLabelText(/email address/i), 'admin@stagepass.local');
      await user.type(screen.getByLabelText(/^password$/i), 'Admin@123');
      await user.click(screen.getByRole('button', { name: /^sign in$/i }));

      const header = await screen.findByRole('banner');
      await user.click(within(header).getByRole('link', { name: /qr scanner/i }));
      await screen.findByRole('heading', { name: /gate qr scanner/i });

      await user.click(screen.getByRole('button', { name: /start camera/i }));
      expect(await screen.findByRole('button', { name: /stop camera/i })).toBeInTheDocument();
      expect(getUserMediaMock).toHaveBeenCalledTimes(2);
      expect(getUserMediaMock).toHaveBeenNthCalledWith(2, { video: true, audio: false });

      await user.click(screen.getByRole('button', { name: /stop camera/i }));
      expect(stopTrack).toHaveBeenCalled();

      // Permission denied surfaces explicit guidance
      getUserMediaMock.mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'));
      await user.click(screen.getByRole('button', { name: /start camera/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        /camera access was blocked or denied/i,
      );

      // No device surfaces no-camera guidance
      getUserMediaMock.mockRejectedValue(new DOMException('Missing', 'NotFoundError'));
      await user.click(screen.getByRole('button', { name: /start camera/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(/no camera was detected/i);
    });
  });
});
