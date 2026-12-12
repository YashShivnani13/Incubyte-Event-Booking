import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { EventRecord } from '../../shared/types.ts';
import { ApiRequestError } from '../api/types.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';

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
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seat-modal-heading"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="seat-modal-heading" className="font-display text-lg font-bold text-slate-900">
              {t.admin.seatModalTitle}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{event.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.cancel}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 tabular-nums">
          {t.admin.seatModalSubtitle(event.seatsAvailable, event.totalSeats)}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setDirection('increase')}
              className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                direction === 'increase'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.admin.increaseSeatsMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setDirection('decrease')}
              className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors ${
                direction === 'decrease'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
              <span>{t.admin.decreaseSeatsMode}</span>
            </button>
          </div>

          <div>
            <label htmlFor="seat-delta-input" className="block text-xs font-medium text-slate-700 mb-1">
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
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg min-h-[42px]"
            >
              {t.admin.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg min-h-[42px]"
            >
              {saving ? t.admin.saving : t.admin.applySeatChange}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
