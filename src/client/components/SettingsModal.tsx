import { useEffect, useState, type FormEvent } from 'react';
import { Globe, LogOut, UserCheck, X } from 'lucide-react';
import { ApiRequestError } from '../api/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';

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
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
          <div>
            <h2 id="settings-modal-title" className="font-display text-lg font-semibold text-slate-900">
              {t.settings.title}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">{t.settings.subtitle}</p>
          </div>
          <button
            type="button"
            aria-label={t.settings.close}
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <section className="space-y-3 pb-5 border-b border-slate-100">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                  <span>{t.settings.languageHeading}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t.settings.languageDescription}</p>
              </div>
              <LanguageSwitcher />
            </div>
          </section>

          <section className="space-y-4 pb-5 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                <span>{t.settings.profileHeading}</span>
              </h3>
              <span className="text-xs font-medium text-slate-500">
                {t.settings.roleLabel}: {user.role === 'admin' ? t.settings.roleAdmin : t.settings.roleUser}
              </span>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-3">
              <div>
                <label
                  htmlFor="settings-display-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {t.settings.displayNameLabel}
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-email"
                  className="block text-xs font-medium text-slate-700 mb-1"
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
                  className="w-full px-3.5 py-2 text-sm bg-slate-100 text-slate-500 border border-slate-200 rounded-lg cursor-not-allowed"
                />
                <p className="text-[11px] text-slate-500 mt-1">{t.settings.emailLockedHint}</p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg min-h-[40px]"
                >
                  {t.settings.close}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg min-h-[40px]"
                >
                  {saving ? t.settings.savingProfile : t.settings.saveProfile}
                </button>
              </div>
            </form>
          </section>

          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{t.settings.sessionHeading}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.settings.sessionDescription}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                void logout();
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg min-h-[40px] whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.settings.signOutButton}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
