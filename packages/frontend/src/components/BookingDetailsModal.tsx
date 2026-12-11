import { Link } from 'react-router-dom';
import { Calendar, Mail, MapPin, Ticket, X } from 'lucide-react';
import { formatInrFromPaise, type Booking } from '@stagepass/shared';

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function BookingDetailsModal({
  booking,
  canCancel,
  onClose,
  onRequestCancel,
}: {
  booking: Booking;
  canCancel: boolean;
  onClose: () => void;
  onRequestCancel: (booking: Booking) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-details-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-slate-500">{booking.eventCode}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span
                className={`font-semibold ${
                  booking.status === 'confirmed' ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
              </span>
            </div>
            <h2 id="booking-details-title" className="font-display text-xl font-bold text-slate-900">
              Booking Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking details modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2.5">
          <p className="font-display text-base font-semibold text-slate-900">{booking.eventName}</p>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{booking.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{formatDateTime(booking.eventDateTime)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{booking.userEmail}</span>
          </div>
        </div>

        <dl className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <dt>Booking Reference</dt>
            <dd className="font-mono text-xs text-slate-900">{booking.id}</dd>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <dt>Booked On</dt>
            <dd className="tabular-nums text-slate-900">{formatDateTime(booking.bookedAt)}</dd>
          </div>
          {booking.cancelledAt && (
            <div className="flex items-center justify-between text-slate-600">
              <dt>Cancelled On</dt>
              <dd className="tabular-nums text-red-600">{formatDateTime(booking.cancelledAt)}</dd>
            </div>
          )}
          <div className="flex items-center justify-between text-slate-600">
            <dt className="inline-flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span>Tickets</span>
            </dt>
            <dd className="font-mono text-slate-900 tabular-nums">
              {booking.tickets} × {formatInrFromPaise(booking.unitPricePaise)}
            </dd>
          </div>
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <dt className="font-semibold text-slate-900">Total Paid</dt>
            <dd className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatInrFromPaise(booking.totalPricePaise)}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <Link
            to={`/events/${booking.eventId}`}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View Event
          </Link>

          <div className="flex items-center gap-2">
            {canCancel && (
              <button
                type="button"
                onClick={() => onRequestCancel(booking)}
                className="px-4 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
              >
                Cancel Booking
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
