import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Ticket } from 'lucide-react';
import {
  CATEGORY_DEFAULT_IMAGES,
  formatInrFromPaise,
  type StagepassEvent,
} from '@stagepass/shared';

function formatEventDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function EventCard({
  event,
  onBook,
}: {
  event: StagepassEvent;
  onBook: (event: StagepassEvent) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const hasStarted = event.dateTime.getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;
  const isLowSeats = !isDisabled && event.seatsAvailable <= 10;

  const imageSrc = event.imageUrl || CATEGORY_DEFAULT_IMAGES[event.category];
  const detailsPath = `/events/${event.id}`;

  return (
    <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5">
      <Link
        to={detailsPath}
        aria-label={`View details for ${event.name}`}
        className="block aspect-[4/3] bg-slate-100 overflow-hidden relative"
      >
        {!imgFailed && imageSrc ? (
          <img
            src={imageSrc}
            alt={event.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-6 text-center">
            <Ticket className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
            <span className="text-xs font-mono text-slate-500">{event.eventCode}</span>
          </div>
        )}
      </Link>

      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500">
            <span>{capitalize(event.category)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{event.eventCode}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[180px]">{event.venue}</span>
          </div>

          <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug text-balance">
            <Link to={detailsPath} className="hover:text-indigo-600 transition-colors">
              {event.name}
            </Link>
          </h3>

          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{formatEventDateTime(event.dateTime)}</span>
          </div>

          {event.description && (
            <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {event.description}
            </p>
          )}

          <Link
            to={detailsPath}
            className="inline-block text-xs font-medium text-indigo-600 hover:text-indigo-700 pt-0.5"
          >
            View Details
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
              {formatInrFromPaise(event.ticketPricePaise)}
            </p>
            <p
              className={`text-xs font-medium tabular-nums ${
                isSoldOut || hasStarted
                  ? 'text-red-600'
                  : isLowSeats
                    ? 'text-amber-600'
                    : 'text-emerald-700'
              }`}
            >
              {hasStarted
                ? 'Event started'
                : isSoldOut
                  ? 'Sold out'
                  : isLowSeats
                    ? `Only ${event.seatsAvailable} seats left`
                    : `${event.seatsAvailable} seats available`}
            </p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className={`px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              isDisabled
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {hasStarted ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        </div>
      </div>
    </article>
  );
}
