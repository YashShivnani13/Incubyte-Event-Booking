import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ExternalLink, MapPin, Ticket } from 'lucide-react';
import {
  buildGoogleMapsUrl,
  DEFAULT_CATEGORY_IMAGES,
  formatEventDate,
  formatEventTime,
  formatInr,
  type EventRecord,
} from '../../shared/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

export function EventCard({ event }: { event: EventRecord }) {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);

  const isAdmin = user?.role === 'admin';
  const imageSrc = event.imageUrl || DEFAULT_CATEGORY_IMAGES[event.category];
  const isSoldOut = event.seatsAvailable <= 0;

  return (
    <article
      data-testid={`event-card-${event.eventCode}`}
      className="bg-white border border-slate-300 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
    >
      <div className="aspect-[16/9] bg-slate-900 relative overflow-hidden">
        {!imgFailed ? (
          <img
            src={imageSrc}
            alt={event.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-white p-4 text-center">
            <Ticket className="w-8 h-8 mb-2 text-blue-500" aria-hidden="true" />
            <span className="text-xs font-semibold">{t.categories[event.category]}</span>
          </div>
        )}
      </div>

      <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-blue-700">{t.categories[event.category]}</span>
            {!isSoldOut && event.seatsAvailable <= 20 && (
              <span className="font-semibold text-amber-700">{t.events.fewSeatsLeft}</span>
            )}
          </div>

          <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug">
            <Link
              to={`/events/${event.id}`}
              className="hover:text-blue-700 transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {event.title}
            </Link>
          </h2>

          {/* Easily visible Start Timing strip */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0 font-semibold text-slate-900">
              <Clock className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
              <span className="text-slate-600 font-medium shrink-0">{t.details.startsAtLabel}:</span>
              <span className="text-red-600 truncate tabular-nums">
                {formatEventTime(event.dateTimeIso, lang)}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap shrink-0 tabular-nums">
              {formatEventDate(event.dateTimeIso, lang)}
            </span>
          </div>

          {/* Venue + Google Maps link */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0 font-semibold text-blue-700">
              <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </div>
            <a
              href={buildGoogleMapsUrl(event.venue, event.googleMapsUrl)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t.nav.openInMaps}: ${event.venue}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2 shrink-0 transition-colors"
            >
              <span>{t.nav.mapsShort}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="pt-2.5 sm:pt-3 border-t border-slate-200 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 tabular-nums">
              {formatInr(event.ticketPricePaise)}
            </div>
            <div
              className={`text-[11px] sm:text-xs tabular-nums ${
                isSoldOut ? 'text-red-600 font-semibold' : 'text-slate-600'
              }`}
            >
              {isSoldOut ? t.events.soldOut : `${event.seatsAvailable} ${t.events.seatsLeft}`}
            </div>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] inline-flex items-center"
          >
            {isAdmin ? t.events.viewAndEdit : t.events.viewAndBook}
          </Link>
        </div>
      </div>
    </article>
  );
}
