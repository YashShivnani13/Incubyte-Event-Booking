import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  Mic2,
  Minus,
  Pencil,
  Plus,
  Receipt,
  SlidersVertical,
  Ticket,
  Users,
} from 'lucide-react';
import {
  buildGoogleMapsUrl,
  calculateEventTierBill,
  DEFAULT_CATEGORY_IMAGES,
  formatEventDate,
  formatEventTime,
  formatInr,
  resolveEventTicketTiers,
  TICKET_TIER_MULTIPLIERS,
  type BookingRecord,
  type CreateEventInput,
  type EventRecord,
  type EventTicketTier,
  type TicketTier,
  type UpdateEventInput,
} from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { EventModal } from '../components/EventModal.tsx';
import { SeatAdjustModal } from '../components/SeatAdjustModal.tsx';
import { TicketBookedScreen } from '../components/TicketBookedScreen.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { resolveEventDetailsContent } from '../utils/eventDetailsContent.ts';

const STANDARD_ENGLISH_NAMES: Record<'silver' | 'gold' | 'vip', string> = {
  silver: 'Silver Standard',
  gold: 'Gold Prime',
  vip: 'VIP Lounge',
};

function isStandardTierId(id: string): id is 'silver' | 'gold' | 'vip' {
  return id === 'silver' || id === 'gold' || id === 'vip';
}

