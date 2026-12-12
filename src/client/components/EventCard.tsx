import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import {
  DEFAULT_CATEGORY_IMAGES,
  formatEventDate,
  formatEventTime,
  formatInr,
  type EventRecord,
} from '../../shared/index.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';

export function EventCard({ event }: { event: EventRecord }) {
  const { lang, t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);

  const imageSrc = event.imageUrl || DEFAULT_CATEGORY_IMAGES[event.category];
  const isSoldOut = event.seatsAvailable <= 0;

  return (
    <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5">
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
          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-indigo-950 flex flex-col items-center justify-center text-slate-200 p-4 text-center">
            <Ticket className="w-8 h-8 mb-2 text-indigo-300" aria-hidden="true" />
            <span className="text-xs font-medium">{t.categories[event.category]}</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-indigo-700">{t.categories[event.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{event.eventCode}</span>
          </div>

          <h2 className="font-display text-lg font-semibold text-slate-900 leading-snug">
            <Link
              to={`/events/${event.id}`}
              className="hover:text-indigo-700 transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {event.title}
            </Link>
          </h2>

          <div className="space-y-1 text-xs text-slate-600 pt-1">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span>
                {formatEventDate(event.dateTimeIso, lang)} · {formatEventTime(event.dateTimeIso, lang)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
              {formatInr(event.ticketPricePaise)}
            </div>
            <div
              className={`text-xs tabular-nums ${
                isSoldOut ? 'text-red-600 font-medium' : 'text-slate-500'
              }`}
            >
              {isSoldOut ? t.events.soldOut : `${event.seatsAvailable} ${t.events.seatsLeft}`}
            </div>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] inline-flex items-center"
          >
            {t.events.viewAndBook}
          </Link>
        </div>
      </div>
    </article>
  );
}
