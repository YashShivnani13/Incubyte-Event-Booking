import { useState } from 'react';
import { X } from 'lucide-react';
import type { StagepassEvent } from '@stagepass/shared';

export function AddSeatsModal({
  event,
  onClose,
  onConfirm,
}: {
  event: StagepassEvent;
  onClose: () => void;
  onConfirm: (seats: number) => Promise<void>;
}) {
  const [seatsInput, setSeatsInput] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = Number(seatsInput);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError('Enter a whole number of at least 1 seat.');
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm(parsed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats.');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-6 space-y-4 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-slate-500">{event.eventCode}</p>
            <h2 id="add-seats-modal-title" className="font-display text-lg font-bold text-slate-900">
              Add Seats
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 tabular-nums">
          Current inventory: <strong className="text-slate-900">{event.seatsAvailable}</strong> of{' '}
          <strong className="text-slate-900">{event.totalSeats}</strong> seats available.
        </p>

        <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="seats-to-add" className="block text-sm font-medium text-slate-700 mb-1">
              Additional Seats
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              required
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              {submitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