export function EventDetailPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { eventId } = useParams<{ eventId: string }>();
  const { api, user } = useAuth();
  const { lang, t, translateError } = useI18n();
  const isMobile = useIsMobile();

  const isAdmin = user?.role === 'admin';

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState<TicketTier>('silver');
  const [tickets, setTickets] = useState(1);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const [eventBookings, setEventBookings] = useState<BookingRecord[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [attendeeFilter, setAttendeeFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [seatModalOpen, setSeatModalOpen] = useState(false);
  const [moreTab, setMoreTab] = useState<'terms' | 'faqs'>('terms');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const loadEventAndAttendees = useCallback(async () => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setConfirmedBooking(null);
    try {
      const evt = await api.getEvent(eventId);
      setEvent(evt);
      setImgFailed(false);
      const tiers = resolveEventTicketTiers(evt);
      setTier(tiers[0]?.id ?? 'silver');
      setTickets(1);

      if (isAdmin) {
        setBookingsLoading(true);
        try {
          const bookings = await api.listEventBookings(evt.id);
          setEventBookings(bookings);
        } catch {
          setEventBookings([]);
        } finally {
          setBookingsLoading(false);
        }
      }
    } catch {
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [api, eventId, isAdmin]);

  useEffect(() => {
    void loadEventAndAttendees();
  }, [loadEventAndAttendees]);

  const tierOptions = useMemo(
    () => (event ? resolveEventTicketTiers(event) : []),
    [event],
  );

  const filteredBookings = useMemo(() => {
    if (attendeeFilter === 'all') return eventBookings;
    return eventBookings.filter((b) => b.status === attendeeFilter);
  }, [eventBookings, attendeeFilter]);

  const confirmedRevenuePaise = useMemo(
    () =>
      eventBookings
        .filter((b) => b.status === 'confirmed')
        .reduce((sum, b) => sum + b.totalPricePaise, 0),
    [eventBookings],
  );

  const confirmedSeatsCount = useMemo(
    () =>
      eventBookings
        .filter((b) => b.status === 'confirmed')
        .reduce((sum, b) => sum + b.tickets, 0),
    [eventBookings],
  );

  if (loading) {
    return (
      <main className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="h-72 sm:h-96 bg-white border border-slate-300 rounded-xl sm:rounded-2xl animate-pulse" />
      </main>
    );
  }

  if (!event) {
    return (
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center space-y-4">
        <p className="text-base text-slate-700">{t.details.notFound}</p>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.details.backToEvents}</span>
        </Link>
      </main>
    );
  }

  if (confirmedBooking) {
    return <TicketBookedScreen booking={confirmedBooking} />;
  }

  const activeTierId = tierOptions.some((opt) => opt.id === tier)
    ? tier
    : (tierOptions[0]?.id ?? 'silver');

  const isPast = new Date(event.dateTimeIso).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const maxBookable = Math.max(1, event.seatsAvailable);
  const bill = calculateEventTierBill(event, activeTierId, tickets);
  const imageSrc = event.imageUrl || DEFAULT_CATEGORY_IMAGES[event.category];
  const bookedSeats = Math.max(event.totalSeats - event.seatsAvailable, confirmedSeatsCount);
  const eventGuide = resolveEventDetailsContent(event, lang);

  function getTierDisplayName(option: EventTicketTier): string {
    if (
      isStandardTierId(option.id) &&
      option.name === STANDARD_ENGLISH_NAMES[option.id]
    ) {
      return t.details.tiers[option.id].name;
    }
    return option.name;
  }

  function getTierMultiplierLabel(option: EventTicketTier): string | null {
    if (
      isStandardTierId(option.id) &&
      option.name === STANDARD_ENGLISH_NAMES[option.id] &&
      event &&
      option.pricePaise === Math.round(event.ticketPricePaise * TICKET_TIER_MULTIPLIERS[option.id])
    ) {
      return t.details.tiers[option.id].multiplierLabel;
    }
    return null;
  }

  function getTierDisplayPerks(option: EventTicketTier): string | null {
    if (option.description) {
      return option.description;
    }
    if (
      isStandardTierId(option.id) &&
      option.name === STANDARD_ENGLISH_NAMES[option.id] &&
      event
    ) {
      return t.details.tierPerksByCategory[event.category][option.id];
    }
    return null;
  }

  const selectedTierObj = tierOptions.find((opt) => opt.id === activeTierId) ?? tierOptions[0];

  async function handleBook() {
    if (!event) return;
    setError(null);
    setBookingSubmitting(true);
    try {
      const created = await api.bookTickets(event.id, tickets, activeTierId);
      setConfirmedBooking(created);
      setBookingSubmitting(false);
      onNotify('success', t.details.bookingSuccess);
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(translateError(err.code, err.message));
      } else {
        setError(translateError('INTERNAL_ERROR'));
      }
      setBookingSubmitting(false);
    }
  }

  async function handleAdminCreateFallback(input: CreateEventInput) {
    await api.createEvent(input);
  }

  async function handleAdminEditEvent(targetId: string, patch: UpdateEventInput) {
    await api.updateEvent(targetId, patch);
    onNotify('success', t.admin.eventUpdatedToast);
    await loadEventAndAttendees();
  }

  async function handleAdminAdjustSeats(targetId: string, delta: number) {
    await api.adjustSeats(targetId, delta);
    onNotify('success', t.admin.seatsUpdatedToast);
    await loadEventAndAttendees();
  }

  return (
    <main className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-5 sm:space-y-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 min-h-[36px]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.details.backToEvents}</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="aspect-[16/9] bg-slate-900">
            {!imgFailed ? (
              <img
                src={imageSrc}
                alt={event.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-slate-900 flex items-center justify-center text-white">
                <Ticket className="w-10 h-10 text-blue-500" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-blue-700">{t.categories[event.category]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{event.eventCode}</span>
              </div>

              <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {event.title}
              </h1>
            </div>

            {/* Easily visible Start Timing bar */}
            <div
              data-testid="event-start-timing"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 text-xs sm:text-sm"
            >
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {t.details.startTimingLabel}
                  </div>
                  <div className="font-bold text-red-600 tabular-nums">
                    {formatEventTime(event.dateTimeIso, lang)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <CalendarDays
                  className="w-4 h-4 text-slate-700 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-[11px] font-medium text-slate-500">{t.details.dateLabel}</div>
                  <div className="font-semibold text-slate-900">
                    {formatEventDate(event.dateTimeIso, lang)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500">
                    {t.details.entryLabel}
                  </div>
                  <div className="font-semibold text-slate-900 leading-snug">
                    {t.details.categoryMeta[event.category].entry}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {event.description}
            </p>

            {/* Quick metadata strip */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 py-3 border-y border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">{t.details.durationLabel}</div>
                <div className="font-semibold text-slate-900 mt-0.5 leading-snug">
                  {t.details.categoryMeta[event.category].duration}
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.details.languageLabel}</div>
                <div className="font-semibold text-slate-900 mt-0.5 leading-snug">
                  {t.details.categoryMeta[event.category].language}
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.details.eventCodeLabel}</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 truncate">
                  {event.eventCode}
                </div>
              </div>
            </div>

            {/* Who's Taking the Stage */}
            <section aria-labelledby="taking-stage-heading" className="space-y-1.5">
              <h2
                id="taking-stage-heading"
                className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2"
              >
                <Mic2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>{t.details.takingStageHeading}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {eventGuide.takingStage}
              </p>
            </section>

            {/* About the Venue */}
            <section
              aria-labelledby="about-venue-heading"
              className="pt-4 border-t border-slate-200 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="about-venue-heading"
                  className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2"
                >
                  <Building2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <span>{t.details.aboutVenueHeading}</span>
                </h2>
                <a
                  href={buildGoogleMapsUrl(event.venue, event.googleMapsUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2 transition-colors"
                >
                  <span>{t.nav.openInMaps}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="text-xs sm:text-sm font-semibold text-blue-700">{event.venue}</div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {eventGuide.aboutVenue}
              </p>
            </section>

            {/* Things to Know */}
            <section
              aria-labelledby="things-to-know-heading"
              className="pt-4 border-t border-slate-200 space-y-2.5"
            >
              <h2
                id="things-to-know-heading"
                className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2"
              >
                <Info className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>{t.details.thingsToKnowHeading}</span>
              </h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {eventGuide.thingsToKnow.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </section>

            {/* More (Terms & Conditions, FAQs) */}
            <section
              aria-labelledby="more-info-heading"
              className="pt-4 border-t border-slate-200 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h2
                  id="more-info-heading"
                  className="font-display text-sm sm:text-base font-bold text-slate-900"
                >
                  {t.details.moreInfoHeading}
                </h2>
                <div
                  role="tablist"
                  aria-label={t.details.moreInfoHeading}
                  className="inline-flex items-center gap-1 p-1 bg-slate-50 border border-slate-200 rounded-lg self-start max-w-full overflow-x-auto no-scrollbar"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={moreTab === 'terms'}
                    onClick={() => setMoreTab('terms')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap min-h-[34px] cursor-pointer transition-colors ${
                      moreTab === 'terms'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {t.details.termsTab}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={moreTab === 'faqs'}
                    onClick={() => setMoreTab('faqs')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap min-h-[34px] cursor-pointer transition-colors ${
                      moreTab === 'faqs'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {t.details.faqsTab}
                  </button>
                </div>
              </div>

              {moreTab === 'terms' ? (
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc pl-5">
                  {eventGuide.termsAndConditions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {eventGuide.faqs.map((faq, idx) => {
                    const expanded = openFaqIndex === idx;
                    return (
                      <div key={idx} className="bg-white">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setOpenFaqIndex(expanded ? null : idx)}
                          className="w-full px-3.5 sm:px-4 py-3 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{faq.question}</span>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                        {expanded && (
                          <p className="px-3.5 sm:px-4 pb-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {faq.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-white border border-slate-300 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-medium text-slate-600">{t.details.ticketPriceLabel}</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {formatInr(isAdmin ? event.ticketPricePaise : bill.unitPricePaise)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-medium text-slate-600">{t.details.availableSeatsLabel}</div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {event.seatsAvailable} / {event.totalSeats}
              </div>
            </div>
          </div>

          {isAdmin ? (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="font-display text-base font-bold text-slate-900">
                  {t.details.adminPanelTitle}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.details.adminCannotBookNote}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                  <div className="text-xs font-medium text-slate-600">
                    {t.details.eventSummaryBookedSeats}
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {bookedSeats}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                  <div className="text-xs font-medium text-slate-600">
                    {t.details.eventSummaryRevenue}
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {formatInr(confirmedRevenuePaise)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  {t.admin.tiersSectionHeading}
                </div>
                <div className="space-y-2">
                  {tierOptions.map((option) => {
                    const perks = getTierDisplayPerks(option);
                    return (
                      <div
                        key={option.id}
                        className="flex items-start justify-between gap-3 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {getTierDisplayName(option)}
                          </div>
                          {perks && <div className="text-slate-600 mt-0.5">{perks}</div>}
                        </div>
                        <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                          {formatInr(option.pricePaise)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                  <span>{t.details.editThisEvent}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSeatModalOpen(true)}
                  className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SlidersVertical className="w-4 h-4" aria-hidden="true" />
                  <span>{t.details.adjustEventSeats}</span>
                </button>
              </div>
            </div>
          ) : isPast ? (
            <p className="text-sm font-medium text-white bg-amber-600 border border-amber-700 rounded-lg px-4 py-3">
              {t.details.pastEventMessage}
            </p>
          ) : isSoldOut ? (
            <p className="text-sm font-medium text-white bg-red-600 border border-red-700 rounded-lg px-4 py-3">
              {t.details.soldOutMessage}
            </p>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-slate-800">{t.details.selectTier}</div>
                <div className="space-y-2" role="group" aria-label={t.details.selectTier}>
                  {tierOptions.map((option) => {
                    const selected = activeTierId === option.id;
                    const multiplierLabel = getTierMultiplierLabel(option);
                    const perks = getTierDisplayPerks(option);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        data-testid={`tier-option-${option.id}`}
                        aria-pressed={selected}
                        onClick={() => setTier(option.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 bg-white text-slate-900 hover:border-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                selected ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {getTierDisplayName(option)}
                            </span>
                            {multiplierLabel && (
                              <span
                                className={`text-[11px] font-mono ${
                                  selected ? 'text-slate-300' : 'text-slate-600'
                                }`}
                              >
                                {multiplierLabel}
                              </span>
                            )}
                          </div>
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              selected ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {formatInr(option.pricePaise)}
                          </span>
                        </div>
                        {perks && (
                          <p className={`text-xs mt-1 ${selected ? 'text-slate-300' : 'text-slate-600'}`}>
                            {perks}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <span className="text-sm font-semibold text-slate-800">
                  {t.details.selectTickets}
                </span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={t.details.decreaseTickets}
                    disabled={tickets <= 1}
                    onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span
                    data-testid="ticket-quantity"
                    className="w-10 text-center font-mono text-base font-semibold text-slate-900 tabular-nums"
                  >
                    {tickets}
                  </span>
                  <button
                    type="button"
                    aria-label={t.details.increaseTickets}
                    disabled={tickets >= maxBookable}
                    onClick={() => setTickets((prev) => Math.min(maxBookable, prev + 1))}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <section
                data-testid="booking-bill"
                className="bg-white border border-slate-300 rounded-xl p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-center gap-1.5 text-slate-900 font-semibold pb-2 border-b border-slate-200">
                  <Receipt className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  <span>{t.details.billHeading}</span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.details.billTier}</span>
                  <span className="font-semibold text-slate-900">
                    {selectedTierObj ? getTierDisplayName(selectedTierObj) : bill.tierName}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.details.billPricePerTicket}</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatInr(bill.unitPricePaise)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.details.billTickets}</span>
                  <span className="font-mono tabular-nums text-slate-900">× {bill.tickets}</span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.details.billSubtotal}</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatInr(bill.subtotalPaise)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.details.billConvenienceFee}</span>
                  <span className="font-semibold text-emerald-700">{t.details.billFreeLabel}</span>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 text-sm">
                  <span className="font-bold text-slate-900">{t.details.totalLabel}</span>
                  <span
                    data-testid="bill-total"
                    className="font-mono text-lg font-bold text-slate-900 tabular-nums"
                  >
                    {formatInr(bill.totalPricePaise)}
                  </span>
                </div>
              </section>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-white bg-red-600 border border-red-700 rounded-lg px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={bookingSubmitting}
                onClick={() => void handleBook()}
                className="w-full min-h-[46px] px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
              >
                {bookingSubmitting ? t.details.bookingInProgress : t.details.bookButton(tickets)}
              </button>
            </div>
          )}
        </aside>
      </div>

      {isAdmin && (
        <section
          aria-labelledby="event-attendees-heading"
          className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl overflow-hidden"
        >
          <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <h2
                id="event-attendees-heading"
                className="font-display text-lg font-bold text-slate-900"
              >
                {t.details.attendeesHeading}
              </h2>
            </div>

            <div
              role="tablist"
              className="inline-flex items-center gap-1 p-1 bg-white border border-slate-300 rounded-lg self-start"
            >
              {(
                [
                  { id: 'all', label: t.details.attendeesFilterAll },
                  { id: 'confirmed', label: t.details.attendeesFilterConfirmed },
                  { id: 'cancelled', label: t.details.attendeesFilterCancelled },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={attendeeFilter === tab.id}
                  onClick={() => setAttendeeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[34px] cursor-pointer ${
                    attendeeFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {bookingsLoading ? (
            <div className="p-6 space-y-3" aria-busy="true">
              {[1, 2].map((n) => (
                <div key={n} className="h-12 bg-slate-200 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-600">{t.details.attendeesEmpty}</div>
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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                    <span>
                      {b.tierName || b.tier} · {t.bookings.ticketsCount(b.tickets)}
                    </span>
                    <span
                      className={
                        b.status === 'confirmed'
                          ? 'font-semibold text-emerald-700'
                          : 'font-semibold text-slate-500'
                      }
                    >
                      {b.status === 'confirmed'
                        ? t.bookings.statusConfirmed
                        : t.bookings.statusCancelled}
                    </span>
                  </div>
                  {b.status === 'confirmed' && (
                    <div className="text-xs">
                      {b.checkedInAtIso ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.details.checkedInLabel}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">{t.details.notCheckedInLabel}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-700 bg-slate-100">
                    <th className="py-3 px-4">{t.details.colAttendee}</th>
                    <th className="py-3 px-4">{t.details.colTier}</th>
                    <th className="py-3 px-4 text-right">{t.details.colSeats}</th>
                    <th className="py-3 px-4 text-right">{t.details.colAmount}</th>
                    <th className="py-3 px-4">{t.details.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{b.userName}</div>
                        <div className="text-xs text-slate-600">{b.userEmail}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                        {b.tierName || b.tier}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {b.tickets}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatInr(b.totalPricePaise)}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={
                              b.status === 'confirmed'
                                ? 'font-semibold text-emerald-700'
                                : 'font-semibold text-slate-500'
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
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.details.checkedInLabel}</span>
                                </span>
                              ) : (
                                <span className="text-slate-500">{t.details.notCheckedInLabel}</span>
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
        </section>
      )}

      {isAdmin && editModalOpen && (
        <EventModal
          initialEvent={event}
          onClose={() => setEditModalOpen(false)}
          onSaveCreate={handleAdminCreateFallback}
          onSaveEdit={handleAdminEditEvent}
        />
      )}

      {isAdmin && seatModalOpen && (
        <SeatAdjustModal
          event={event}
          onClose={() => setSeatModalOpen(false)}
          onAdjust={handleAdminAdjustSeats}
        />
      )}
    </main>
  );
}
