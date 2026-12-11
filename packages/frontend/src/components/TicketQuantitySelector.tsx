import { Minus, Plus } from 'lucide-react';

export function TicketQuantitySelector({
  value,
  maxSeats,
  disabled = false,
  onChange,
}: {
  value: string;
  maxSeats: number;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
}) {
  const parsed = Number(value);
  const isWholePositive = Number.isInteger(parsed) && parsed >= 1;
  const currentSafe = isWholePositive ? parsed : 1;

  const canDecrement = !disabled && maxSeats > 0 && currentSafe > 1;
  const canIncrement = !disabled && maxSeats > 0 && (!isWholePositive || currentSafe < maxSeats);

  function handleStep(delta: number) {
    if (disabled || maxSeats <= 0) {
      return;
    }
    const base = isWholePositive ? parsed : 1;
    const next = Math.max(1, Math.min(maxSeats, base + delta));
    onChange(String(next));
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor="event-ticket-qty" className="text-sm font-medium text-slate-700">
          Ticket quantity
        </label>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {maxSeats > 0 ? `Max ${maxSeats}` : '0 available'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease ticket quantity"
          disabled={!canDecrement}
          onClick={() => handleStep(-1)}
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>

        <input
          id="event-ticket-qty"
          type="number"
          aria-label="Ticket quantity"
          min={1}
          max={Math.max(1, maxSeats)}
          step={1}
          disabled={disabled || maxSeats <= 0}
          value={maxSeats <= 0 ? '0' : value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-10 px-3 text-center text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <button
          type="button"
          aria-label="Increase ticket quantity"
          disabled={!canIncrement}
          onClick={() => handleStep(1)}
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
