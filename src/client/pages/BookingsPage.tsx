import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, QrCode, X } from 'lucide-react';
import {
  buildEntryQrPayload,
  formatEventDate,
  formatEventTime,
  formatInr,
  type BookingRecord,
} from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { EntryQrSvg } from '../components/EntryQrSvg.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

type BookingFilter = 'all' | 'upcoming' | 'past' | 'cancelled';

export function BookingsPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { api } = useAuth();
  const { lang, t, translateError } = useI18n();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<BookingFilter>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [activePassBooking, setActivePassBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void api
      .listMyBookings()
      .then((list) => {
        if (active) {
          setBookings(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setBookings([]);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [api]);

  const filteredBookings = useMemo(() => {
    const nowMs = Date.now();
    return bookings.filter((b) => {
      const evtMs = new Date(b.eventDateTimeIso).getTime();
      if (filter === 'cancelled') return b.status === 'cancelled';
      if (filter === 'upcoming') return b.status === 'confirmed' && evtMs > nowMs;
      if (filter === 'past') return b.status === 'confirmed' && evtMs <= nowMs;
      return true;
    });
  }, [bookings, filter]);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    try {
      const updated = await api.cancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      if (activePassBooking?.id === bookingId) {
        setActivePassBooking(null);
      }
      onNotify('success', t.bookings.cancelSuccess);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        onNotify('error', translateError(err.code, err.message));
      } else {
        onNotify('error', translateError('INTERNAL_ERROR'));
      }
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.bookings.pageTitle}
          </h1>
          <p className="text-sm text-slate-600">{t.bookings.pageSubtitle}</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              ['all', t.bookings.allTab],
              ['upcoming', t.bookings.upcomingTab],
              ['past', t.bookings.pastTab],
              ['cancelled', t.bookings.cancelledTab],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[34px] ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.bookings.emptyTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.bookings.emptyBody}</p>
          <Link
            to="/events"
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg min-h-[40px]"
          >
            {t.bookings.browseEventsCta}
          </Link>
        </section>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const eventStarted = new Date(booking.eventDateTimeIso).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;
            const isConfirmed = booking.status === 'confirmed';
            const tierKey = booking.tier ?? 'silver';
            const qrPayload = booking.entryQrPayload || buildEntryQrPayload(booking);

            return (
              <article
                key={booking.id}
                data-testid="booking-item"
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  {isConfirmed && (
                    <button
                      type="button"
                      onClick={() => setActivePassBooking(booking)}
                      aria-label={`${t.bookings.viewEntryQr} - ${booking.eventTitle}`}
                      className="hidden sm:block rounded-xl p-1.5 bg-slate-50 border border-slate-200 hover:border-indigo-400 transition-colors shrink-0"
                    >
                      <EntryQrSvg
                        value={qrPayload}
                        size={72}
                        label={`${t.bookings.entryQrTitle} - ${booking.eventTitle}`}
                      />
                    </button>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-indigo-700">
                        {t.categories[booking.eventCategory]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{booking.eventCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700">
                        {t.bookings.tierLabel}: {t.details.tiers[tierKey].name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isConfirmed ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {isConfirmed ? t.bookings.statusConfirmed : t.bookings.statusCancelled}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {booking.eventTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {formatEventDate(booking.eventDateTimeIso, lang)} ·{' '}
                        {formatEventTime(booking.eventDateTimeIso, lang)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {booking.eventVenue}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:text-right">
                  <div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {t.bookings.ticketsCount(booking.tickets)}
                    </div>
                    <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatInr(booking.totalPricePaise)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => setActivePassBooking(booking)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg min-h-[40px] whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.bookings.viewEntryQr}</span>
                      </button>
                    )}

                    <Link
                      to={`/events/${booking.eventId}`}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg min-h-[40px] inline-flex items-center"
                    >
                      {t.bookings.viewEvent}
                    </Link>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => void handleCancel(booking.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg min-h-[40px] disabled:opacity-50 whitespace-nowrap"
                      >
                        {cancellingId === booking.id
                          ? t.bookings.cancelling
                          : t.bookings.cancelBooking}
                      </button>
                    ) : (
                      booking.status === 'confirmed' &&
                      eventStarted && (
                        <span className="text-xs text-slate-500">
                          {t.bookings.eventStartedNotice}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activePassBooking && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="entry-qr-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <h2 id="entry-qr-modal-title" className="font-display text-lg font-semibold text-slate-900">
                  {t.bookings.entryQrTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{t.bookings.entryQrSubtitle}</p>
              </div>
              <button
                type="button"
                aria-label={t.bookings.closeQr}
                onClick={() => setActivePassBooking(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="text-center space-y-1">
                <div className="text-xs font-mono text-indigo-700">
                  {activePassBooking.eventCode}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {activePassBooking.eventTitle}
                </h3>
                <p className="text-xs text-slate-600">
                  {formatEventDate(activePassBooking.eventDateTimeIso, lang)} ·{' '}
                  {formatEventTime(activePassBooking.eventDateTimeIso, lang)} ·{' '}
                  {activePassBooking.eventVenue}
                </p>
              </div>

              <div className="flex justify-center p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <EntryQrSvg
                  value={activePassBooking.entryQrPayload || buildEntryQrPayload(activePassBooking)}
                  size={200}
                  label={`${t.bookings.entryQrTitle} - ${activePassBooking.eventTitle}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <div className="text-slate-500">{t.bookings.entryQrTier}</div>
                  <div className="font-semibold text-slate-900">
                    {t.details.tiers[activePassBooking.tier ?? 'silver'].name}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t.bookings.entryQrTickets}</div>
                  <div className="font-semibold text-slate-900 tabular-nums">
                    {t.bookings.ticketsCount(activePassBooking.tickets)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t.bookings.entryQrAttendee}</div>
                  <div className="font-semibold text-slate-900 truncate">
                    {activePassBooking.userName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t.bookings.entryQrPassId}</div>
                  <div className="font-mono text-slate-900 truncate">{activePassBooking.id}</div>
                </div>
              </div>

              <p className="text-xs text-center text-slate-500">
                {t.bookings.entryQrGateInstruction}
              </p>

              <button
                type="button"
                onClick={() => setActivePassBooking(null)}
                className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                {t.bookings.closeQr}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
