import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { StagepassAppShell } from '../../App.tsx';
import { ServicesProvider, type StagepassServices } from '../../context/ServicesContext.tsx';
import { MockAuthGateway } from '../../repositories/mock/MockAuthGateway.ts';
import { MockUserRepository } from '../../repositories/mock/MockUserRepository.ts';
import { MockEventRepository } from '../../repositories/mock/MockEventRepository.ts';
import { MockBookingRepository } from '../../repositories/mock/MockBookingRepository.ts';
import { AuthService } from '../../services/AuthService.ts';
import { EventService } from '../../services/EventService.ts';
import { BookingService } from '../../services/BookingService.ts';
import { AdminService } from '../../services/AdminService.ts';

describe('Stagepass Authentication Screen', () => {
  let authGateway: MockAuthGateway;
  let userRepo: MockUserRepository;
  let eventRepo: MockEventRepository;
  let bookingRepo: MockBookingRepository;
  let services: StagepassServices;

  beforeEach(() => {
    authGateway = new MockAuthGateway();
    userRepo = new MockUserRepository();
    eventRepo = new MockEventRepository();
    bookingRepo = new MockBookingRepository(eventRepo);

    services = {
      authService: new AuthService(authGateway, userRepo),
      eventService: new EventService(eventRepo, eventRepo, userRepo),
      bookingService: new BookingService(bookingRepo, eventRepo),
      adminService: new AdminService(userRepo),
    };
  });

  function renderAuthScreen() {
    return render(
      <MemoryRouter initialEntries={['/auth']}>
        <ServicesProvider services={services}>
          <StagepassAppShell />
        </ServicesProvider>
      </MemoryRouter>,
    );
  }

  it('renders Sign In mode form fields, Google Sign-In button, and top navigation elements', () => {
    renderAuthScreen();

    expect(screen.getByRole('heading', { name: /sign in to stagepass/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeEnabled();

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);

    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toBeRequired();
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(passwordInput).toBeRequired();
    expect(passwordInput).toHaveAttribute('minlength', '6');

    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /need an account\? create account/i }),
    ).toBeInTheDocument();

    const header = screen.getByRole('banner');
    const nav = within(header).getByRole('navigation', { name: /primary navigation/i });
    expect(within(nav).getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: 'My Bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
  });

  it('toggles between Sign In and Create Account modes and accepts user input in fields', async () => {
    const user = userEvent.setup();
    renderAuthScreen();

    await user.click(screen.getByRole('button', { name: /need an account\? create account/i }));

    expect(
      screen.getByRole('heading', { name: /create your stagepass account/i }),
    ).toBeInTheDocument();

    const fullNameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);

    expect(fullNameInput).toHaveAttribute('type', 'text');
    expect(fullNameInput).toBeRequired();
    expect(screen.getByRole('button', { name: /^create account$/i })).toBeEnabled();

    await user.type(fullNameInput, 'Aarav Mehta');
    await user.type(emailInput, 'aarav@stagepass.in');
    await user.type(passwordInput, 'Pass1234');

    expect(fullNameInput).toHaveValue('Aarav Mehta');
    expect(emailInput).toHaveValue('aarav@stagepass.in');
    expect(passwordInput).toHaveValue('Pass1234');

    await user.click(screen.getByRole('button', { name: /already have an account\? sign in/i }));

    expect(screen.getByRole('heading', { name: /sign in to stagepass/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
  });

  it('displays an accessible error alert on invalid credentials and clears it when switching modes', async () => {
    const user = userEvent.setup();
    renderAuthScreen();

    await user.type(screen.getByLabelText(/email address/i), 'missing@stagepass.in');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/invalid email or password/i);

    await user.click(screen.getByRole('button', { name: /need an account\? create account/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('navigates back to the marketplace screen when clicking Events in the top navigation', async () => {
    const user = userEvent.setup();
    renderAuthScreen();

    await user.click(screen.getByRole('link', { name: 'Events' }));

    expect(
      await screen.findByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeInTheDocument();
  });
});
