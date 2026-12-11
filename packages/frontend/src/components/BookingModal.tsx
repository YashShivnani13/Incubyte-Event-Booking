import { useState } from 'react';
import { X } from 'lucide-react';
import {
  calculateBookingTotalPaise,
  formatInrFromPaise,
  type StagepassEvent,
} from '@stagepass/shared';

export function BookingModal({
  event,
  onClose,
  onConfirm,
}: {
  event: StagepassEvent;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedTickets = Number(ticketsInput);
  const isValidCount =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;

  const totalPaise = isValidCount
    ? calculateBookingTotalPaise(event.ticketPricePaise, parsedTickets)
    : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isValidCount) {
      setError(`Enter a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm(parsedTickets);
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
        aria-labelledby="booking-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-slate-500">{event.eventCode}</p>
            <h2 id="booking-modal-title" className="font-display text-xl font-bold text-slate-900">
              {event.name}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-center justify-between text-sm">
            <span className="text-slate-600">Ticket price</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatInrFromPaise(event.ticketPricePaise)}
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="ticket-qty" className="text-sm font-medium text-slate-700">
                Number of tickets
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {event.seatsAvailable} available
              </span>
            </div>
            <input
              id="ticket-qty"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={ticketsInput}
              onChange={(e) => setTicketsInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Total amount</span>
            <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatInrFromPaise(totalPaise)}
            </span>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !isValidCount}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
