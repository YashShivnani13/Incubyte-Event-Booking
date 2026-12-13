import express, { type Express } from 'express';
import { CachedAppStore } from './repositories/CachedAppStore.ts';
import type { IAppStore } from './repositories/interfaces.ts';
import type { StorageBackendLabel } from './repositories/createStore.ts';
import type { IFirebaseAuthProvider } from './services/firebaseAuthProvider.ts';
import { AuthService } from './services/AuthService.ts';
import { EventService } from './services/EventService.ts';
import { BookingService } from './services/BookingService.ts';
import {
  asyncHandler,
  createAuthMiddlewares,
  type AuthenticatedRequest,
} from './middleware/authMiddleware.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createEventRouter } from './routes/eventRoutes.ts';
import { createBookingRouter } from './routes/bookingRoutes.ts';

export interface CreateApiAppOptions {
  store: IAppStore;
  sessionSecret: string;
  storageBackendLabel: StorageBackendLabel;
  firebaseAuth?: IFirebaseAuthProvider | null;
  initialAdminEmail?: string;
  disableDemoLogin?: boolean;
  registerFrontendRoutes?: (app: Express) => void;
}

export function createApiApp(options: CreateApiAppOptions): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const store: IAppStore =
    options.store instanceof CachedAppStore ? options.store : new CachedAppStore(options.store);

  const authService = new AuthService(store, options.sessionSecret, {
    firebaseAuth: options.firebaseAuth,
    initialAdminEmail: options.initialAdminEmail,
    disableDemoLogin: options.disableDemoLogin,
  });
  const eventService = new EventService(store, store);
  const bookingService = new BookingService(store, store, store);

  const { attachAuth, requireAuth, requireAdmin } = createAuthMiddlewares(
    options.sessionSecret,
    authService,
  );

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      ok: true,
      storage: options.storageBackendLabel,
    });
  });

  app.use('/api', attachAuth);

  const preventSharedCache: express.RequestHandler = (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  };

  app.use('/api/auth', preventSharedCache, createAuthRouter(authService, requireAuth));
  app.get(
    '/api/events/:id/bookings',
    preventSharedCache,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const bookings = await bookingService.listEventBookings(
        req.authUser!.uid,
        String(req.params.id),
        req.authUser!.user,
      );
      res.status(200).json({ bookings });
    }),
  );

  app.post(
    '/api/bookings/verify-qr',
    preventSharedCache,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const payload = typeof body.payload === 'string' ? body.payload : '';
      const markCheckedIn = Boolean(body.markCheckedIn);
      const result = await bookingService.verifyAndCheckInQr(
        req.authUser!.uid,
        payload,
        markCheckedIn,
        req.authUser!.user,
      );
      res.status(200).json(result);
    }),
  );

  app.use('/api/events', createEventRouter(eventService, requireAdmin));
  app.use('/api/bookings', preventSharedCache, createBookingRouter(bookingService, requireAuth));

  app.get(
    '/api/admin/overview',
    preventSharedCache,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const parseLimit = (raw: unknown): number | undefined => {
        if (typeof raw !== 'string' || !raw.trim()) return undefined;
        const parsed = Number(raw);
        return Number.isFinite(parsed) && parsed > 0 ? Math.min(200, Math.floor(parsed)) : undefined;
      };
      const parseCursor = (raw: unknown): string | null =>
        typeof raw === 'string' && raw.trim() ? raw.trim() : null;

      const overview = await bookingService.getAdminOverview(
        req.authUser!.uid,
        {
          eventsLimit: parseLimit(req.query.eventsLimit),
          eventsCursor: parseCursor(req.query.eventsCursor),
          bookingsLimit: parseLimit(req.query.bookingsLimit),
          bookingsCursor: parseCursor(req.query.bookingsCursor),
        },
        req.authUser!.user,
      );
      res.status(200).json(overview);
    }),
  );

  if (options.registerFrontendRoutes) {
    options.registerFrontendRoutes(app);
  }

  app.use(errorHandler);
  return app;
}
