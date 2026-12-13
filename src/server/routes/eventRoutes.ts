import { Router, type RequestHandler } from 'express';
import { NotFoundError, ValidationError } from '../../shared/errors.ts';
import type { CreateEventInput, EventCategory } from '../../shared/types.ts';
import type { EventService } from '../services/EventService.ts';
import { asyncHandler, type AuthenticatedRequest } from '../middleware/authMiddleware.ts';

export function createEventRouter(
  eventService: EventService,
  requireAdmin: RequestHandler,
): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const categoryRaw = typeof req.query.category === 'string' ? req.query.category : undefined;
      const category =
        categoryRaw && ['concert', 'conference', 'sports', 'theatre', 'all'].includes(categoryRaw)
          ? (categoryRaw as EventCategory | 'all')
          : undefined;
      const dateFromIso = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
      const dateToIso = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;
      const minPriceRaw =
        typeof req.query.minPricePaise === 'string' && req.query.minPricePaise !== ''
          ? Number(req.query.minPricePaise)
          : undefined;
      const maxPriceRaw =
        typeof req.query.maxPricePaise === 'string' && req.query.maxPricePaise !== ''
          ? Number(req.query.maxPricePaise)
          : undefined;

      const events = await eventService.listUpcomingEvents({
        query: q,
        category,
        dateFromIso,
        dateToIso,
        minPricePaise:
          typeof minPriceRaw === 'number' && Number.isFinite(minPriceRaw) ? minPriceRaw : undefined,
        maxPricePaise:
          typeof maxPriceRaw === 'number' && Number.isFinite(maxPriceRaw) ? maxPriceRaw : undefined,
      });

      res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
      res.status(200).json({ events });
    }),
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const evt = await eventService.getEventById(String(req.params.id));
      if (!evt) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }
      res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
      res.status(200).json({ event: evt });
    }),
  );

  router.post(
    '/',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const evt = await eventService.createEvent(
        req.authUser!.uid,
        {
          eventCode: typeof body.eventCode === 'string' ? body.eventCode : '',
          title: typeof body.title === 'string' ? body.title : '',
          venue: typeof body.venue === 'string' ? body.venue : '',
          googleMapsUrl: typeof body.googleMapsUrl === 'string' ? body.googleMapsUrl : undefined,
          stageLineup: typeof body.stageLineup === 'string' ? body.stageLineup : undefined,
          venueAbout: typeof body.venueAbout === 'string' ? body.venueAbout : undefined,
          category: (typeof body.category === 'string' ? body.category : '') as EventCategory,
          description: typeof body.description === 'string' ? body.description : '',
          imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : undefined,
          dateTimeIso: typeof body.dateTimeIso === 'string' ? body.dateTimeIso : '',
          ticketPricePaise: Number(body.ticketPricePaise),
          ticketTiers: Array.isArray(body.ticketTiers)
            ? (body.ticketTiers as CreateEventInput['ticketTiers'])
            : undefined,
          totalSeats: Number(body.totalSeats),
        },
        req.authUser!.user,
      );
      res.status(201).json({ event: evt });
    }),
  );

  router.patch(
    '/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const evt = await eventService.updateEvent(
        req.authUser!.uid,
        String(req.params.id),
        {
          eventCode: typeof body.eventCode === 'string' ? body.eventCode : undefined,
          title: typeof body.title === 'string' ? body.title : undefined,
          venue: typeof body.venue === 'string' ? body.venue : undefined,
          googleMapsUrl: typeof body.googleMapsUrl === 'string' ? body.googleMapsUrl : undefined,
          stageLineup: typeof body.stageLineup === 'string' ? body.stageLineup : undefined,
          venueAbout: typeof body.venueAbout === 'string' ? body.venueAbout : undefined,
          category:
            typeof body.category === 'string' ? (body.category as EventCategory) : undefined,
          description: typeof body.description === 'string' ? body.description : undefined,
          imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : undefined,
          dateTimeIso: typeof body.dateTimeIso === 'string' ? body.dateTimeIso : undefined,
          ticketPricePaise:
            body.ticketPricePaise !== undefined ? Number(body.ticketPricePaise) : undefined,
          ticketTiers: Array.isArray(body.ticketTiers)
            ? (body.ticketTiers as CreateEventInput['ticketTiers'])
            : undefined,
        },
        req.authUser!.user,
      );
      res.status(200).json({ event: evt });
    }),
  );

  router.post(
    '/:id/seats',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const delta = Number(body.delta);
      if (!Number.isInteger(delta) || delta === 0) {
        throw new ValidationError(
          'Seat adjustment must be a non-zero integer.',
          'SEAT_DELTA_INVALID',
        );
      }
      const evt = await eventService.adjustSeats(
        req.authUser!.uid,
        String(req.params.id),
        delta,
        req.authUser!.user,
      );
      res.status(200).json({ event: evt });
    }),
  );

  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await eventService.deleteEvent(
        req.authUser!.uid,
        String(req.params.id),
        req.authUser!.user,
      );
      res.status(200).json({ ok: true });
    }),
  );

  return router;
}
