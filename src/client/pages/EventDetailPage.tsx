import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  Receipt,
  Ticket,
} from 'lucide-react';
import {
  buildGoogleMapsUrl,
  calculateTicketBill,
  DEFAULT_CATEGORY_IMAGES,
  formatEventDate,
  formatEventTime,
  formatInr,
  type EventRecord,
  type TicketTier,
} from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

const TIER_OPTIONS: readonly TicketTier[] = ['silver', 'gold', 'vip'];

export function EventDetailPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { eventId } = useParams<{ eventId: string }>();
  const { api } = useAuth();
  const { lang, t, translateError } = useI18n();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState<TicketTier>('silver');
  const [tickets, setTickets] = useState(1);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    void api
      .getEvent(eventId)
      .then((evt) => {
        if (active) {
          setEvent(evt);
          setTier('silver');
          setTickets(1);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setEvent(null);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [api, eventId]);

  if (loading) {
    return (
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="h-96 bg-white border border-slate-300 rounded-2xl animate-pulse" />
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

  const isPast = new Date(event.dateTimeIso).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const maxBookable = Math.max(1, event.seatsAvailable);
  const bill = calculateTicketBill(event.ticketPricePaise, tier, tickets);
  const imageSrc = event.imageUrl || DEFAULT_CATEGORY_IMAGES[event.category];

  async function handleBook() {
    if (!event) return;
    setError(null);
    setBookingSubmitting(true);
    try {
      await api.bookTickets(event.id, tickets, tier);
      onNotify('success', t.details.bookingSuccess);
      navigate('/bookings');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(translateError(err.code, err.message));
      } else {
        setError(translateError('INTERNAL_ERROR'));
      }
      setBookingSubmitting(false);
    }
  }

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.details.backToEvents}</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-300 rounded-2xl overflow-hidden">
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

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-blue-700">{t.categories[event.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{event.eventCode}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {event.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-slate-200 text-sm">
              <div className="flex items-start gap-2.5">
                <CalendarDays
                  className="w-4 h-4 text-red-600 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-slate-500">
                    {t.details.dateLabel} · {t.details.timeLabel}
                  </div>
                  <div className="font-semibold text-red-600">
                    {formatEventDate(event.dateTimeIso, lang)} ·{' '}
                    {formatEventTime(event.dateTimeIso, lang)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-500">{t.details.venueLabel}</div>
                  <div className="font-semibold text-blue-700">{event.venue}</div>
                  <a
                    href={buildGoogleMapsUrl(event.venue)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2 transition-colors"
                  >
                    <span>{t.nav.openInMaps}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {event.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">{t.details.durationLabel}</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {t.details.categoryMeta[event.category].duration}
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.details.languageLabel}</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {t.details.categoryMeta[event.category].language}
                </div>
              </div>
              <div>
                <div className="text-slate-500">{t.details.entryLabel}</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {t.details.categoryMeta[event.category].entry}
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-medium text-slate-600">{t.details.ticketPriceLabel}</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {formatInr(bill.unitPricePaise)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-medium text-slate-600">{t.details.availableSeatsLabel}</div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {event.seatsAvailable} / {event.totalSeats}
              </div>
            </div>
          </div>

          {isPast ? (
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
                  {TIER_OPTIONS.map((option) => {
                    const selected = tier === option;
                    const optionBill = calculateTicketBill(event.ticketPricePaise, option, 1);
                    const tierCopy = t.details.tiers[option];
                    return (
                      <button
                        key={option}
                        type="button"
                        data-testid={`tier-option-${option}`}
                        aria-pressed={selected}
                        onClick={() => setTier(option)}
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
                              {tierCopy.name}
                            </span>
                            <span
                              className={`text-[11px] font-mono ${
                                selected ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {tierCopy.multiplierLabel}
                            </span>
                          </div>
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              selected ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {formatInr(optionBill.unitPricePaise)}
                          </span>
                        </div>
                        <p className={`text-xs mt-1 ${selected ? 'text-slate-300' : 'text-slate-600'}`}>
                          {t.details.tierPerksByCategory[event.category][option]}
                        </p>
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
                  <span className="font-semibold text-slate-900">{t.details.tiers[tier].name}</span>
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
    </main>
  );
}
