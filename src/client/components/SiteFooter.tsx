import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Star, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

type FooterModalType = 'how-to-buy' | 'terms' | 'privacy' | 'review' | null;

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
    if (reviewComment.trim().length < 4) {
      setReviewError(t.footer.reviewErrorEmpty);
      return;
    }
    setReviewError(null);
    setReviewSubmitted(true);
    onNotify('success', t.footer.reviewSuccessToast);
  }

  return (
    <>
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2.5">
                <svg
                  viewBox="0 0 28 28"
                  className="w-7 h-7 text-indigo-600 shrink-0"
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
                <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                  {t.brand}
                </span>
              </div>
              <p className="text-sm text-slate-600 max-w-sm leading-relaxed">{t.footer.tagline}</p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 tracking-wide">
                {t.footer.exploreHeading}
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={goToUpcomingEvents}
                    className="text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    {t.footer.eventButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={goToUpcomingEvents}
                    className="text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    {t.footer.buyTicketButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('how-to-buy')}
                    className="text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    {t.footer.howToBuyButton}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 tracking-wide">
                {t.footer.supportHeading}
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('terms')}
                    className="text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    {t.footer.termsButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('privacy')}
                    className="text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    {t.footer.privacyButton}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openReviewModal}
                    className="font-medium text-indigo-700 hover:text-indigo-900 transition-colors cursor-pointer"
                  >
                    {t.footer.writeReviewButton}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <p>{t.footer.copyright}</p>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
              <h2
                id="footer-modal-title"
                className="font-display text-lg font-bold text-slate-900"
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
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'how-to-buy' && (
              <div className="p-6 space-y-5">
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
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg min-h-[40px]"
                  >
                    {t.footer.closeModal}
                  </button>
                  <button
                    type="button"
                    onClick={goToUpcomingEvents}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg min-h-[40px]"
                  >
                    {t.footer.browseEventsNow}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'terms' && (
              <div className="p-6 space-y-5">
                <ul className="space-y-3 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                  {t.footer.termsPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px]"
                  >
                    {t.footer.closeModal}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'privacy' && (
              <div className="p-6 space-y-5">
                <ul className="space-y-3 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                  {t.footer.privacyPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px]"
                  >
                    {t.footer.closeModal}
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'review' && (
              <div className="p-6 space-y-5">
                {reviewSubmitted ? (
                  <div className="py-4 text-center space-y-3">
                    <CheckCircle2
                      className="w-10 h-10 text-emerald-600 mx-auto"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {t.footer.reviewSubmittedHeading}
                    </h3>
                    <p className="text-sm text-slate-600">{t.footer.reviewSubmittedBody}</p>
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="mt-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg min-h-[40px]"
                    >
                      {t.footer.closeModal}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <p className="text-sm text-slate-600">{t.footer.reviewSubtitle}</p>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700">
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
                                  ? 'text-amber-500 fill-amber-400'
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
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        {t.footer.reviewNameLabel}
                      </label>
                      <input
                        id="review-name"
                        type="text"
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="review-comment"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        {t.footer.reviewCommentLabel}
                      </label>
                      <textarea
                        id="review-comment"
                        rows={4}
                        placeholder={t.footer.reviewCommentPlaceholder}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                    </div>

                    {reviewError && (
                      <p
                        role="alert"
                        className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2"
                      >
                        {reviewError}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg min-h-[40px]"
                      >
                        {t.footer.closeModal}
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg min-h-[40px]"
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
