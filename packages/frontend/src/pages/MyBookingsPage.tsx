import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Ticket } from 'lucide-react';
import { formatInrFromPaise, type Booking } from '@stagepass/shared';
import { BookingDetailsModal } from '../components/BookingDetailsModal.tsx';
import { CancelBookingModal } from '../components/CancelBookingModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useServices } from '../context/ServicesContext.tsx';

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function BookingCard({
  booking,
  eventStarted,
  onViewDetails,
  onRequestCancel,
}: {
  booking: Booking;
  eventStarted: boolean;
  onViewDetails: (booking: Booking) => void;
  onRequestCancel: (booking: Booking) => void;
}) {
  const canCancel = booking.status === 'confirmed' && !eventStarted;

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="space-y-2">
        <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
          <span className="font-mono tabular-nums">{booking.eventCode}</span>
          <span aria-hidden="true">·</span>
          <span>{booking.venue}</span>
          <span aria-hidden="true">·</span>
          <span
            className={`font-semibold ${
              booking.status === 'confirmed' ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>

        <h3 className="font-display text-lg font-semibold text-slate-900">{booking.eventName}</h3>

        <div className="flex items-center flex-wrap gap-4 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
            {formatDateTime(booking.eventDateTime)}
          </span>
          <span className="tabular-nums">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} at{' '}
            <span className="font-mono">{formatInrFromPaise(booking.unitPricePaise)}</span>
          </span>
        </div>

        <p className="text-xs text-slate-400 tabular-nums">
          Booked on {formatDateTime(booking.bookedAt)}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-3 shrink-0">
        <div className="md:text-right">
          <p className="text-xs text-slate-500">Total Paid</p>
          <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {formatInrFromPaise(booking.totalPricePaise)}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(booking)}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            View Details
          </button>

          {canCancel && (
            <button
              type="button"
              onClick={() => onRequestCancel(booking)}
              className="px-4 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel Booking
            </button>
          )}
        </div>

        {booking.status === 'confirmed' && eventStarted && (
          <span className="text-xs text-slate-500">Event already started</span>
        )}
      </div>
    </article>
  );
}

export function MyBookingsPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { session, authReady } = useAuth();
  const { bookingService } = useServices();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!session) {
      setBookings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const items = await bookingService.listMyBookings(session.profile.uid);
      setBookings(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [bookingService, session]);

  useEffect(() => {
    if (!authReady) return;
    void loadBookings();
  }, [authReady, loadBookings]);

  async function handleConfirmCancel() {
    if (!session || !cancelTarget || cancellingId) return;
    setCancellingId(cancelTarget.id);
    try {
      const updated = await bookingService.cancelBooking(session.profile.uid, cancelTarget.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setDetailBooking((prev) => (prev?.id === updated.id ? updated : prev));
      setCancelTarget(null);
      onNotify('success', `Booking for ${updated.eventName} cancelled and seats returned.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  }

  if (authReady && !session) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <Ticket className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">Sign in to view your bookings</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your confirmed tickets, booking totals, and cancellation options appear here once you sign in.
          </p>
          <div className="pt-2">
            <Link
              to="/auth"
              state={{ from: '/bookings' }}
              className="inline-block px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const nowMs = Date.now();
  const upcomingBookings = bookings.filter((b) => b.eventDateTime.getTime() > nowMs);
  const pastBookings = bookings.filter((b) => b.eventDateTime.getTime() <= nowMs);

  return (
    <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-600 mt-1">
            View ticket confirmations and cancel reservations before an event starts.
          </p>
        </div>
        {!loading && (
          <p className="text-xs font-mono text-slate-500 tabular-nums">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="px-3.5 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading bookings" className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse space-y-3">
              <div className="h-4 w-48 bg-slate-200 rounded" />
              <div className="h-5 w-72 bg-slate-200 rounded" />
              <div className="h-4 w-60 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Ticket className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900">No bookings yet</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Explore upcoming events and reserve your seats. Your confirmations will show up right here.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Browse Events
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          <section aria-label="Upcoming Bookings" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Upcoming Bookings
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {upcomingBookings.length}
              </span>
            </div>

            {upcomingBookings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600 flex items-center justify-between gap-4">
                <span>No upcoming event bookings.</span>
                <Link
                  to="/"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                >
                  Browse Events
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    eventStarted={false}
                    onViewDetails={setDetailBooking}
                    onRequestCancel={setCancelTarget}
                  />
                ))}
              </div>
            )}
          </section>

          <section aria-label="Past Bookings" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Past Bookings
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {pastBookings.length}
              </span>
            </div>

            {pastBookings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
                No past bookings yet.
              </div>
            ) : (
              <div className="space-y-4">
                {pastBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    eventStarted={true}
                    onViewDetails={setDetailBooking}
                    onRequestCancel={setCancelTarget}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {detailBooking && (
        <BookingDetailsModal
          booking={detailBooking}
          canCancel={
            detailBooking.status === 'confirmed' &&
            detailBooking.eventDateTime.getTime() > Date.now()
          }
          onClose={() => setDetailBooking(null)}
          onRequestCancel={(booking) => {
            setDetailBooking(null);
            setCancelTarget(booking);
          }}
        />
      )}

      {cancelTarget && (
        <CancelBookingModal
          booking={cancelTarget}
          submitting={cancellingId === cancelTarget.id}
          onKeep={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </main>
  );
}
