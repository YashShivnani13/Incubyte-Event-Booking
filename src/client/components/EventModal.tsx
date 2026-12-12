import { useState } from 'react';
import { X } from 'lucide-react';
import {
  rupeesToPaise,
  type CreateEventInput,
  type EventCategory,
  type EventRecord,
  type UpdateEventInput,
} from '../../shared/index.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { ApiRequestError } from '../api/types.ts';

function toLocalDateTimeInputValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 86_400_000);
  if (!iso) {
    date.setHours(19, 0, 0, 0);
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventModal({
  initialEvent,
  onClose,
  onSaveCreate,
  onSaveEdit,
}: {
  initialEvent: EventRecord | null;
  onClose: () => void;
  onSaveCreate: (input: CreateEventInput) => Promise<void>;
  onSaveEdit: (eventId: string, patch: UpdateEventInput) => Promise<void>;
}) {
  const { t, translateError } = useI18n();
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [title, setTitle] = useState(initialEvent?.title ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category ?? 'concert');
  const [dateTimeLocal, setDateTimeLocal] = useState(
    toLocalDateTimeInputValue(initialEvent?.dateTimeIso),
  );
  const [priceInr, setPriceInr] = useState(
    initialEvent ? String(initialEvent.ticketPricePaise / 100) : '999',
  );
  const [totalSeats, setTotalSeats] = useState(
    initialEvent ? String(initialEvent.totalSeats) : '100',
  );
  const [description, setDescription] = useState(initialEvent?.description ?? '');
  const [imageUrl, setImageUrl] = useState(initialEvent?.imageUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const parsedDate = new Date(dateTimeLocal);
      if (Number.isNaN(parsedDate.getTime())) {
        setError(translateError('DATE_INVALID'));
        setSaving(false);
        return;
      }
      const ticketPricePaise = rupeesToPaise(Number(priceInr));

      if (isEditing && initialEvent) {
        await onSaveEdit(initialEvent.id, {
          eventCode,
          title,
          venue,
          category,
          dateTimeIso: parsedDate.toISOString(),
          ticketPricePaise,
          description,
          imageUrl,
        });
      } else {
        await onSaveCreate({
          eventCode,
          title,
          venue,
          category,
          dateTimeIso: parsedDate.toISOString(),
          ticketPricePaise,
          totalSeats: Number(totalSeats),
          description,
          imageUrl,
        });
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(translateError(err.code, err.message));
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(translateError('INTERNAL_ERROR'));
      }
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-heading"
    >
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-xl p-6 space-y-5 my-8 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="event-modal-heading" className="font-display text-xl font-bold text-slate-900">
            {isEditing ? t.admin.modalEditTitle : t.admin.modalCreateTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.cancel}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-800 mb-1">
                {t.admin.fieldCode}
              </label>
              <input
                id="evt-code"
                type="text"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="MUM-2026"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="evt-category"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                {t.admin.fieldCategory}
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                <option value="concert">{t.categories.concert}</option>
                <option value="conference">{t.categories.conference}</option>
                <option value="sports">{t.categories.sports}</option>
                <option value="theatre">{t.categories.theatre}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-title" className="block text-xs font-semibold text-slate-800 mb-1">
              {t.admin.fieldTitle}
            </label>
            <input
              id="evt-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-800 mb-1">
              {t.admin.fieldVenue}
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="evt-date" className="block text-xs font-semibold text-slate-800 mb-1">
                {t.admin.fieldDate}
              </label>
              <input
                id="evt-date"
                type="datetime-local"
                required
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-800 mb-1">
                {t.admin.fieldPriceInr}
              </label>
              <input
                id="evt-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            {!isEditing && (
              <div>
                <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-800 mb-1">
                  {t.admin.fieldTotalSeats}
                </label>
                <input
                  id="evt-seats"
                  type="number"
                  min="1"
                  required
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-800 mb-1">
              {t.admin.fieldDescription}
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="evt-image" className="block text-xs font-semibold text-slate-800 mb-1">
              {t.admin.fieldImageUrl}
            </label>
            <input
              id="evt-image"
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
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

          <div className="flex items-center justify-end gap-3 pt-2">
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
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg min-h-[42px] cursor-pointer"
            >
              {saving ? t.admin.saving : isEditing ? t.admin.saveChanges : t.admin.publishEvent}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
