import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('User Dashboard Sections, Blogs & Interactive Footer (Frontend TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  async function signInAsAttendee() {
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
    await screen.findByRole('heading', { name: /upcoming events/i });

    return user;
  }

  it('renders Our Platform in Numbers with demo disclaimer and Blogs & Stories with interactive reader modal', async () => {
    const user = await signInAsAttendee();

    expect(
      screen.getByRole('heading', { name: /our platform in numbers/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/sample demo figures shown for illustration/i)).toBeInTheDocument();
    expect(screen.getByText('12,480+')).toBeInTheDocument();
    expect(screen.getByText(/cities covered/i)).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /blogs & stories/i })).toBeInTheDocument();
    expect(screen.getByText(/meera deshmukh · 14 nov 2026/i)).toBeInTheDocument();
    const readStoryButtons = screen.getAllByRole('button', { name: /read story/i });
    expect(readStoryButtons.length).toBeGreaterThanOrEqual(3);

    await user.click(readStoryButtons[0]!);
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', {
        name: /why standing near the sound desk beats the front barricade/i,
      }),
    ).toBeInTheDocument();
    await user.click(within(dialog).getAllByRole('button', { name: /^close$/i })[0]!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders complete footer controls, opens policy/guide modals, submits review, and translates to Hindi', async () => {
    const user = await signInAsAttendee();

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText('Stagepass')).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /^events$/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /^buy a ticket$/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /how to buy a ticket/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /terms & conditions/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /privacy policy/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /write a review/i })).toBeInTheDocument();
    expect(within(footer).getByText(/© 2026 Stagepass/i)).toBeInTheDocument();

    // Open How to Buy a Ticket modal
    await user.click(within(footer).getByRole('button', { name: /how to buy a ticket/i }));
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/01\. Browse & Filter Upcoming Events/i)).toBeInTheDocument();
    await user.click(within(dialog).getAllByRole('button', { name: /^close$/i })[0]!);

    // Open Terms & Conditions and Privacy Policy
    await user.click(within(footer).getByRole('button', { name: /terms & conditions/i }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /terms & conditions/i })).toBeInTheDocument();
    await user.click(within(dialog).getAllByRole('button', { name: /^close$/i })[0]!);

    await user.click(within(footer).getByRole('button', { name: /privacy policy/i }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /privacy policy/i })).toBeInTheDocument();
    await user.click(within(dialog).getAllByRole('button', { name: /^close$/i })[0]!);

    // Submit a review interactively
    await user.click(within(footer).getByRole('button', { name: /write a review/i }));
    dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/review feedback/i),
      'Smooth seat booking and instant confirmation.',
    );
    await user.click(within(dialog).getByRole('button', { name: /submit review/i }));
    expect(await within(dialog).findByText(/thank you for your review/i)).toBeInTheDocument();
    await user.click(within(dialog).getAllByRole('button', { name: /^close$/i })[0]!);

    // Switch to Hindi via Settings and confirm sections + footer translate cleanly
    await user.click(screen.getByRole('button', { name: /settings/i }));
    const settingsDialog = await screen.findByRole('dialog', { name: /account settings/i });
    await user.click(within(settingsDialog).getByRole('button', { name: 'हिन्दी' }));
    await user.click(within(settingsDialog).getAllByRole('button', { name: /बंद करें/i })[0]!);
    expect(
      await screen.findByRole('heading', { name: /आंकड़ों में हमारा मंच/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /ब्लॉग और कहानियाँ/i })).toBeInTheDocument();
    expect(within(footer).getByText(/© 2026 स्टेजपास/i)).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /समीक्षा लिखें/i })).toBeInTheDocument();
  });
});
