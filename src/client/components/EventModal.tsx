import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  buildDefaultTicketTiers,
  resolveEventTicketTiers,
  rupeesToPaise,
  type CreateEventInput,
  type EventCategory,
  type EventRecord,
  type EventTicketTier,
  type UpdateEventInput,
} from '../../shared/index.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { ApiRequestError } from '../api/types.ts';
import { LoadingSpinner } from './LoadingSpinner.tsx';

function toLocalDateTimeInputValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 86_400_000);
  if (!iso) {
    date.setHours(19, 0, 0, 0);
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface TierDraft {
  id: string;
  name: string;
  priceInr: string;
  description: string;
}

function toTierDrafts(tiers: EventTicketTier[]): TierDraft[] {
  return tiers.map((t) => ({
    id: t.id,
    name: t.name,
    priceInr: String(t.pricePaise / 100),
    description: t.description ?? '',
  }));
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
  const [googleMapsUrl, setGoogleMapsUrl] = useState(initialEvent?.googleMapsUrl ?? '');
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category ?? 'concert');
  const [dateTimeLocal, setDateTimeLocal] = useState(
    toLocalDateTimeInputValue(initialEvent?.dateTimeIso),
  );
  const [priceInr, setPriceInr] = useState(
    initialEvent ? String(initialEvent.ticketPricePaise / 100) : '999',
  );
  const [tierDrafts, setTierDrafts] = useState<TierDraft[]>(() =>
    initialEvent
      ? toTierDrafts(resolveEventTicketTiers(initialEvent))
      : toTierDrafts(buildDefaultTicketTiers(99900)),
  );
  const [tiersCustomized, setTiersCustomized] = useState<boolean>(
    Boolean(initialEvent?.ticketTiers && initialEvent.ticketTiers.length > 0),
  );
  const [totalSeats, setTotalSeats] = useState(
    initialEvent ? String(initialEvent.totalSeats) : '100',
  );
  const [description, setDescription] = useState(initialEvent?.description ?? '');
  const [stageLineup, setStageLineup] = useState(initialEvent?.stageLineup ?? '');
  const [venueAbout, setVenueAbout] = useState(initialEvent?.venueAbout ?? '');
  const [imageUrl, setImageUrl] = useState(initialEvent?.imageUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleBasePriceChange(nextValue: string) {
    setPriceInr(nextValue);
    if (!tiersCustomized && nextValue !== '' && Number.isFinite(Number(nextValue))) {
      const basePaise = Math.max(0, Math.round(Number(nextValue) * 100));
      setTierDrafts(toTierDrafts(buildDefaultTicketTiers(basePaise)));
    }
  }

  function updateTierDraft(index: number, patch: Partial<TierDraft>) {
    setTiersCustomized(true);
    setTierDrafts((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  }

  function handleAddTier() {
    if (tierDrafts.length >= 6) return;
    setTiersCustomized(true);
    setTierDrafts((prev) => [
      ...prev,
      {
        id: `tier-${Date.now()}`,
        name: '',
        priceInr: priceInr || '999',
        description: '',
      },
    ]);
  }

  function handleRemoveTier(index: number) {
    if (tierDrafts.length <= 1) return;
    setTiersCustomized(true);
    setTierDrafts((prev) => prev.filter((_, idx) => idx !== index));
  }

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

      const ticketTiers: EventTicketTier[] = tierDrafts.map((draft) => ({
        id: draft.id,
        name: draft.name,
        pricePaise: rupeesToPaise(Number(draft.priceInr)),
        ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
      }));

      const minTierPaise =
        ticketTiers.length > 0
          ? Math.min(...ticketTiers.map((tier) => tier.pricePaise))
          : rupeesToPaise(Number(priceInr));

      if (isEditing && initialEvent) {
        await onSaveEdit(initialEvent.id, {
          eventCode,
          title,
          venue,
          googleMapsUrl,
          category,
          dateTimeIso: parsedDate.toISOString(),
          ticketPricePaise: minTierPaise,
          ticketTiers,
          description,
          stageLineup,
          venueAbout,
          imageUrl,
        });
      } else {
        await onSaveCreate({
          eventCode,
          title,
          venue,
          googleMapsUrl,
          category,
          dateTimeIso: parsedDate.toISOString(),
          ticketPricePaise: minTierPaise,
          ticketTiers,
          totalSeats: Number(totalSeats),
          description,
          stageLineup,
          venueAbout,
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
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-heading"
    >
      <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 my-2 sm:my-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <h2 id="event-modal-heading" className="font-display text-lg sm:text-xl font-bold text-slate-900">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div>
              <label
                htmlFor="evt-maps-url"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                {t.admin.fieldGoogleMapsUrl}
              </label>
              <input
                id="evt-maps-url"
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder={t.admin.fieldGoogleMapsPlaceholder}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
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
                onChange={(e) => handleBasePriceChange(e.target.value)}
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

          <div className="border border-slate-200 rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-3 bg-slate-50">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  {t.admin.tiersSectionHeading}
                </div>
                <p className="text-[11px] text-slate-600">{t.admin.tiersSectionHint}</p>
              </div>
              {tierDrafts.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddTier}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.admin.addTierButton}</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {tierDrafts.map((draft, index) => (
                <div
                  key={`${draft.id}-${index}`}
                  data-testid={`tier-draft-${index}`}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white border border-slate-200 rounded-lg p-2.5"
                >
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      required
                      aria-label={`Tier ${index + 1} name`}
                      placeholder={t.admin.tierNamePlaceholder}
                      value={draft.name}
                      onChange={(e) => updateTierDraft(index, { name: e.target.value })}
                      className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      aria-label={`Tier ${index + 1} ${t.admin.tierPriceLabel}`}
                      placeholder={t.admin.tierPriceLabel}
                      value={draft.priceInr}
                      onChange={(e) => updateTierDraft(index, { priceInr: e.target.value })}
                      className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      aria-label={`Tier ${index + 1} perks`}
                      placeholder={t.admin.tierDescPlaceholder}
                      value={draft.description}
                      onChange={(e) => updateTierDraft(index, { description: e.target.value })}
                      className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={tierDrafts.length <= 1}
                      aria-label={t.admin.removeTierButton}
                      onClick={() => handleRemoveTier(index)}
                      className="w-9 h-9 flex items-center justify-center rounded-md text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label
                htmlFor="evt-stage-lineup"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                {t.admin.fieldStageLineup}
              </label>
              <textarea
                id="evt-stage-lineup"
                rows={2}
                value={stageLineup}
                onChange={(e) => setStageLineup(e.target.value)}
                placeholder={t.admin.fieldStageLineupPlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="evt-venue-about"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                {t.admin.fieldVenueAbout}
              </label>
              <textarea
                id="evt-venue-about"
                rows={2}
                value={venueAbout}
                onChange={(e) => setVenueAbout(e.target.value)}
                placeholder={t.admin.fieldVenueAboutPlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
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
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg min-h-[42px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving && <LoadingSpinner size="sm" inline tone="light" />}
              <span>
                {saving ? t.admin.saving : isEditing ? t.admin.saveChanges : t.admin.publishEvent}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
