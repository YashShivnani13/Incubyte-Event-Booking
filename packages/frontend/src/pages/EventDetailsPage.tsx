import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, Ticket } from 'lucide-react';
import {
  CATEGORY_DEFAULT_IMAGES,
  calculateBookingTotalPaise,
  formatInrFromPaise,
  type Booking,
  type StagepassEvent,
} from '@stagepass/shared';
import { BookingConfirmationModal } from '../components/BookingConfirmationModal.tsx';
import { TicketQuantitySelector } from '../components/TicketQuantitySelector.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useServices } from '../context/ServicesContext.tsx';

function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatEventTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function EventDetailsPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { eventService, bookingService } = useServices();
  const { session } = useAuth();

  const [event, setEvent] = useState<StagepassEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const [ticketsInput, setTicketsInput] = useState('1');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [latestBooking, setLatestBooking] = useState<Booking | null>(null);

  const loadEvent = useCallback(async () => {
    if (!eventId) {
      setEvent(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setImgFailed(false);
    try {
      const found = await eventService.getEventById(eventId);
      setEvent(found);
      setTicketsInput('1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load event details.');
    } finally {
      setLoading(false);
    }
  }, [eventId, eventService]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[16/10] bg-slate-200 rounded-2xl animate-pulse" />
            <div className="h-8 w-2/3 bg-slate-200 rounded animate-pulse" />
            <div className="h-20 w-full bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="lg:col-span-5">
            <div className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-12 space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadEvent()}
            className="px-4 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
          <Ticket className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">Event not found</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            This event may have been removed or the link may be incorrect.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Events</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const hasStarted = event.dateTime.getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isBookingDisabled = hasStarted || isSoldOut;
  const isLowSeats = !isBookingDisabled && event.seatsAvailable <= 10;

  const parsedTickets = Number(ticketsInput);
  const isValidTicketCount =
    !isBookingDisabled &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;

  const liveTotalPaise = isValidTicketCount
    ? calculateBookingTotalPaise(event.ticketPricePaise, parsedTickets)
    : 0;

  const imageSrc = event.imageUrl || CATEGORY_DEFAULT_IMAGES[event.category];

  function handleOpenConfirm() {
    if (isBookingDisabled || !isValidTicketCount) {
      return;
    }
    if (!session) {
      navigate('/auth', { state: { from: `/events/${event!.id}` } });
      return;
    }
    setConfirmOpen(true);
  }

  async function handleConfirmBooking() {
    if (!event || !session || !isValidTicketCount) {
      return;
    }
    const booking = await bookingService.bookTickets(
      session.profile.uid,
      session.profile.email,
      event.id,
      parsedTickets,
    );
    const nextSeatsAvailable = Math.max(0, event.seatsAvailable - parsedTickets);
    setEvent({
      ...event,
      seatsAvailable: nextSeatsAvailable,
      lastBookingId: booking.id,
    });
    setTicketsInput(nextSeatsAvailable > 0 ? '1' : '0');
    setConfirmOpen(false);
    setLatestBooking(booking);
    onNotify('success', `Booking confirmed for ${booking.eventName} (${booking.tickets} tickets).`);
  }

  return (
    <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] bg-slate-100 relative">
              {!imgFailed && imageSrc ? (
                <img
                  src={imageSrc}
                  alt={event.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-8 text-center">
                  <Ticket className="w-10 h-10 text-slate-400 mb-2" aria-hidden="true" />
                  <span className="text-xs font-mono text-slate-500">{event.eventCode}</span>
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                <span className="font-medium text-indigo-600">{capitalize(event.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{event.eventCode}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-semibold ${
                    isSoldOut || hasStarted
                      ? 'text-red-600'
                      : isLowSeats
                        ? 'text-amber-600'
                        : 'text-emerald-700'
                  }`}
                >
                  {hasStarted
                    ? 'Event started'
                    : isSoldOut
                      ? 'Sold out'
                      : `${event.seatsAvailable} seats available`}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                {event.name}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-slate-500">Venue</p>
                    <p className="font-medium text-slate-900">{event.venue}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-slate-500">Date</p>
                    <p className="font-medium text-slate-900 tabular-nums">
                      {formatEventDate(event.dateTime)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-slate-500">Time</p>
                    <p className="font-medium text-slate-900 tabular-nums">
                      {formatEventTime(event.dateTime)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  About this event
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {event.description || 'Live scheduled event with reserved seating.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Ticket price</p>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatInrFromPaise(event.ticketPricePaise)}
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs text-slate-500">Availability</p>
                <p
                  className={`text-sm font-semibold tabular-nums ${
                    isSoldOut || hasStarted
                      ? 'text-red-600'
                      : isLowSeats
                        ? 'text-amber-600'
                        : 'text-emerald-700'
                  }`}
                >
                  {hasStarted
                    ? 'Booking closed'
                    : isSoldOut
                      ? '0 seats left'
                      : `${event.seatsAvailable} of ${event.totalSeats} seats`}
                </p>
              </div>
            </div>

            {hasStarted ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                This event has already started and ticket booking is closed.
              </div>
            ) : isSoldOut ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                All seats for this event are currently sold out.
              </div>
            ) : null}

            <TicketQuantitySelector
              value={ticketsInput}
              maxSeats={event.seatsAvailable}
              disabled={isBookingDisabled}
              onChange={setTicketsInput}
            />

            {!isBookingDisabled && !isValidTicketCount && (
              <p role="alert" className="text-xs text-red-600">
                Enter a whole number between 1 and {event.seatsAvailable}.
              </p>
            )}

            <section
              aria-label="Price summary"
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-sm"
            >
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  {formatInrFromPaise(event.ticketPricePaise)} ×{' '}
                  {isValidTicketCount ? parsedTickets : 0}{' '}
                  {(isValidTicketCount ? parsedTickets : 0) === 1 ? 'ticket' : 'tickets'}
                </span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatInrFromPaise(liveTotalPaise)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-900">Total price</span>
                <span
                  data-testid="live-total-price"
                  className="font-mono text-lg font-bold text-slate-900 tabular-nums"
                >
                  {formatInrFromPaise(liveTotalPaise)}
                </span>
              </div>
            </section>

            <button
              type="button"
              disabled={isBookingDisabled || !isValidTicketCount}
              onClick={handleOpenConfirm}
              className="w-full px-5 py-3 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              {hasStarted ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
            </button>

            {!isBookingDisabled && !session && (
              <p className="text-xs text-center text-slate-500">
                You will be prompted to sign in before confirming your seats.
              </p>
            )}
          </div>

          {latestBooking && (
            <div
              role="status"
              className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Reserved {latestBooking.tickets}{' '}
                  {latestBooking.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
                  {formatInrFromPaise(latestBooking.totalPricePaise)}
                </span>
              </div>
              <p className="text-xs text-emerald-700">
                Reference <span className="font-mono">{latestBooking.id}</span> is saved in your
                bookings.
              </p>
              <Link
                to="/bookings"
                className="inline-block text-xs font-medium text-indigo-700 hover:text-indigo-800 underline"
              >
                View My Bookings
              </Link>
            </div>
          )}
        </aside>
      </div>

      {confirmOpen && isValidTicketCount && (
        <BookingConfirmationModal
          event={event}
          tickets={parsedTickets}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </main>
  );
}
