import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, Pencil, Plus, Search, SlidersVertical, Trash2 } from 'lucide-react';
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
import { LoadingSpinner } from '../components/LoadingSpinner.tsx';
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
  const [loadingMoreEvents, setLoadingMoreEvents] = useState(false);
  const [loadingMoreBookings, setLoadingMoreBookings] = useState(false);
  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [search, setSearch] = useState('');
  const [bookingEventFilter, setBookingEventFilter] = useState('all');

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

  async function handleLoadMoreEvents() {
    const nextCursor = overview?.eventsPagination?.nextCursor;
    if (!nextCursor || loadingMoreEvents) return;
    setLoadingMoreEvents(true);
    try {
      const next = await api.getAdminOverview({ eventsCursor: nextCursor });
      setOverview((prev) => {
        if (!prev) return next;
        const seen = new Set(prev.events.map((e) => e.id));
        const mergedEvents = [...prev.events, ...next.events.filter((e) => !seen.has(e.id))];
        return {
          ...prev,
          stats: next.stats,
          events: mergedEvents,
          eventsPagination: next.eventsPagination,
        };
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        onNotify('error', translateError(err.code, err.message));
      } else {
        onNotify('error', translateError('INTERNAL_ERROR'));
      }
    } finally {
      setLoadingMoreEvents(false);
    }
  }

  async function handleLoadMoreBookings() {
    const nextCursor = overview?.bookingsPagination?.nextCursor;
    if (!nextCursor || loadingMoreBookings) return;
    setLoadingMoreBookings(true);
    try {
      const next = await api.getAdminOverview({ bookingsCursor: nextCursor });
      setOverview((prev) => {
        if (!prev) return next;
        const seen = new Set(prev.bookings.map((b) => b.id));
        const mergedBookings = [
          ...prev.bookings,
          ...next.bookings.filter((b) => !seen.has(b.id)),
        ];
        return {
          ...prev,
          stats: next.stats,
          bookings: mergedBookings,
          bookingsPagination: next.bookingsPagination,
        };
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        onNotify('error', translateError(err.code, err.message));
      } else {
        onNotify('error', translateError('INTERNAL_ERROR'));
      }
    } finally {
      setLoadingMoreBookings(false);
    }
  }

  const filteredEvents = useMemo(() => {
    const events = overview?.events ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter((e) =>
      `${e.title} ${e.venue} ${e.eventCode}`.toLowerCase().includes(q),
    );
  }, [overview, search]);

  const filteredBookings = useMemo(() => {
    const bookings = overview?.bookings ?? [];
    if (bookingEventFilter === 'all') return bookings;
    return bookings.filter((b) => b.eventId === bookingEventFilter);
  }, [overview, bookingEventFilter]);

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
    <main className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.admin.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">{t.admin.pageSubtitle}</p>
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

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white border border-slate-300 rounded-xl p-3.5 sm:p-5 min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-slate-600 truncate">
            {t.admin.statTotalEvents}
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-slate-900 tabular-nums truncate">
            {stats.totalEvents}
          </div>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-3.5 sm:p-5 min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-slate-600 truncate">
            {t.admin.statUpcomingEvents}
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-slate-900 tabular-nums truncate">
            {stats.upcomingEvents}
          </div>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-3.5 sm:p-5 min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-slate-600 truncate">
            {t.admin.statTicketsSold}
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-slate-900 tabular-nums truncate">
            {stats.ticketsSold}
          </div>
        </div>
        <div className="bg-white border border-slate-300 rounded-xl p-3.5 sm:p-5 min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-slate-600 truncate">
            {t.admin.statRevenue}
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-slate-900 tabular-nums truncate">
            {formatInr(stats.confirmedRevenuePaise)}
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
        <div className="p-3 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div
            role="tablist"
            className="inline-flex items-center gap-1 p-1 bg-white border border-slate-300 rounded-lg self-start max-w-full overflow-x-auto no-scrollbar"
          >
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

          {activeTab === 'events' ? (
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
          ) : (
            <div className="w-full sm:w-72">
              <select
                aria-label={t.admin.filterByEvent}
                value={bookingEventFilter}
                onChange={(e) => setBookingEventFilter(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                <option value="all">{t.admin.filterByEvent}</option>
                {(overview?.events ?? []).map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title} ({evt.eventCode})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-10 flex items-center justify-center" aria-busy="true">
            <LoadingSpinner size="lg" centered />
          </div>
        ) : activeTab === 'events' ? (
          filteredEvents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-600">{t.admin.emptyEvents}</div>
          ) : isMobile ? (
            <div className="divide-y divide-slate-200">
              {filteredEvents.map((evt) => {
                const booked = Math.max(0, evt.totalSeats - evt.seatsAvailable);
                return (
                  <div key={evt.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-600 font-mono">
                          {evt.eventCode} · {t.categories[evt.category]}
                        </div>
                        <Link
                          to={`/events/${evt.id}`}
                          className="font-display font-semibold text-slate-900 hover:text-blue-700 mt-0.5 inline-block"
                        >
                          {evt.title}
                        </Link>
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
                        {evt.seatsAvailable} / {evt.totalSeats} ({booked} {t.admin.colBookedSeats})
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        to={`/events/${evt.id}`}
                        className="min-h-[42px] px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t.admin.viewEventDetails}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSeatModalEvent(evt)}
                        className="min-h-[42px] px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <SlidersVertical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t.admin.adjustSeats}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(evt);
                          setEventModalOpen(true);
                        }}
                        className="min-h-[42px] px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t.admin.editEvent}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(evt)}
                        className="min-h-[42px] px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t.admin.deleteEvent}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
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
                  {filteredEvents.map((evt) => {
                    const booked = Math.max(0, evt.totalSeats - evt.seatsAvailable);
                    return (
                      <tr key={evt.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/events/${evt.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-700 transition-colors"
                          >
                            {evt.title}
                          </Link>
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
                        <td className="py-3.5 px-4 text-right">
                          <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            {evt.seatsAvailable} / {evt.totalSeats}
                          </div>
                          <div className="text-[11px] text-slate-600 tabular-nums">
                            {booked} {t.admin.colBookedSeats}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={`/events/${evt.id}`}
                              aria-label={`${t.admin.viewEventDetails}: ${evt.title}`}
                              title={t.admin.viewEventDetails}
                              className="p-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredBookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">{t.admin.emptyBookings}</div>
        ) : isMobile ? (
          <div className="divide-y divide-slate-200">
            {filteredBookings.map((b) => (
              <div key={b.id} className="p-4 space-y-2 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">{b.userName}</div>
                    <div className="text-xs text-slate-600">{b.userEmail}</div>
                  </div>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatInr(b.totalPricePaise)}
                  </span>
                </div>
                <div>
                  <Link
                    to={`/events/${b.eventId}`}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    {b.eventTitle} ({b.eventCode})
                  </Link>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    {b.tierName || b.tier} · {t.bookings.ticketsCount(b.tickets)}
                  </span>
                  <span
                    className={
                      b.status === 'confirmed'
                        ? 'font-semibold text-emerald-700'
                        : 'font-semibold text-slate-600'
                    }
                  >
                    {b.status === 'confirmed'
                      ? t.bookings.statusConfirmed
                      : t.bookings.statusCancelled}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-700 bg-slate-100">
                  <th className="py-3 px-4">{t.admin.colAttendee}</th>
                  <th className="py-3 px-4">{t.admin.colEvent}</th>
                  <th className="py-3 px-4">{t.admin.colTier}</th>
                  <th className="py-3 px-4 text-right">{t.admin.colTickets}</th>
                  <th className="py-3 px-4 text-right">{t.admin.colTotal}</th>
                  <th className="py-3 px-4">{t.admin.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{b.userName}</div>
                      <div className="text-xs text-slate-600">{b.userEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/events/${b.eventId}`}
                        className="font-semibold text-slate-900 hover:text-blue-700 transition-colors"
                      >
                        {b.eventTitle}
                      </Link>
                      <div className="text-xs text-slate-600 font-mono">{b.eventCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                      {b.tierName || b.tier}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{b.tickets}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {formatInr(b.totalPricePaise)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            b.status === 'confirmed' ? 'text-emerald-700' : 'text-slate-600'
                          }
                        >
                          {b.status === 'confirmed'
                            ? t.bookings.statusConfirmed
                            : t.bookings.statusCancelled}
                        </span>
                        {b.status === 'confirmed' && (
                          <>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            {b.checkedInAtIso ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.details.checkedInLabel}</span>
                              </span>
                            ) : (
                              <span className="font-normal text-slate-500">
                                {t.details.notCheckedInLabel}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading &&
          activeTab === 'events' &&
          overview?.eventsPagination?.hasMore && (
            <div className="p-4 border-t border-slate-200 flex justify-center bg-slate-50">
              <button
                type="button"
                disabled={loadingMoreEvents}
                onClick={() => void handleLoadMoreEvents()}
                className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 rounded-lg min-h-[40px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loadingMoreEvents && <LoadingSpinner size="sm" inline />}
                <span>{t.admin.loadMoreEvents}</span>
              </button>
            </div>
          )}

        {!loading &&
          activeTab === 'bookings' &&
          overview?.bookingsPagination?.hasMore && (
            <div className="p-4 border-t border-slate-200 flex justify-center bg-slate-50">
              <button
                type="button"
                disabled={loadingMoreBookings}
                onClick={() => void handleLoadMoreBookings()}
                className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 rounded-lg min-h-[40px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loadingMoreBookings && <LoadingSpinner size="sm" inline />}
                <span>{t.admin.loadMoreBookings}</span>
              </button>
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
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-heading"
        >
          <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-md p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-xl">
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
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg min-h-[42px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {deleting && <LoadingSpinner size="sm" inline tone="light" />}
                <span>{t.admin.confirmDelete}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
