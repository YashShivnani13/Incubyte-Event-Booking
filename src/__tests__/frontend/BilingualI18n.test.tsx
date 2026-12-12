import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('Bilingual Hindi / English Switching Across Dashboards (Frontend TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('lets users switch between English and Hindi at any time and persists choice', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();

    const firstRender = render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();

    // Switch to Hindi from Settings while logged in on the dashboard
    await user.click(screen.getByRole('button', { name: /settings/i }));
    const settingsDialog = await screen.findByRole('dialog', { name: /account settings/i });
    await user.click(within(settingsDialog).getByRole('button', { name: 'हिन्दी' }));
    await user.click(within(settingsDialog).getAllByRole('button', { name: /बंद करें/i })[0]!);
    expect(await screen.findByRole('heading', { name: /आगामी कार्यक्रम/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /मेरी बुकिंग/i })).toBeInTheDocument();
    expect(window.localStorage.getItem('stagepass_lang')).toBe('hi');

    firstRender.unmount();

    // Re-mounting remembers Hindi preference automatically
    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );
    expect(await screen.findByRole('heading', { name: /आगामी कार्यक्रम/i })).toBeInTheDocument();
  });
});
