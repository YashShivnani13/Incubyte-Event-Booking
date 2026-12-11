import { useState } from 'react';
import { Calendar, MapPin, X } from 'lucide-react';
import {
  calculateBookingTotalPaise,
  formatInrFromPaise,
  type StagepassEvent,
} from '@stagepass/shared';

function formatSummaryDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function BookingConfirmationModal({
  event,
  tickets,
  onClose,
  onConfirm,
}: {
  event: StagepassEvent;
  tickets: number;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPaise = calculateBookingTotalPaise(event.ticketPricePaise, tickets);

  async function handleConfirm() {
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-booking-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-slate-500">{event.eventCode}</p>
            <h2 id="confirm-booking-title" className="font-display text-xl font-bold text-slate-900">
              Confirm your booking
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close confirmation modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
          <p className="font-display text-base font-semibold text-slate-900">{event.name}</p>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{formatSummaryDateTime(event.dateTime)}</span>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span>Selected tickets</span>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {tickets} {tickets === 1 ? 'ticket' : 'tickets'}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Price per ticket</span>
            <span className="font-mono text-slate-900 tabular-nums">
              {formatInrFromPaise(event.ticketPricePaise)}
            </span>
          </div>
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <span className="font-medium text-slate-900">Total amount</span>
            <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatInrFromPaise(totalPaise)}
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
          >
            {submitting ? 'Confirming...' : 'Confirm Booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
