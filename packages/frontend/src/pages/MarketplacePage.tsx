import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarX2, Ticket } from 'lucide-react';
import { parseRupeesToPaise, type EventSearchFilters, type StagepassEvent } from '@stagepass/shared';
import { BookingModal } from '../components/BookingModal.tsx';
import { EventCard } from '../components/EventCard.tsx';
import { SearchFilterBar, type FilterFormState } from '../components/SearchFilterBar.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useServices } from '../context/ServicesContext.tsx';

const INITIAL_FILTERS: FilterFormState = {
  query: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minRupees: '',
  maxRupees: '',
};

const PAGE_SIZE = 9;

export function MarketplacePage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { eventService, bookingService } = useServices();
  const { session } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<FilterFormState>(INITIAL_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [events, setEvents] = useState<StagepassEvent[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<StagepassEvent | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const domainFilters = useMemo<EventSearchFilters>(() => {
    let minPricePaise: number | null = null;
    let maxPricePaise: number | null = null;

    if (filters.minRupees.trim()) {
      try {
        minPricePaise = parseRupeesToPaise(filters.minRupees);
      } catch {
        minPricePaise = null;
      }
    }
    if (filters.maxRupees.trim()) {
      try {
        maxPricePaise = parseRupeesToPaise(filters.maxRupees);
      } catch {
        maxPricePaise = null;
      }
    }

    const startDate = filters.startDate ? new Date(`${filters.startDate}T00:00:00`) : null;
    const endDate = filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : null;

    return {
      query: filters.query,
      category: filters.category,
      startDate,
      endDate,
      minPricePaise,
      maxPricePaise,
      includePast: false,
    };
  }, [filters]);

  const loadEvents = useCallback(
    async (cursor: string | null, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await eventService.searchEvents(domainFilters, {
          pageSize: PAGE_SIZE,
          cursor,
        });
        setEvents((prev) => (append ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
        setHasMore(res.hasMore);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load upcoming events.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [domainFilters, eventService],
  );

  useEffect(() => {
    void loadEvents(null, false);
  }, [loadEvents]);

  function handleBookClick(event: StagepassEvent) {
    if (!session) {
      navigate('/auth', { state: { from: '/' } });
      return;
    }
    setSelectedEvent(event);
  }

  async function handleConfirmBooking(tickets: number) {
    if (!selectedEvent || !session) return;
    const booking = await bookingService.bookTickets(
      session.profile.uid,
      session.profile.email,
      selectedEvent.id,
      tickets,
    );
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === selectedEvent.id
          ? { ...evt, seatsAvailable: Math.max(0, evt.seatsAvailable - tickets) }
          : evt,
      ),
    );
    setSelectedEvent(null);
    onNotify('success', `Booking confirmed for ${booking.eventName} (${booking.tickets} tickets).`);
  }

  return (
    <main className="max-w-7xl mx-auto px-6 py-8 space-y-10">
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-center gap-5">
          <p className="text-xs font-medium text-indigo-600 tracking-wide">
            Live Concerts · Conferences · Sports · Theatre
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance leading-tight">
            Reserve verified seats for upcoming live events
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            Browse upcoming schedules with live seat inventory, transparent INR pricing, instant booking confirmation, and flexible cancellation before doors open.
          </p>
          <div className="flex items-center flex-wrap gap-3 pt-1">
            <a
              href="#upcoming-events"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Browse Upcoming Events</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              View My Bookings
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[360px] bg-slate-100 relative">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_concert_arena_1796966430992.jpg"
              alt="Live stage arena prepared for evening event attendees"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-50 via-slate-100 to-slate-200 flex items-center justify-center p-8">
              <Ticket className="w-12 h-12 text-indigo-500" aria-hidden="true" />
            </div>
          )}
        </div>
      </section>

      <section id="upcoming-events" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Upcoming Events</h2>
            <p className="text-sm text-slate-600 mt-1">
              Real-time seat counts with instant booking protection.
            </p>
          </div>
          {!loading && (
            <p className="text-xs font-mono text-slate-500 tabular-nums">
              Showing {events.length} upcoming {events.length === 1 ? 'event' : 'events'}
            </p>
          )}
        </div>

        <SearchFilterBar
          filters={filters}
          showAdvanced={showAdvanced}
          onToggleAdvanced={() => setShowAdvanced((s) => !s)}
          onChange={setFilters}
          onReset={() => setFilters(INITIAL_FILTERS)}
        />

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center justify-between gap-4">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadEvents(null, false)}
              className="px-4 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-2/3 bg-slate-100 rounded" />
                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                    <div className="h-6 w-24 bg-slate-200 rounded" />
                    <div className="h-9 w-28 bg-slate-200 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <CalendarX2 className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-slate-900">
              No upcoming events match your search
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Try clearing your filters or adjusting the date and INR price bounds to see more events.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
              >
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((evt) => (
                <EventCard key={evt.id} event={evt} onBook={handleBookClick} />
              ))}
            </div>

            {hasMore && nextCursor && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void loadEvents(nextCursor, true)}
                  className="px-6 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  {loadingMore ? 'Loading more...' : 'Load More Events'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </main>
  );
}
