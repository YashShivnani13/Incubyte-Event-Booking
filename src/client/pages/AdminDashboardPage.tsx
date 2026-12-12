import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, SlidersVertical, Trash2 } from 'lucide-react';
import {
  formatEventDate,
  formatEventTime,
  formatInr,
  type AdminDashboardOverview,
  type CreateEventInput,
  type EventRecord,
  type UpdateEventInput,
} from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { EventModal } from '../components/EventModal.tsx';
import { SeatAdjustModal } from '../components/SeatAdjustModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';

export function AdminDashboardPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { api } = useAuth();
  const { lang, t, translateError } = useI18n();
  const isMobile = useIsMobile();

  const [overview, setOverview] = useState<AdminDashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [search, setSearch] = useState('');

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRecord | null>(null);
  const [seatModalEvent, setSeatModalEvent] = useState<EventRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        onNotify('error', translateError(err.code, err.message));
      } else {
        onNotify('error', translateError('INTERNAL_ERROR'));
      }
    } finally {
      setLoading(false);
    }
  }, [api, onNotify, translateError]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const filteredEvents = useMemo(() => {
    const events = overview?.events ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter((e) =>
      `${e.title} ${e.venue} ${e.eventCode}`.toLowerCase().includes(q),
    );
  }, [overview, search]);

  async function handleCreateEvent(input: CreateEventInput) {
    await api.createEvent(input);
    onNotify('success', t.admin.eventCreatedToast);
    await loadOverview();
  }

  async function handleEditEvent(eventId: string, patch: UpdateEventInput) {
    await api.updateEvent(eventId, patch);
    onNotify('success', t.admin.eventUpdatedToast);
    await loadOverview();
  }

  async function handleAdjustSeats(eventId: string, delta: number) {
    await api.adjustSeats(eventId, delta);
    onNotify('success', t.admin.seatsUpdatedToast);
    await loadOverview();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteEvent(deleteTarget.id);
      setDeleteTarget(null);
      onNotify('success', t.admin.eventDeletedToast);
      await loadOverview();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        onNotify('error', translateError(err.code, err.message));
      } else {
        onNotify('error', translateError('INTERNAL_ERROR'));
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const stats = overview?.stats ?? {
    totalEvents: 0,
    upcomingEvents: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    ticketsSold: 0,
    confirmedRevenuePaise: 0,
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.admin.pageTitle}
          </h1>
          <p className="text-sm text-slate-600">{t.admin.pageSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setEventModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.admin.createEvent}</span>
        </button>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-300 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-600">{t.admin.statTotalEvents}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalEvents}
          </div>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-600">{t.admin.statUpcomingEvents}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.upcomingEvents}
          </div>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-600">{t.admin.statTicketsSold}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.ticketsSold}
          </div>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-600">{t.admin.statRevenue}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatInr(stats.confirmedRevenuePaise)}
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div role="tablist" className="inline-flex items-center gap-1 p-1 bg-white border border-slate-300 rounded-lg self-start">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'events'}
              onClick={() => setActiveTab('events')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                activeTab === 'events'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.admin.eventsTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bookings'}
              onClick={() => setActiveTab('bookings')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                activeTab === 'bookings'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.admin.bookingsTab}
            </button>
          </div>

          {activeTab === 'events' && (
            <div className="relative w-full sm:w-80 flex items-center">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t.admin.searchEventsPlaceholder}
                placeholder={t.admin.searchEventsPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-8 space-y-3" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 bg-slate-200 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : activeTab === 'events' ? (
          filteredEvents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-600">{t.admin.emptyEvents}</div>
          ) : isMobile ? (
            <div className="divide-y divide-slate-200">
              {filteredEvents.map((evt) => (
                <div key={evt.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-600 font-mono">
                        {evt.eventCode} · {t.categories[evt.category]}
                      </div>
                      <div className="font-display font-semibold text-slate-900 mt-0.5">
                        {evt.title}
                      </div>
                      <div className="text-xs text-slate-600">{evt.venue}</div>
                    </div>
                    <div className="text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatInr(evt.ticketPricePaise)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      {formatEventDate(evt.dateTimeIso, lang)} ·{' '}
                      {formatEventTime(evt.dateTimeIso, lang)}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {evt.seatsAvailable} / {evt.totalSeats}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSeatModalEvent(evt)}
                      className="flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <SlidersVertical className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.admin.adjustSeats}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEvent(evt);
                        setEventModalOpen(true);
                      }}
                      className="flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.admin.editEvent}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(evt)}
                      className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.admin.deleteEvent}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-700 bg-slate-100">
                    <th className="py-3 px-4">{t.admin.colEvent}</th>
                    <th className="py-3 px-4">{t.admin.colCategory}</th>
                    <th className="py-3 px-4">{t.admin.colDate}</th>
                    <th className="py-3 px-4 text-right">{t.admin.colPrice}</th>
                    <th className="py-3 px-4 text-right">{t.admin.colSeats}</th>
                    <th className="py-3 px-4 text-right">{t.admin.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{evt.title}</div>
                        <div className="text-xs text-slate-600">
                          <span className="font-mono">{evt.eventCode}</span> · {evt.venue}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                        {t.categories[evt.category]}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatEventDate(evt.dateTimeIso, lang)} ·{' '}
                        {formatEventTime(evt.dateTimeIso, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatInr(evt.ticketPricePaise)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {evt.seatsAvailable} / {evt.totalSeats}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatModalEvent(evt)}
                            aria-label={t.admin.adjustSeats}
                            title={t.admin.adjustSeats}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <SlidersVertical className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.admin.adjustSeats}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(evt);
                              setEventModalOpen(true);
                            }}
                            aria-label={t.admin.editEvent}
                            title={t.admin.editEvent}
                            className="p-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(evt)}
                            aria-label={t.admin.deleteEvent}
                            title={t.admin.deleteEvent}
                            className="p-2 text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (overview?.bookings ?? []).length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">{t.admin.emptyBookings}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-700 bg-slate-100">
                  <th className="py-3 px-4">{t.admin.colAttendee}</th>
                  <th className="py-3 px-4">{t.admin.colEvent}</th>
                  <th className="py-3 px-4 text-right">{t.admin.colTickets}</th>
                  <th className="py-3 px-4 text-right">{t.admin.colTotal}</th>
                  <th className="py-3 px-4">{t.admin.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {(overview?.bookings ?? []).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{b.userName}</div>
                      <div className="text-xs text-slate-600">{b.userEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{b.eventTitle}</div>
                      <div className="text-xs text-slate-600 font-mono">{b.eventCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{b.tickets}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {formatInr(b.totalPricePaise)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      <span
                        className={
                          b.status === 'confirmed' ? 'text-emerald-700' : 'text-slate-600'
                        }
                      >
                        {b.status === 'confirmed'
                          ? t.bookings.statusConfirmed
                          : t.bookings.statusCancelled}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {eventModalOpen && (
        <EventModal
          initialEvent={editingEvent}
          onClose={() => {
            setEventModalOpen(false);
            setEditingEvent(null);
          }}
          onSaveCreate={handleCreateEvent}
          onSaveEdit={handleEditEvent}
        />
      )}

      {seatModalEvent && (
        <SeatAdjustModal
          event={seatModalEvent}
          onClose={() => setSeatModalEvent(null)}
          onAdjust={handleAdjustSeats}
        />
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-heading"
        >
          <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-xl">
            <h2 id="delete-modal-heading" className="font-display text-lg font-bold text-slate-900">
              {t.admin.deleteConfirmTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t.admin.deleteConfirmBody(deleteTarget.title)}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg min-h-[42px] cursor-pointer"
              >
                {t.admin.cancel}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg min-h-[42px] cursor-pointer"
              >
                {t.admin.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
