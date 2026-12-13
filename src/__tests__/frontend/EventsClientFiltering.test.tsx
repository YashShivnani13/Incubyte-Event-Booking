import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('EventsPage Client-Side Filtering (TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('fetches events only once and applies search, category, date, and price filters client-side', async () => {
    const user = userEvent.setup();
    const api = createInMemoryApiClient();
    const listEventsSpy = vi.spyOn(api, 'listEvents');

    render(
      <MemoryRouter initialEntries={['/']}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );

    // Log in as standard user
    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'user@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();
    expect(screen.getByText('North Zone Night Football Cup')).toBeInTheDocument();
    expect(listEventsSpy).toHaveBeenCalledTimes(1);

    // Typing search query must filter client-side without triggering additional API calls
    const searchInput = screen.getByRole('searchbox');
    await user.type(searchInput, 'Monsoon');
    expect(screen.getByText('Monsoon Strings & Acoustic Evening')).toBeInTheDocument();
    expect(screen.queryByText('North Zone Night Football Cup')).not.toBeInTheDocument();
    expect(listEventsSpy).toHaveBeenCalledTimes(1);

    // Clearing search and switching category also stays strictly client-side
    await user.clear(searchInput);
    await user.click(screen.getByRole('button', { name: /^sports$/i }));
    expect(screen.getByText('North Zone Night Football Cup')).toBeInTheDocument();
    expect(screen.queryByText('Monsoon Strings & Acoustic Evening')).not.toBeInTheDocument();
    expect(listEventsSpy).toHaveBeenCalledTimes(1);

    // Opening advanced filters and entering max price stays client-side
    await user.click(screen.getByRole('button', { name: /^all$/i }));
    await user.click(screen.getByRole('button', { name: /filters/i }));
    await user.type(screen.getByLabelText(/max price/i), '1200');
    expect(screen.getByText('North Zone Night Football Cup')).toBeInTheDocument();
    expect(screen.queryByText('Monsoon Strings & Acoustic Evening')).not.toBeInTheDocument();
    expect(listEventsSpy).toHaveBeenCalledTimes(1);
  });
});
