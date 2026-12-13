import { Router, type RequestHandler } from 'express';
import { validateTicketTier } from '../../shared/validators.ts';
import type { BookingService } from '../services/BookingService.ts';
import { asyncHandler, type AuthenticatedRequest } from '../middleware/authMiddleware.ts';

export function createBookingRouter(
  bookingService: BookingService,
  requireAuth: RequestHandler,
): Router {
  const router = Router();

  router.get(
    '/me',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const bookings = await bookingService.listMyBookings(req.authUser!.uid);
      res.status(200).json({ bookings });
    }),
  );

  router.post(
    '/',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const eventId = typeof body.eventId === 'string' ? body.eventId : '';
      const tickets = Number(body.tickets);
      const tier = validateTicketTier(body.tier);
      const booking = await bookingService.bookTickets(
        req.authUser!.uid,
        eventId,
        tickets,
        tier,
        req.authUser!.user,
      );
      res.status(201).json({ booking });
    }),
  );

  router.post(
    '/:id/cancel',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const booking = await bookingService.cancelBooking(req.authUser!.uid, String(req.params.id));
      res.status(200).json({ booking });
    }),
  );

  return router;
}
