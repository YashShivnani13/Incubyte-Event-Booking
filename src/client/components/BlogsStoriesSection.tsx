import { useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.tsx';

export function BlogsStoriesSection() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const selectedStory = t.blogs.stories.find((story) => story.id === selectedId) ?? null;

  return (
    <section aria-labelledby="blogs-stories-heading" className="pt-4 space-y-5">
      <div className="space-y-1">
        <h2
          id="blogs-stories-heading"
          className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
        >
          {t.blogs.heading}
        </h2>
        <p className="text-sm text-slate-600">{t.blogs.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {t.blogs.stories.map((story) => {
          const imgFailed = Boolean(failedImages[story.id]);
          return (
            <article
              key={story.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] bg-slate-900 overflow-hidden">
                  {!imgFailed ? (
                    <img
                      src={story.imageUrl}
                      alt={story.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [story.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 to-indigo-950 flex items-center justify-center text-indigo-200">
                      <BookOpen className="w-8 h-8" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-indigo-700">{story.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{story.readTime}</span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug">
                    {story.title}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {story.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(story.id)}
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 min-h-[36px] cursor-pointer"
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
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-indigo-700">{selectedStory.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedStory.readTime}</span>
              </div>
              <button
                type="button"
                aria-label={t.blogs.closeStory}
                onClick={() => setSelectedId(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <h3
                id="story-modal-title"
                className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
              >
                {selectedStory.title}
              </h3>

              <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {selectedStory.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px]"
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
