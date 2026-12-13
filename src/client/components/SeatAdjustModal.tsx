import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { EventRecord } from '../../shared/types.ts';
import { ApiRequestError } from '../api/types.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { LoadingSpinner } from './LoadingSpinner.tsx';

export function SeatAdjustModal({
  event,
  onClose,
  onAdjust,
}: {
  event: EventRecord;
  onClose: () => void;
  onAdjust: (eventId: string, delta: number) => Promise<void>;
}) {
  const { t, translateError } = useI18n();
  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [amount, setAmount] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const qty = Number(amount);
    if (!Number.isInteger(qty) || qty < 1) {
      setError(translateError('SEAT_DELTA_INVALID'));
      return;
    }
    const delta = direction === 'increase' ? qty : -qty;
    setSaving(true);
    try {
      await onAdjust(event.id, delta);
      onClose();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(translateError(err.code, err.message));
      } else {
        setError(translateError('INTERNAL_ERROR'));
      }
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seat-modal-heading"
    >
      <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-md p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="seat-modal-heading" className="font-display text-base sm:text-lg font-bold text-slate-900">
              {t.admin.seatModalTitle}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{event.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.cancel}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 tabular-nums">
          {t.admin.seatModalSubtitle(event.seatsAvailable, event.totalSeats)}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-white border border-slate-300 rounded-lg">
            <button
              type="button"
              onClick={() => setDirection('increase')}
              className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                direction === 'increase'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.admin.increaseSeatsMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setDirection('decrease')}
              className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                direction === 'decrease'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
              <span>{t.admin.decreaseSeatsMode}</span>
            </button>
          </div>

          <div>
            <label htmlFor="seat-delta-input" className="block text-xs font-semibold text-slate-800 mb-1">
              {t.admin.seatChangeLabel}
            </label>
            <input
              id="seat-delta-input"
              type="number"
              min="1"
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-white bg-red-600 border border-red-700 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg min-h-[42px] cursor-pointer"
            >
              {t.admin.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg min-h-[42px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving && <LoadingSpinner size="sm" inline tone="light" />}
              <span>{saving ? t.admin.saving : t.admin.applySeatChange}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
