import { useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.tsx';

export function BlogsStoriesSection() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const selectedStory = t.blogs.stories.find((story) => story.id === selectedId) ?? null;

  return (
    <section aria-labelledby="blogs-stories-heading" className="pt-2 sm:pt-4 space-y-4 sm:space-y-5">
      <div className="space-y-1">
        <h2
          id="blogs-stories-heading"
          className="font-display text-lg sm:text-2xl font-bold text-slate-900 tracking-tight"
        >
          {t.blogs.heading}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">{t.blogs.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {t.blogs.stories.map((story) => {
          const imgFailed = Boolean(failedImages[story.id]);
          return (
            <article
              key={story.id}
              className="bg-white border border-slate-300 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] bg-slate-900 overflow-hidden">
                  {story.imageUrl && !imgFailed ? (
                    <img
                      src={story.imageUrl}
                      alt={story.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [story.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : !story.imageUrl ? (
                    <svg
                      viewBox="0 0 400 250"
                      className="w-full h-full bg-slate-900"
                      role="img"
                      aria-label={story.title}
                    >
                      <rect width="400" height="250" fill="#0F172A" />
                      <rect x="28" y="28" width="344" height="194" rx="10" fill="#1E293B" stroke="#334155" />
                      <text x="46" y="56" fill="#94A3B8" fontSize="11" fontWeight="600">
                        SUMMIT DAY TRACK PLANNER
                      </text>
                      <rect x="46" y="72" width="144" height="58" rx="6" fill="#1D4ED8" />
                      <text x="58" y="96" fill="#FFFFFF" fontSize="12" fontWeight="700">
                        10:00 AM · Track A
                      </text>
                      <text x="58" y="114" fill="#CBD5E1" fontSize="10">
                        Storage Internals
                      </text>
                      <rect x="206" y="72" width="148" height="58" rx="6" fill="#0F172A" stroke="#475569" />
                      <text x="218" y="96" fill="#E2E8F0" fontSize="12" fontWeight="700">
                        11:30 AM · Hall Q&amp;A
                      </text>
                      <text x="218" y="114" fill="#94A3B8" fontSize="10">
                        Production Incidents
                      </text>
                      <rect x="46" y="146" width="308" height="56" rx="6" fill="#0F172A" stroke="#475569" />
                      <text x="58" y="170" fill="#E2E8F0" fontSize="12" fontWeight="700">
                        02:30 PM · Parallel Breakouts &amp; Coffee
                      </text>
                      <text x="58" y="188" fill="#94A3B8" fontSize="10">
                        Pick two morning talks; swap notes at afternoon break
                      </text>
                    </svg>
                  ) : (
                    <div className="w-full h-full bg-slate-900 flex items-center justify-center text-blue-500">
                      <BookOpen className="w-8 h-8" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="p-3.5 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-blue-700">{story.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{story.readTime}</span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug">
                    {story.title}
                  </h3>

                  <p className="text-xs font-medium text-slate-500">
                    {story.author} · {story.publishedDate}
                  </p>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {story.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-3.5 pb-3.5 pt-1 sm:px-5 sm:pb-5 sm:pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(story.id)}
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 min-h-[36px] cursor-pointer"
                >
                  <span>{t.blogs.readStory}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-blue-700">{selectedStory.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedStory.readTime}</span>
              </div>
              <button
                type="button"
                aria-label={t.blogs.closeStory}
                onClick={() => setSelectedId(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <h3
                  id="story-modal-title"
                  className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
                >
                  {selectedStory.title}
                </h3>
                <p className="text-xs font-medium text-slate-500">
                  {selectedStory.author} · {selectedStory.publishedDate}
                </p>
              </div>

              <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {selectedStory.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px] cursor-pointer"
                >
                  {t.blogs.closeStory}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
