import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { isFirebaseConfigured } from '../config/firebase.ts';
import { FirebaseAuthGateway } from '../repositories/firestore/FirebaseAuthGateway.ts';
import { FirestoreBookingRepository } from '../repositories/firestore/FirestoreBookingRepository.ts';
import { FirestoreEventRepository } from '../repositories/firestore/FirestoreEventRepository.ts';
import { FirestoreUserRepository } from '../repositories/firestore/FirestoreUserRepository.ts';
import { createSeededMockServices } from '../repositories/mock/createMockServices.ts';
import { AdminService } from '../services/AdminService.ts';
import { AuthService } from '../services/AuthService.ts';
import { BookingService } from '../services/BookingService.ts';
import { EventService } from '../services/EventService.ts';

export interface StagepassServices {
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  adminService: AdminService;
}

const ServicesContext = createContext<StagepassServices | null>(null);

export function createDefaultServices(): StagepassServices {
  if (!isFirebaseConfigured) {
    return createSeededMockServices();
  }

  const authGateway = new FirebaseAuthGateway();
  const userRepo = new FirestoreUserRepository();
  const eventRepo = new FirestoreEventRepository();
  const bookingRepo = new FirestoreBookingRepository();

  return {
    authService: new AuthService(authGateway, userRepo),
    eventService: new EventService(eventRepo, eventRepo, userRepo, bookingRepo),
    bookingService: new BookingService(bookingRepo, eventRepo),
    adminService: new AdminService(userRepo, eventRepo, bookingRepo),
  };
}

export function ServicesProvider({
  services,
  children,
}: {
  services?: StagepassServices;
  children: ReactNode;
}) {
  const value = useMemo(() => services ?? createDefaultServices(), [services]);
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices(): StagepassServices {
  const ctx = useContext(ServicesContext);
  if (!ctx) {
    throw new Error('useServices must be used inside a ServicesProvider.');
  }
  return ctx;
}
