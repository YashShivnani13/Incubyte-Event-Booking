import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassRoot } from '../../App.tsx';
import { createInMemoryApiClient } from '../../client/api/inMemoryClient.ts';

describe('AuthPage & Role Routing (Frontend TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  function renderApp(initialRoute = '/') {
    const api = createInMemoryApiClient();
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <StagepassRoot apiClient={api} />
      </MemoryRouter>,
    );
  }

  it('shows login screen first when unauthenticated and supports switching between English and Hindi', async () => {
    const user = userEvent.setup();
    renderApp('/');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();

    // Switch to Hindi
    await user.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(await screen.findByRole('heading', { name: /वापसी पर स्वागत है/i })).toBeInTheDocument();

    // Switch back to English
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('registers a standard user without exposing admin role selection and opens Upcoming Events', async () => {
    const user = userEvent.setup();
    renderApp('/auth');

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.click(screen.getByRole('tab', { name: /create account/i }));

    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Neha Verma');
    await user.type(screen.getByLabelText(/email address/i), 'neha@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'SecurePass1');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByRole('heading', { name: /upcoming events/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin dashboard/i })).not.toBeInTheDocument();
  });

  it('logs in admin credentials and routes straight to Admin Dashboard', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'admin@stagepass.local');
    await user.type(screen.getByLabelText(/^password$/i), 'Admin@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
  });

  it('logs in yash@admin.com with matching password and routes straight to Admin Dashboard', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByRole('heading', { name: /welcome back/i });
    await user.type(screen.getByLabelText(/email address/i), 'yash@admin.com');
    await user.type(screen.getByLabelText(/^password$/i), 'yash@admin.com');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
  });

  it('switches cleanly via the interactive curtain panel and inline footer links', async () => {
    const user = userEvent.setup();
    renderApp('/auth');

    const portal = (await screen.findByRole('heading', { name: /welcome back/i })).closest('main');
    expect(portal).toHaveAttribute('data-mode', 'signin');
    expect(portal).toHaveAttribute('data-curtain', 'signin');

    await user.click(screen.getByRole('button', { name: /sign up/i }));
    expect(portal).toHaveAttribute('data-mode', 'signup');
    expect(portal).toHaveAttribute('data-curtain', 'signup');
    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();

    const curtainAside = portal?.querySelector('aside');
    expect(curtainAside).toBeTruthy();
    await user.click(curtainAside!.querySelector('button')!);
    expect(portal).toHaveAttribute('data-mode', 'signin');
    expect(portal).toHaveAttribute('data-curtain', 'signin');
  });

  it('provides a one-click Demo User login button on the sign-in screen without exposing admin access', async () => {
    const user = userEvent.setup();
    renderApp('/auth');

    await screen.findByRole('heading', { name: /welcome back/i });
    expect(screen.queryByRole('button', { name: /demo admin/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /demo user/i }));
    expect(
      await screen.findByRole('heading', { name: /upcoming events/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin dashboard/i })).not.toBeInTheDocument();
  });
});
