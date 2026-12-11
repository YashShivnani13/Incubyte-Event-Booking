import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ShieldAlert } from 'lucide-react';
import {
  formatInrFromPaise,
  type CreateEventInput,
  type StagepassEvent,
  type UpdateEventInput,
  type UserProfile,
} from '@stagepass/shared';
import { AddSeatsModal } from '../components/AddSeatsModal.tsx';
import { AdminEventModal } from '../components/AdminEventModal.tsx';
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

export function AdminConsolePage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { session, authReady } = useAuth();
  const { eventService, adminService } = useServices();

  const [events, setEvents] = useState<StagepassEvent[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<StagepassEvent | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<StagepassEvent | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadConsoleData = useCallback(async () => {
    if (!session?.isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [eventsRes, usersRes] = await Promise.all([
        eventService.listUpcomingEvents({ pageSize: 50, includePast: true }),
        adminService.listUsers(session.profile.uid),
      ]);
      setEvents(eventsRes.items);
      setUsers(usersRes);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  }, [adminService, eventService, onNotify, session]);

  useEffect(() => {
    if (!authReady) return;
    void loadConsoleData();
  }, [authReady, loadConsoleData]);

  if (authReady && !session?.isAdmin) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Administrator access required
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Admin privileges are managed securely via the <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">admins/&#123;uid&#125;</code> collection in Cloud Firestore and cannot be granted during public registration.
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

  async function handleCreateEvent(input: CreateEventInput) {
    if (!session) return;
    const created = await eventService.createEvent(session.profile.uid, input);
    setEvents((prev) =>
      [...prev, created].sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime()),
    );
    onNotify('success', `Event "${created.name}" (${created.eventCode}) published.`);
  }

  async function handleUpdateEvent(eventId: string, input: UpdateEventInput) {
    if (!session) return;
    const updated = await eventService.updateEvent(session.profile.uid, eventId, input);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? updated : e)));
    onNotify('success', `Event "${updated.name}" updated.`);
  }

  async function handleDeleteEvent(eventId: string) {
    if (!session) return;
    try {
      await eventService.deleteEvent(session.profile.uid, eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      setConfirmDeleteId(null);
      onNotify('success', 'Event deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete event.');
    }
  }

  async function handleAddSeats(seats: number) {
    if (!session || !seatsEvent) return;
    const updated = await eventService.addSeats(session.profile.uid, seatsEvent.id, seats);
    setEvents((prev) => prev.map((e) => (e.id === seatsEvent.id ? updated : e)));
    onNotify('success', `Added ${seats} seats to ${updated.name}.`);
  }

  async function handleGrantAdmin(targetUid: string) {
    if (!session) return;
    try {
      await adminService.grantAdminAccess(session.profile.uid, targetUid);
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUid ? { ...u, role: 'admin' } : u)),
      );
      onNotify('success', 'Administrator role granted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to grant admin access.');
    }
  }

  const totalSeatsAvailable = events.reduce((acc, e) => acc + e.seatsAvailable, 0);
  const upcomingCount = events.filter((e) => e.dateTime.getTime() > Date.now()).length;

  return (
    <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Event Operations Console
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create events with unique event codes, manage schedules, and release additional seats.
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

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Upcoming Events</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {upcomingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Seats Available</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {totalSeatsAvailable}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Registered Accounts</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {users.length}
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Managed Events
          </h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {events.length} total
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            <div className="h-10 bg-slate-100 rounded" />
            <div className="h-10 bg-slate-100 rounded" />
          </div>
        ) : events.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No events created yet. Click <strong>Create Event</strong> to publish your first event.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Event & Venue</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Seats</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {events.map((evt) => {
                  const isDeleting = confirmDeleteId === evt.id;
                  return (
                    <tr key={evt.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {evt.eventCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">{evt.name}</p>
                        <p className="text-xs text-slate-500">
                          {evt.category} · {evt.venue}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTime(evt.dateTime)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatInrFromPaise(evt.ticketPricePaise)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {evt.seatsAvailable} / {evt.totalSeats}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isDeleting ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteEvent(evt.id)}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        ) : (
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
                              onClick={() => setConfirmDeleteId(evt.id)}
                              className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Account Directory & Admin Access
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Only existing administrators can grant admin access to registered accounts.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {users.map((u) => (
            <div key={u.uid} className="px-6 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">{u.displayName}</p>
                <p className="text-xs text-slate-500">
                  {u.email} · <span className="font-mono">{u.role}</span>
                </p>
              </div>
              {u.role === 'user' && (
                <button
                  type="button"
                  onClick={() => void handleGrantAdmin(u.uid)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  Grant Admin
                </button>
              )}
            </div>
          ))}
        </div>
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
    </main>
  );
}
