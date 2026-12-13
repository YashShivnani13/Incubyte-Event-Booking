import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { filterUpcomingEvents, type EventCategory, type EventRecord } from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { EventCard } from '../components/EventCard.tsx';
import { LoadingSpinner } from '../components/LoadingSpinner.tsx';
import { PlatformNumbersSection } from '../components/PlatformNumbersSection.tsx';
import { BlogsStoriesSection } from '../components/BlogsStoriesSection.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

const CATEGORIES: readonly ('all' | EventCategory)[] = [
  'all',
  'concert',
  'conference',
  'sports',
  'theatre',
];

export function EventsPage() {
  const { api } = useAuth();
  const { t, translateError } = useI18n();

  const [allEvents, setAllEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | EventCategory>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minPriceInr, setMinPriceInr] = useState('');
  const [maxPriceInr, setMaxPriceInr] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    void api
      .listEvents()
      .then((list) => {
        if (active) {
          setAllEvents(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setAllEvents([]);
          if (err instanceof ApiRequestError) {
            setLoadError(translateError(err.code, err.message));
          } else {
            setLoadError(translateError('INTERNAL_ERROR'));
          }
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [api, translateError]);

  const events = useMemo(() => {
    const minPaise =
      minPriceInr !== '' && Number.isFinite(Number(minPriceInr))
        ? Math.round(Number(minPriceInr) * 100)
        : undefined;
    const maxPaise =
      maxPriceInr !== '' && Number.isFinite(Number(maxPriceInr))
        ? Math.round(Number(maxPriceInr) * 100)
        : undefined;

    return filterUpcomingEvents(allEvents, {
      query: query || undefined,
      category,
      dateFromIso: dateFrom || undefined,
      dateToIso: dateTo || undefined,
      minPricePaise: minPaise,
      maxPricePaise: maxPaise,
    });
  }, [allEvents, query, category, dateFrom, dateTo, minPriceInr, maxPriceInr]);

  function resetFilters() {
    setQuery('');
    setCategory('all');
    setDateFrom('');
    setDateTo('');
    setMinPriceInr('');
    setMaxPriceInr('');
  }

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-10">
      <div id="upcoming-events" className="space-y-4 sm:space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.events.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">{t.events.pageSubtitle}</p>
        </div>

      <section
        aria-label={t.events.filtersToggle}
        className="bg-white border border-slate-300 rounded-xl p-3 sm:p-4 space-y-3 sm:space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 sm:gap-3">
          <div className="relative flex-1 flex items-center">
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={t.events.searchPlaceholder}
              placeholder={t.events.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-300 rounded-lg overflow-x-auto no-scrollbar sm:flex-wrap max-w-full">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] cursor-pointer ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.categories[cat]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
            className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>{t.events.filtersToggle}</span>
          </button>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-200 items-end">
            <div>
              <label htmlFor="filter-date-from" className="block text-xs font-medium text-slate-700 mb-1">
                {t.events.dateFromLabel}
              </label>
              <input
                id="filter-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div>
              <label htmlFor="filter-date-to" className="block text-xs font-medium text-slate-700 mb-1">
                {t.events.dateToLabel}
              </label>
              <input
                id="filter-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-700 mb-1">
                {t.events.minPriceLabel}
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                value={minPriceInr}
                onChange={(e) => setMinPriceInr(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-700 mb-1">
                {t.events.maxPriceLabel}
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                value={maxPriceInr}
                onChange={(e) => setMaxPriceInr(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {t.events.resetFilters}
            </button>
          </div>
        )}
      </section>

      {loading ? (
        <div
          className="bg-white border border-slate-300 rounded-xl p-10 flex items-center justify-center"
          aria-busy="true"
        >
          <LoadingSpinner size="lg" centered />
        </div>
      ) : loadError ? (
        <section
          role="alert"
          className="bg-red-50 border border-red-300 rounded-xl p-6 text-center space-y-2"
        >
          <p className="text-sm font-semibold text-red-900">{loadError}</p>
        </section>
      ) : events.length === 0 ? (
        <section className="bg-white border border-slate-300 rounded-xl p-6 sm:p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.events.emptyTitle}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.events.emptyBody}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px] cursor-pointer"
          >
            {t.events.resetFilters}
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {events.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </section>
      )}
      </div>

      <PlatformNumbersSection />
      <BlogsStoriesSection />
    </main>
  );
}
