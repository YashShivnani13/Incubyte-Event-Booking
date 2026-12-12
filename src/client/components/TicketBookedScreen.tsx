import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  MapPin,
  RotateCcw,
  Scissors,
  Ticket,
} from 'lucide-react';
import {
  buildEntryQrPayload,
  buildGoogleMapsUrl,
  formatEventDate,
  formatEventTime,
  formatInr,
  type BookingRecord,
} from '../../shared/index.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { EntryQrSvg } from './EntryQrSvg.tsx';

export function TicketBookedScreen({ booking }: { booking: BookingRecord }) {
  const { lang, t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const [replayKey, setReplayKey] = useState(0);
  const [stubDetached, setStubDetached] = useState(false);

  const qrPayload = booking.entryQrPayload || buildEntryQrPayload(booking);
  const passId = `PASS-${booking.id.replace(/^bkg_/, '').slice(0, 8).toUpperCase()}`;
  const tierKey = booking.tier ?? 'silver';
  const tierLabel =
    booking.tierName ||
    (tierKey in t.details.tiers
      ? t.details.tiers[tierKey as 'silver' | 'gold' | 'vip'].name
      : tierKey);

  const burstAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  function handleReplay() {
    setStubDetached(false);
    setReplayKey((prev) => prev + 1);
  }

  return (
    <main
      data-testid="ticket-booked-screen"
      className="max-w-[780px] mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10"
    >
      <div key={replayKey} className="space-y-6 sm:space-y-7">
        {/* Phase 1: Animated Emerald Seal Checkmark + Radial Burst */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-2.5"
        >
          <div className="relative inline-flex items-center justify-center w-16 h-16">
            {!shouldReduceMotion &&
              burstAngles.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const tx = Math.round(Math.cos(rad) * 34);
                const ty = Math.round(Math.sin(rad) * 34);
                return (
                  <motion.span
                    key={deg}
                    aria-hidden="true"
                    initial={{ opacity: 0.9, scale: 0.4, x: 0, y: 0 }}
                    animate={{ opacity: 0, scale: 1, x: tx, y: ty }}
                    transition={{ duration: 0.65, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className={`absolute w-1.5 h-1.5 rounded-full ${
                      deg % 90 === 0 ? 'bg-blue-700' : 'bg-red-600'
                    }`}
                  />
                );
              })}

            <motion.div
              initial={shouldReduceMotion ? false : { scale: 0.55, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="w-14 h-14 rounded-full bg-emerald-700 text-white flex items-center justify-center shadow-sm"
            >
              <svg
                viewBox="0 0 28 28"
                className="w-7 h-7"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M7 14.5 L12 19.5 L21.5 9.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={shouldReduceMotion ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.38, delay: 0.12, ease: 'easeOut' }}
                />
              </svg>
            </motion.div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.details.ticketBooked.heading}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            {t.details.ticketBooked.subtitle}
          </p>
        </motion.div>

        {/* Phase 2: Box-Office Printer Slot + Tactile Sliding Perforated Ticket */}
        <div className="max-w-lg mx-auto">
          {/* Printer / Envelope Slot Lip */}
          <div
            aria-hidden="true"
            className="mx-3 h-3.5 rounded-full bg-slate-900 border border-slate-800 shadow-sm relative z-10"
          />

          <div className="overflow-hidden -mt-1.5 px-1 sm:px-2 pb-4">
            <motion.article
              aria-label={t.bookings.entryQrTitle}
              initial={shouldReduceMotion ? false : { y: -110, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{
                type: 'spring',
                stiffness: 240,
                damping: 23,
                delay: shouldReduceMotion ? 0 : 0.16,
              }}
              className="relative bg-white border border-slate-300 rounded-b-2xl rounded-t-lg shadow-md overflow-visible"
            >
              {/* Solid Navy Box-Office Header */}
              <div className="bg-slate-900 text-white px-4 py-3.5 sm:px-6 sm:py-4 rounded-t-lg flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Ticket className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-white truncate">
                    {t.categories[booking.eventCategory]}
                  </span>
                  <span aria-hidden="true" className="text-slate-500">
                    ·
                  </span>
                  <span className="font-mono text-xs text-slate-300 truncate">
                    {booking.eventCode}
                  </span>
                </div>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-700 text-white rounded shrink-0">
                  {t.details.ticketBooked.confirmedStamp}
                </span>
              </div>

              {/* Ticket Body */}
              <div className="p-4 sm:p-6 space-y-4">
                <div className="space-y-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {booking.eventTitle}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-red-600 tabular-nums">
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
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2 shrink-0"
                      >
                        <span>{t.nav.mapsShort}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Summary Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">{t.bookings.entryQrTier}</div>
                    <div className="font-semibold text-slate-900 mt-0.5 truncate">{tierLabel}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t.bookings.entryQrTickets}</div>
                    <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {t.bookings.ticketsCount(booking.tickets)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t.details.ticketBooked.passHolderLabel}</div>
                    <div className="font-semibold text-slate-900 mt-0.5 truncate">
                      {booking.userName}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t.details.ticketBooked.totalPaidLabel}</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                      {formatInr(booking.totalPricePaise)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Perforated Tear Divider with Die-Cut Semi-Circular Notches */}
              <div className="relative flex items-center justify-between py-0.5">
                <div
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full bg-white border-r border-slate-300 -ml-2.5 shrink-0"
                />
                <div className="flex-1 border-t-2 border-dashed border-slate-300 mx-2 flex items-center justify-center">
                  <span className="-mt-2.5 px-2 bg-white text-slate-400 inline-flex items-center">
                    <Scissors className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full bg-white border-l border-slate-300 -mr-2.5 shrink-0"
                />
              </div>

              {/* Phase 3: Interactive Perforated Stub with Scannable Entry QR */}
              <motion.button
                type="button"
                onClick={() => setStubDetached((prev) => !prev)}
                animate={
                  shouldReduceMotion
                    ? undefined
                    : stubDetached
                      ? { y: 8, rotate: 2, opacity: 0.85 }
                      : { y: 0, rotate: 0, opacity: 1 }
                }
                transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                className="w-full text-left p-4 sm:p-6 bg-slate-50/90 hover:bg-slate-100/80 rounded-b-2xl transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[11px] font-semibold text-blue-700">
                      {t.details.ticketBooked.stubTitle}
                    </div>
                    <div className="font-mono text-sm font-bold text-slate-900 tracking-wide">
                      {passId}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t.bookings.entryQrGateInstruction}
                    </p>
                    <div className="pt-1 flex items-center gap-0.5 h-5" aria-hidden="true">
                      {[3, 1, 4, 1, 2, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2].map((w, i) => (
                        <span
                          key={i}
                          style={{ width: `${w * 2}px` }}
                          className="h-full bg-slate-900 inline-block"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="p-1.5 bg-white border border-slate-300 rounded-xl shrink-0">
                    <EntryQrSvg
                      value={qrPayload}
                      size={96}
                      label={`${t.bookings.entryQrTitle} - ${booking.eventTitle}`}
                    />
                  </div>
                </div>

                <div className="mt-3 text-center text-[11px] font-semibold text-slate-600">
                  {stubDetached
                    ? t.details.ticketBooked.tearResetHint
                    : t.details.ticketBooked.tearHint}
                </div>
              </motion.button>
            </motion.article>
          </div>
        </div>

        {/* Action Bar */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: shouldReduceMotion ? 0 : 0.38 }}
          className="max-w-lg mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3"
        >
          <Link
            to="/bookings"
            className="flex-1 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <span>{t.details.ticketBooked.viewMyBookings}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>

          <Link
            to="/events"
            className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl inline-flex items-center justify-center transition-colors whitespace-nowrap"
          >
            {t.details.ticketBooked.browseMoreEvents}
          </Link>

          <button
            type="button"
            onClick={handleReplay}
            className="min-h-[44px] px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.details.ticketBooked.replayAnimation}</span>
          </button>
        </motion.div>
      </div>
    </main>
  );
}
