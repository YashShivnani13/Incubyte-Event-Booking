import { useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_DEFAULT_IMAGES,
  EVENT_CATEGORIES,
  formatPaiseToRupeesInput,
  parseRupeesToPaise,
  type CreateEventInput,
  type EventCategory,
  type StagepassEvent,
  type UpdateEventInput,
} from '@stagepass/shared';

function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminEventModal({
  editingEvent,
  onClose,
  onCreate,
  onUpdate,
}: {
  editingEvent: StagepassEvent | null;
  onClose: () => void;
  onCreate: (input: CreateEventInput) => Promise<void>;
  onUpdate: (eventId: string, input: UpdateEventInput) => Promise<void>;
}) {
  const defaultFuture = new Date(Date.now() + 7 * 86_400_000);
  defaultFuture.setMinutes(0, 0, 0);

  const [eventCode, setEventCode] = useState(editingEvent?.eventCode ?? '');
  const [name, setName] = useState(editingEvent?.name ?? '');
  const [venue, setVenue] = useState(editingEvent?.venue ?? '');
  const [category, setCategory] = useState<EventCategory>(editingEvent?.category ?? 'concert');
  const [dateTimeLocal, setDateTimeLocal] = useState(
    toDateTimeLocalValue(editingEvent?.dateTime ?? defaultFuture),
  );
  const [priceRupees, setPriceRupees] = useState(
    editingEvent ? formatPaiseToRupeesInput(editingEvent.ticketPricePaise) : '',
  );
  const [totalSeats, setTotalSeats] = useState(
    editingEvent ? String(editingEvent.totalSeats) : '',
  );
  const [imageUrl, setImageUrl] = useState(editingEvent?.imageUrl ?? '');
  const [description, setDescription] = useState(editingEvent?.description ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const ticketPricePaise = parseRupeesToPaise(priceRupees);
      const parsedDate = new Date(dateTimeLocal);
      const trimmedImageUrl = imageUrl.trim();

      if (editingEvent) {
        await onUpdate(editingEvent.id, {
          eventCode,
          name,
          venue,
          category,
          description,
          dateTime: parsedDate,
          ticketPricePaise,
          imageUrl: trimmedImageUrl || CATEGORY_DEFAULT_IMAGES[category],
        });
      } else {
        const seats = Number(totalSeats);
        await onCreate({
          eventCode,
          name,
          venue,
          category,
          description,
          dateTime: parsedDate,
          ticketPricePaise,
          totalSeats: seats,
          imageUrl: trimmedImageUrl || undefined,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-event-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5 shadow-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="admin-event-modal-title" className="font-display text-xl font-bold text-slate-900">
            {editingEvent ? 'Update Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="evt-code" className="block text-sm font-medium text-slate-700 mb-1">
                Event Code
              </label>
              <input
                id="evt-code"
                type="text"
                required
                placeholder="MUM-CON-2026"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="block text-sm font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-sm font-medium text-slate-700 mb-1">
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              placeholder="Indie Horizon Tour"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="block text-sm font-medium text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              placeholder="Jio World Garden, Mumbai"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="evt-datetime" className="block text-sm font-medium text-slate-700 mb-1">
                Date & Time
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="evt-price" className="block text-sm font-medium text-slate-700 mb-1">
                Ticket Price (INR ₹)
              </label>
              <input
                id="evt-price"
                type="text"
                inputMode="decimal"
                required
                placeholder="1499.00"
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {!editingEvent && (
            <div>
              <label htmlFor="evt-seats" className="block text-sm font-medium text-slate-700 mb-1">
                Total Seats
              </label>
              <input
                id="evt-seats"
                type="number"
                min={1}
                step={1}
                required
                placeholder="100"
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <label htmlFor="evt-image" className="block text-sm font-medium text-slate-700 mb-1">
              Image URL
            </label>
            <input
              id="evt-image"
              type="text"
              placeholder="https://... or /src/assets/images/..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-xs text-slate-500 mt-1">
              Optional. Leave blank to use the default category cover image.
            </p>
          </div>

          <div>
            <label htmlFor="evt-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              placeholder="Event highlights, doors open timing, and seating info..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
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
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
            >
              {submitting ? 'Saving...' : editingEvent ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
