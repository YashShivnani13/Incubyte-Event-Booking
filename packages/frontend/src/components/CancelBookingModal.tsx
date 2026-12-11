import { AlertTriangle, X } from 'lucide-react';
import { formatInrFromPaise, type Booking } from '@stagepass/shared';

export function CancelBookingModal({
  booking,
  submitting,
  onKeep,
  onConfirm,
}: {
  booking: Booking;
  submitting: boolean;
  onKeep: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-booking-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-red-600" aria-hidden="true" />
            </div>
            <div>
              <h2 id="cancel-booking-title" className="font-display text-lg font-bold text-slate-900">
                Cancel booking?
              </h2>
              <p className="text-xs font-mono text-slate-500 mt-0.5">{booking.eventCode}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onKeep}
            aria-label="Close cancel confirmation"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5 text-sm">
          <p className="font-semibold text-slate-900">{booking.eventName}</p>
          <p className="text-slate-600 tabular-nums">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
            <span className="font-mono font-medium text-slate-900">
              {formatInrFromPaise(booking.totalPricePaise)}
            </span>
          </p>
          <p className="text-xs text-slate-500 pt-1">
            Cancelling will release these seats back into available event inventory. This action cannot be undone.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onKeep}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Keep Booking
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void onConfirm()}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300 rounded-lg transition-colors whitespace-nowrap"
          >
            {submitting ? 'Cancelling...' : 'Yes, Cancel Booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
