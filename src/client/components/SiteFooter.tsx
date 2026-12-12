import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Star, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

type FooterModalType = 'how-to-buy' | 'terms' | 'privacy' | 'review' | null;

interface SavedReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const REVIEWS_STORAGE_KEY = 'stagepass_reviews';

function loadSavedReviews(): SavedReview[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedReview[]) : [];
  } catch {
    return [];
  }
}

export function SiteFooter({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeModal, setActiveModal] = useState<FooterModalType>(null);
  const [rating, setRating] = useState(5);
  const [reviewerName, setReviewerName] = useState(user?.displayName || '');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [savedReviews, setSavedReviews] = useState<SavedReview[]>(() => loadSavedReviews());

  function goToUpcomingEvents() {
    setActiveModal(null);
    if (location.pathname !== '/events') {
      navigate('/events');
      window.setTimeout(() => {
        document.getElementById('upcoming-events')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('upcoming-events')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function openReviewModal() {
    setReviewerName(user?.displayName || '');
    setReviewComment('');
    setRating(5);
    setReviewError(null);
    setReviewSubmitted(false);
    setActiveModal('review');
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanComment = reviewComment.trim();
    if (cleanComment.length < 4) {
      setReviewError(t.footer.reviewErrorEmpty);
      return;
    }
    const entry: SavedReview = {
      id: `rev_${Date.now()}`,
      author: reviewerName.trim() || user?.displayName || 'Guest',
      rating,
      comment: cleanComment,
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    };
    const next = [entry, ...savedReviews].slice(0, 5);
    setSavedReviews(next);
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setReviewError(null);
    setReviewSubmitted(true);
    onNotify('success', t.footer.reviewSuccessToast);
  }

  return (
    <>
      <footer className="bg-slate-900 text-slate-200 border-t border-slate-800 mt-8 sm:mt-12">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 sm:space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-6 sm:gap-8">
            <div className="col-span-2 md:col-span-5 space-y-2.5">
              <div className="inline-flex items-center gap-2.5">
                <svg
                  viewBox="0 0 28 28"
                  className="w-7 h-7 text-blue-600 shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect width="28" height="28" rx="7" fill="currentColor" />
                  <path
                    d="M8.5 10.5h11a1 1 0 0 1 1 1v1.25a1.25 1.25 0 0 0 0 2.5v1.25a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-1.25a1.25 1.25 0 0 0 0-2.5V11.5a1 1 0 0 1 1-1Z"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12.5 10.5v7"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                    strokeDasharray="2 2"
                  />
                </svg>
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  {t.brand}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 max-w-sm leading-relaxed">
                {t.footer.tagline}
              </p>
            </div>

            <div className="col-span-1 md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-semibold text-white tracking-wide">
                {t.footer.exploreHeading}
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li>
                  <button
                    type="button"
                    onClick={goToUpcomingEvents}
                    className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.footer.eventButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={goToUpcomingEvents}
                    className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.footer.buyTicketButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('how-to-buy')}
                    className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.footer.howToBuyButton}
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-white tracking-wide">
                {t.footer.supportHeading}
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('terms')}
                    className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.footer.termsButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('privacy')}
                    className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.footer.privacyButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openReviewModal}
                    className="font-semibold text-blue-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.footer.writeReviewButton}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
            <p>{t.footer.copyright}</p>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl text-slate-900">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200">
              <h2
                id="footer-modal-title"
                className="font-display text-base sm:text-lg font-bold text-slate-900"
              >
                {activeModal === 'how-to-buy'
                  ? t.footer.howToBuyTitle
                  : activeModal === 'terms'
                    ? t.footer.termsTitle
                    : activeModal === 'privacy'
                      ? t.footer.privacyTitle
                      : t.footer.reviewTitle}
              </h2>
              <button
                type="button"
                aria-label={t.footer.closeModal}
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'how-to-buy' && (
              <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                <div className="space-y-4">
                  {t.footer.howToBuySteps.map((step) => (
                    <div key={step.title} className="space-y-1">
                      <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{step.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg min-h-[40px] cursor-pointer"
                  >
                    {t.footer.closeModal}
                  </button>
                  <button
                    type="button"
                    onClick={goToUpcomingEvents}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px] cursor-pointer"
                  >
                    {t.footer.browseEventsNow}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'terms' && (
              <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                <ul className="space-y-3 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                  {t.footer.termsPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px] cursor-pointer"
                  >
                    {t.footer.closeModal}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'privacy' && (
              <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                <ul className="space-y-3 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                  {t.footer.privacyPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px] cursor-pointer"
                  >
                    {t.footer.closeModal}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'review' && (
              <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                {reviewSubmitted ? (
                  <div className="py-4 text-center space-y-3">
                    <CheckCircle2
                      className="w-10 h-10 text-emerald-700 mx-auto"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {t.footer.reviewSubmittedHeading}
                    </h3>
                    <p className="text-sm text-slate-600">{t.footer.reviewSubmittedBody}</p>
                    {savedReviews.length > 0 && (
                      <div className="text-left border-t border-slate-200 pt-4 mt-4 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-700">
                          {t.footer.recentReviewsHeading}
                        </div>
                        {savedReviews.map((rev) => (
                          <div
                            key={rev.id}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">{rev.author}</span>
                              <span className="text-slate-500">
                                {rev.rating}/5 · {rev.createdAt}
                              </span>
                            </div>
                            <p className="text-slate-700">{rev.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="mt-2 px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px] cursor-pointer"
                    >
                      {t.footer.closeModal}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <p className="text-sm text-slate-600">{t.footer.reviewSubtitle}</p>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-800">
                        {t.footer.reviewRatingLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            aria-label={`${star} / 5`}
                            onClick={() => setRating(star)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= rating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="review-name"
                        className="block text-xs font-semibold text-slate-800 mb-1"
                      >
                        {t.footer.reviewNameLabel}
                      </label>
                      <input
                        id="review-name"
                        type="text"
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="review-comment"
                        className="block text-xs font-semibold text-slate-800 mb-1"
                      >
                        {t.footer.reviewCommentLabel}
                      </label>
                      <textarea
                        id="review-comment"
                        rows={4}
                        placeholder={t.footer.reviewCommentPlaceholder}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>

                    {reviewError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-white bg-red-600 border border-red-700 rounded-lg px-3.5 py-2"
                      >
                        {reviewError}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg min-h-[40px] cursor-pointer"
                      >
                        {t.footer.closeModal}
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px] cursor-pointer"
                      >
                        {t.footer.reviewSubmitButton}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
