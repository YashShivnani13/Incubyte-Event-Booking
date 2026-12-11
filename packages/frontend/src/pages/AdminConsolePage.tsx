import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RotateCcw, Search, ShieldAlert } from 'lucide-react';
import {
  EVENT_CATEGORIES,
  formatInrFromPaise,
  type Booking,
  type CreateEventInput,
  type EventCategory,
  type StagepassEvent,
  type UpdateEventInput,
} from '@stagepass/shared';
import { AddSeatsModal } from '../components/AddSeatsModal.tsx';
import { AdminEventModal } from '../components/AdminEventModal.tsx';
import { DeleteEventModal } from '../components/DeleteEventModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useServices } from '../context/ServicesContext.tsx';
import type { AdminEventStatus } from '../services/AdminService.ts';

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

const STATUS_DISPLAY: Record<AdminEventStatus, { label: string; className: string }> = {
  upcoming: {
    label: 'Upcoming',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  'low-seats': {
    label: 'Low Seats',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  'sold-out': {
    label: 'Sold Out',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
  started: {
    label: 'Started',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function AdminConsolePage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { session, authReady } = useAuth();
  const { eventService, adminService } = useServices();

  const [events, setEvents] = useState<StagepassEvent[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<StagepassEvent | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<StagepassEvent | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<StagepassEvent | null>(null);

  const loadConsoleData = useCallback(async () => {
    if (!session?.isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const snapshot = await adminService.getDashboardSnapshot(session.profile.uid);
      setEvents(snapshot.events);
      setBookings(snapshot.bookings);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load admin dashboard data.';
      setLoadError(message);
      onNotify('error', message);
    } finally {
      setLoading(false);
    }
  }, [adminService, onNotify, session]);

  useEffect(() => {
    if (!authReady) return;
    void loadConsoleData();
  }, [authReady, loadConsoleData]);

  const stats = useMemo(
    () => adminService.computeStats(events, bookings),
    [adminService, bookings, events],
  );

  const filteredEvents = useMemo(
    () => adminService.filterManagedEvents(events, searchQuery, categoryFilter),
    [adminService, categoryFilter, events, searchQuery],
  );

  if (!authReady) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6" aria-busy="true">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (!session?.isAdmin) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Administrator access required
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            This console is restricted to authorized Stagepass administrators. Sign in with an
            administrator account or return to the public events marketplace.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Return to Events
            </Link>
          </div>
        </div>
      </main>
    );
  }

  function announceSuccess(text: string) {
    setStatusMessage(text);
    onNotify('success', text);
  }

  async function handleCreateEvent(input: CreateEventInput) {
    if (!session) return;
    const created = await eventService.createEvent(session.profile.uid, input);
    setEvents((prev) =>
      [...prev, created].sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime()),
    );
    announceSuccess(`Event "${created.name}" (${created.eventCode}) published.`);
  }

  async function handleUpdateEvent(eventId: string, input: UpdateEventInput) {
    if (!session) return;
    const updated = await eventService.updateEvent(session.profile.uid, eventId, input);
    setEvents((prev) =>
      prev
        .map((e) => (e.id === eventId ? updated : e))
        .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime()),
    );
    announceSuccess(`Event "${updated.name}" updated.`);
  }

  async function handleDeleteEvent(eventId: string) {
    if (!session) return;
    try {
      await eventService.deleteEvent(session.profile.uid, eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      announceSuccess('Event deleted.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to delete event.';
      onNotify('error', message);
      throw err;
    }
  }

  async function handleAddSeats(seats: number) {
    if (!session || !seatsEvent) return;
    const updated = await eventService.addSeats(session.profile.uid, seatsEvent.id, seats);
    setEvents((prev) => prev.map((e) => (e.id === seatsEvent.id ? updated : e)));
    announceSuccess(`Added ${seats} seats to ${updated.name}.`);
  }

  const categories: { value: EventCategory | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    ...EVENT_CATEGORIES.map((c) => ({
      value: c,
      label: c.charAt(0).toUpperCase() + c.slice(1),
    })),
  ];

  const hasActiveFilters = searchQuery.trim() !== '' || categoryFilter !== 'all';

  return (
    <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Event Operations Console
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create events with unique event codes, monitor ticket sales, and release additional seats.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setShowEventModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Event</span>
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadConsoleData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <section aria-label="Dashboard overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Events</p>
          <p
            data-testid="stat-total-events"
            className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1"
          >
            {loading ? '—' : stats.totalEvents}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Upcoming Events</p>
          <p
            data-testid="stat-upcoming-events"
            className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1"
          >
            {loading ? '—' : stats.upcomingEvents}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Bookings</p>
          <p
            data-testid="stat-total-bookings"
            className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1"
          >
            {loading ? '—' : stats.totalBookings}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Tickets Sold</p>
          <p
            data-testid="stat-tickets-sold"
            className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1"
          >
            {loading ? '—' : stats.ticketsSold}
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Managed Events
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {filteredEvents.length} of {events.length}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search managed events"
                placeholder="Search by name, venue, or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>

            <div
              role="group"
              aria-label="Filter events by category"
              className="flex items-center flex-wrap gap-1 p-1 bg-slate-100 rounded-lg shrink-0"
            >
              {categories.map((cat) => {
                const active = categoryFilter === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategoryFilter(cat.value)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse" aria-busy="true">
            <div className="h-10 bg-slate-100 rounded" />
            <div className="h-10 bg-slate-100 rounded" />
            <div className="h-10 bg-slate-100 rounded" />
          </div>
        ) : events.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No events created yet. Click <strong>Create Event</strong> to publish your first event.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setShowEventModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create First Event</span>
            </button>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No events match your current search or category filter.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Event & Venue</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Seats</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEvents.map((evt) => {
                  const statusKey = adminService.getEventStatus(evt);
                  const statusBadge = STATUS_DISPLAY[statusKey];

                  return (
                    <tr key={evt.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {evt.eventCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">{evt.name}</p>
                        <p className="text-xs text-slate-500 capitalize">
                          {evt.category} · {evt.venue}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTime(evt.dateTime)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 text-xs font-medium border rounded-md ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatInrFromPaise(evt.ticketPricePaise)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {evt.seatsAvailable} / {evt.totalSeats}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatsEvent(evt)}
                            className="px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded transition-colors"
                          >
                            + Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(evt);
                              setShowEventModal(true);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingEvent(evt)}
                            className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showEventModal && (
        <AdminEventModal
          editingEvent={editingEvent}
          onClose={() => {
            setShowEventModal(false);
            setEditingEvent(null);
          }}
          onCreate={handleCreateEvent}
          onUpdate={handleUpdateEvent}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}

      {deletingEvent && (
        <DeleteEventModal
          event={deletingEvent}
          onClose={() => setDeletingEvent(null)}
          onConfirm={handleDeleteEvent}
        />
      )}
    </main>
  );
}
