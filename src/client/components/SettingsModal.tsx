import { useEffect, useState, type FormEvent } from 'react';
import { Globe, LogOut, UserCheck, X } from 'lucide-react';
import { ApiRequestError } from '../api/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';
import { LoadingSpinner } from './LoadingSpinner.tsx';

export function SettingsModal({
  open,
  onClose,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  onNotify?: (type: 'success' | 'error', text: string) => void;
}) {
  const { user, updateProfile, logout } = useAuth();
  const { t, translateError } = useI18n();

  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && user) {
      setDisplayName(user.displayName);
      setError(null);
    }
  }, [open, user]);

  if (!open || !user) {
    return null;
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateProfile({ displayName });
      onNotify?.('success', t.settings.profileSavedToast);
      onClose();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(translateError(err.code, err.message));
      } else {
        setError(translateError('INTERNAL_ERROR'));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-200">
          <h2 id="settings-modal-title" className="font-display text-base sm:text-lg font-bold text-slate-900">
            {t.settings.title}
          </h2>
          <button
            type="button"
            aria-label={t.settings.close}
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
          <section className="space-y-3 pb-4 sm:pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>{t.settings.languageHeading}</span>
              </h3>
              <LanguageSwitcher />
            </div>
          </section>

          <section className="space-y-4 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>{t.settings.profileHeading}</span>
              </h3>
              <span className="text-xs font-semibold text-slate-700">
                {t.settings.roleLabel}: {user.role === 'admin' ? t.settings.roleAdmin : t.settings.roleUser}
              </span>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-3">
              <div>
                <label
                  htmlFor="settings-display-name"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  {t.settings.displayNameLabel}
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-email"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  {t.settings.emailLabel}
                </label>
                <input
                  id="settings-email"
                  type="email"
                  value={user.email}
                  readOnly
                  disabled
                  aria-readonly="true"
                  className="w-full px-3.5 py-2 text-sm bg-slate-200 text-slate-700 border border-slate-300 rounded-lg cursor-not-allowed"
                />
                <p className="text-[11px] text-slate-600 mt-1">{t.settings.emailLockedHint}</p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-white bg-red-600 border border-red-700 rounded-lg px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg min-h-[40px] cursor-pointer"
                >
                  {t.settings.close}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg min-h-[40px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {saving && <LoadingSpinner size="sm" inline tone="light" />}
                  <span>{saving ? t.settings.savingProfile : t.settings.saveProfile}</span>
                </button>
              </div>
            </form>
          </section>

          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">{t.settings.sessionHeading}</h3>
            <button
              type="button"
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                try {
                  await logout();
                  onClose();
                } finally {
                  setSigningOut(false);
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingOut ? (
                <LoadingSpinner size="sm" inline tone="light" />
              ) : (
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{t.settings.signOutButton}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
