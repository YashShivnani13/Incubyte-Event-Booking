import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ExternalLink, MapPin, QrCode, X } from 'lucide-react';
import {
  buildEntryQrPayload,
  buildGoogleMapsUrl,
  formatEventDate,
  formatEventTime,
  formatInr,
  type BookingRecord,
} from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { EntryQrSvg } from '../components/EntryQrSvg.tsx';
import { LoadingSpinner } from '../components/LoadingSpinner.tsx';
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<BookingFilter>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [activePassBooking, setActivePassBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    void api
      .listMyBookings()
      .then((list) => {
        if (active) {
          setBookings(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setBookings([]);
          if (err instanceof ApiRequestError) {
            setLoadError(translateError(err.code, err.message));
          } else {
            setLoadError(translateError('INTERNAL_ERROR'));
          }
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [api, translateError]);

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
    <main className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {t.bookings.pageTitle}
        </h1>

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-300 rounded-lg self-start max-w-full overflow-x-auto no-scrollbar">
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
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] cursor-pointer ${
                filter === key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div
          className="bg-white border border-slate-300 rounded-xl p-10 flex items-center justify-center"
          aria-busy="true"
        >
          <LoadingSpinner size="lg" centered />
        </div>
      ) : loadError ? (
        <section
          role="alert"
          className="bg-red-50 border border-red-300 rounded-xl p-6 text-center space-y-2"
        >
          <p className="text-sm font-semibold text-red-900">{loadError}</p>
        </section>
      ) : filteredBookings.length === 0 ? (
        <section className="bg-white border border-slate-300 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.bookings.emptyTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.bookings.emptyBody}</p>
          <Link
            to="/events"
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px]"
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
                className="bg-white border border-slate-300 rounded-xl p-3.5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5"
              >
                <div className="flex items-start gap-4">
                  {isConfirmed && (
                    <button
                      type="button"
                      onClick={() => setActivePassBooking(booking)}
                      aria-label={`${t.bookings.viewEntryQr} - ${booking.eventTitle}`}
                      className="hidden sm:block rounded-xl p-1.5 bg-white border border-slate-300 hover:border-blue-700 transition-colors shrink-0 cursor-pointer"
                    >
                      <EntryQrSvg
                        value={qrPayload}
                        size={72}
                        label={`${t.bookings.entryQrTitle} - ${booking.eventTitle}`}
                      />
                    </button>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-semibold text-blue-700">
                        {t.categories[booking.eventCategory]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{booking.eventCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-800">
                        {t.bookings.tierLabel}:{' '}
                        {booking.tierName ||
                          (tierKey in t.details.tiers
                            ? t.details.tiers[tierKey as 'silver' | 'gold' | 'vip'].name
                            : tierKey)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          isConfirmed ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        {isConfirmed ? t.bookings.statusConfirmed : t.bookings.statusCancelled}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {booking.eventTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-red-600">
                        <CalendarDays className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                        <span>
                          {formatEventDate(booking.eventDateTimeIso, lang)} ·{' '}
                          {formatEventTime(booking.eventDateTimeIso, lang)}
                        </span>
                      </span>
                      <div className="inline-flex items-center gap-2 max-w-full">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                          <span className="truncate">{booking.eventVenue}</span>
                        </span>
                        <a
                          href={buildGoogleMapsUrl(booking.eventVenue, booking.eventGoogleMapsUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${t.nav.openInMaps}: ${booking.eventVenue}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2 shrink-0 transition-colors"
                        >
                          <span>{t.nav.mapsShort}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:text-right">
                  <div>
                    <div className="text-xs text-slate-600 tabular-nums">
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px] whitespace-nowrap cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.bookings.viewEntryQr}</span>
                      </button>
                    )}

                    <Link
                      to={`/events/${booking.eventId}`}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg min-h-[40px] inline-flex items-center"
                    >
                      {t.bookings.viewEvent}
                    </Link>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => void handleCancel(booking.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg min-h-[40px] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        {cancellingId === booking.id && (
                          <LoadingSpinner size="sm" inline tone="light" />
                        )}
                        <span>
                          {cancellingId === booking.id
                            ? t.bookings.cancelling
                            : t.bookings.cancelBooking}
                        </span>
                      </button>
                    ) : (
                      booking.status === 'confirmed' &&
                      eventStarted && (
                        <span className="text-xs text-slate-600">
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
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="entry-qr-modal-title"
        >
          <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-200">
              <div>
                <h2 id="entry-qr-modal-title" className="font-display text-base sm:text-lg font-bold text-slate-900">
                  {t.bookings.entryQrTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{t.bookings.entryQrSubtitle}</p>
              </div>
              <button
                type="button"
                aria-label={t.bookings.closeQr}
                onClick={() => setActivePassBooking(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
              <div className="text-center space-y-2">
                <div className="text-xs font-mono font-semibold text-blue-700">
                  {activePassBooking.eventCode}
                </div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                  {activePassBooking.eventTitle}
                </h3>
                <div className="space-y-1.5 pt-0.5 text-xs">
                  <div className="flex items-center justify-center gap-1.5 font-semibold text-red-600">
                    <CalendarDays className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                    <span>
                      {formatEventDate(activePassBooking.eventDateTimeIso, lang)} ·{' '}
                      {formatEventTime(activePassBooking.eventDateTimeIso, lang)}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                      <span className="truncate">{activePassBooking.eventVenue}</span>
                    </span>
                    <a
                      href={buildGoogleMapsUrl(
                        activePassBooking.eventVenue,
                        activePassBooking.eventGoogleMapsUrl,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t.nav.openInMaps}: ${activePassBooking.eventVenue}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2 shrink-0 transition-colors"
                    >
                      <span>{t.nav.mapsShort}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex justify-center p-3 sm:p-4 bg-white border border-slate-300 rounded-xl sm:rounded-2xl">
                <EntryQrSvg
                  value={activePassBooking.entryQrPayload || buildEntryQrPayload(activePassBooking)}
                  size={172}
                  label={`${t.bookings.entryQrTitle} - ${activePassBooking.eventTitle}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs bg-white border border-slate-300 rounded-xl p-3 sm:p-4">
                <div>
                  <div className="text-slate-600">{t.bookings.entryQrTier}</div>
                  <div className="font-semibold text-slate-900">
                    {activePassBooking.tierName ||
                      ((activePassBooking.tier ?? 'silver') in t.details.tiers
                        ? t.details.tiers[
                            (activePassBooking.tier ?? 'silver') as 'silver' | 'gold' | 'vip'
                          ].name
                        : activePassBooking.tier)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-600">{t.bookings.entryQrTickets}</div>
                  <div className="font-semibold text-slate-900 tabular-nums">
                    {t.bookings.ticketsCount(activePassBooking.tickets)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-600">{t.bookings.entryQrAttendee}</div>
                  <div className="font-semibold text-slate-900 truncate">
                    {activePassBooking.userName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-600">{t.bookings.entryQrPassId}</div>
                  <div className="font-mono text-slate-900 truncate">
                    {`PASS-${activePassBooking.id.replace(/^bkg_/, '').slice(0, 8).toUpperCase()}`}
                  </div>
                </div>
              </div>

              <p className="text-xs text-center text-slate-600">
                {t.bookings.entryQrGateInstruction}
              </p>

              <button
                type="button"
                onClick={() => setActivePassBooking(null)}
                className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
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
