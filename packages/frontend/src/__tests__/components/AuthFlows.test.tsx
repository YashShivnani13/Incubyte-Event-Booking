import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassAppShell } from '../../App.tsx';
import { ServicesProvider, type StagepassServices } from '../../context/ServicesContext.tsx';
import {
  PREDEFINED_MOCK_ACCOUNTS,
  createSeededMockServices,
} from '../../repositories/mock/createMockServices.ts';

describe('Stagepass Mock Authentication & Session Persistence Flows (TDD)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  function renderWithServices(services: StagepassServices, initialRoute = '/') {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('registers a new attendee with email/password, never exposes admin role selection, and updates navigation', async () => {
    const user = userEvent.setup();
    const services = createSeededMockServices();
    renderWithServices(services, '/auth');

    await user.click(screen.getByRole('button', { name: /need an account\? create account/i }));

    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /admin/i })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Kavya Nair');
    await user.type(screen.getByLabelText(/email address/i), 'kavya@stagepass.in');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));

    expect(
      await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Kavya Nair')).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: /sign out/i })).toBeInTheDocument();
    expect(within(header).queryByRole('link', { name: /sign in/i })).not.toBeInTheDocument();
    expect(within(header).queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('displays useful validation messages for missing fields, weak passwords, duplicate accounts, and invalid credentials', async () => {
    const user = userEvent.setup();
    const services = createSeededMockServices();
    renderWithServices(services, '/auth');

    // Missing fields on login
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/email.*required/i);

    // Invalid credentials on login
    await user.type(screen.getByLabelText(/email address/i), 'unknown@stagepass.in');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);

    // Switch to registration
    await user.click(screen.getByRole('button', { name: /need an account\? create account/i }));

    // Missing name on registration
    await user.click(screen.getByRole('button', { name: /^create account$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/name is required/i);

    // Weak password on registration (letters only / too short)
    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);

    await user.type(nameInput, 'Meera Joshi');
    await user.clear(emailInput);
    await user.type(emailInput, 'meera@stagepass.in');
    await user.clear(passwordInput);
    await user.type(passwordInput, 'weakpass');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/too weak/i);

    // Duplicate predefined account on registration
    await user.clear(emailInput);
    await user.type(emailInput, PREDEFINED_MOCK_ACCOUNTS.attendee.email);
    await user.clear(passwordInput);
    await user.type(passwordInput, 'ValidPass123');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
  });

  it('logs in predefined attendee and admin accounts, logs out cleanly, and persists session across refreshes', async () => {
    const user = userEvent.setup();
    const initialServices = createSeededMockServices();
    const firstMount = renderWithServices(initialServices, '/auth');

    // Log in with predefined attendee credentials
    await user.type(screen.getByLabelText(/email address/i), PREDEFINED_MOCK_ACCOUNTS.attendee.email);
    await user.type(screen.getByLabelText(/password/i), PREDEFINED_MOCK_ACCOUNTS.attendee.password);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i });
    expect(within(screen.getByRole('banner')).getByText(PREDEFINED_MOCK_ACCOUNTS.attendee.displayName)).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    // Simulate page refresh by unmounting and creating fresh mock services backed by the same storage
    firstMount.unmount();
    const refreshedServices = createSeededMockServices();
    const secondMount = renderWithServices(refreshedServices, '/');

    await waitFor(() => {
      expect(within(screen.getByRole('banner')).getByText(PREDEFINED_MOCK_ACCOUNTS.attendee.displayName)).toBeInTheDocument();
      expect(within(screen.getByRole('banner')).getByRole('button', { name: /sign out/i })).toBeInTheDocument();
    });

    // Logout clears session and restores Sign In navigation state
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Sign In' })).toBeInTheDocument();
      expect(within(screen.getByRole('banner')).queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
    });

    // After refresh post-logout, user remains logged out
    secondMount.unmount();
    const postLogoutServices = createSeededMockServices();
    const thirdMount = renderWithServices(postLogoutServices, '/auth');
    expect(await screen.findByRole('heading', { name: /sign in to stagepass/i })).toBeInTheDocument();

    // Log in as predefined admin account
    await user.type(screen.getByLabelText(/email address/i), PREDEFINED_MOCK_ACCOUNTS.admin.email);
    await user.type(screen.getByLabelText(/password/i), PREDEFINED_MOCK_ACCOUNTS.admin.password);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Admin' })).toBeInTheDocument();
    });

    thirdMount.unmount();
  });

  it('protects /admin with redirects for unauthenticated and regular users, and redirects authenticated users away from /auth', async () => {
    const user = userEvent.setup();
    const services = createSeededMockServices();

    // 1. Unauthenticated /admin redirects to /auth
    const unauthMount = renderWithServices(services, '/admin');
    expect(await screen.findByRole('heading', { name: /sign in to stagepass/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /event operations console/i })).not.toBeInTheDocument();

    // Signing in as admin from that redirected /auth returns to /admin
    await user.type(screen.getByLabelText(/email address/i), PREDEFINED_MOCK_ACCOUNTS.admin.email);
    await user.type(screen.getByLabelText(/password/i), PREDEFINED_MOCK_ACCOUNTS.admin.password);
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('heading', { name: /event operations console/i })).toBeInTheDocument();

    // Authenticated admin visiting /auth directly is redirected away from /auth
    unauthMount.unmount();
    const authedAuthMount = renderWithServices(createSeededMockServices(), '/auth');
    expect(
      await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /sign in to stagepass/i })).not.toBeInTheDocument();
    authedAuthMount.unmount();

    // Sign out and sign in as regular attendee -> visiting /admin redirects to /
    window.localStorage.clear();
    const attendeeServices = createSeededMockServices();
    await attendeeServices.authService.signInWithEmail(
      PREDEFINED_MOCK_ACCOUNTS.attendee.email,
      PREDEFINED_MOCK_ACCOUNTS.attendee.password,
    );

    renderWithServices(attendeeServices, '/admin');
    expect(
      await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /event operations console/i })).not.toBeInTheDocument();
  });

  it('ensures My Bookings displays only the currently authenticated user bookings', async () => {
    const user = userEvent.setup();
    const services = createSeededMockServices();

    // Log in as predefined attendee (has seeded bookings)
    await services.authService.signInWithEmail(
      PREDEFINED_MOCK_ACCOUNTS.attendee.email,
      PREDEFINED_MOCK_ACCOUNTS.attendee.password,
    );

    const attendeeMount = renderWithServices(services, '/bookings');
    const main = screen.getByRole('main');
    expect(await within(main).findByText('Shadows at Prithvi Stage')).toBeInTheDocument();

    // Log out, then register a brand new attendee -> My Bookings is empty for the new user
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: /sign out/i }));
    attendeeMount.unmount();

    await services.authService.registerWithEmail('Fresh User', 'fresh@stagepass.in', 'FreshPass1');
    renderWithServices(services, '/bookings');

    expect(await screen.findByRole('heading', { name: /no bookings yet/i })).toBeInTheDocument();
    expect(screen.queryByText('Shadows at Prithvi Stage')).not.toBeInTheDocument();
  });
});
