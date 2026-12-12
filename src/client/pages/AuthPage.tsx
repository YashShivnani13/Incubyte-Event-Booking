import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Circle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { DEFAULT_CATEGORY_IMAGES } from '../../shared/types.ts';
import {
  validateDisplayName,
  validateEmail,
  validateRegistrationPassword,
} from '../../shared/validators.ts';
import { ApiRequestError } from '../api/types.ts';
import { LanguageSwitcher } from '../components/LanguageSwitcher.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

export function AuthPage() {
  const { user, authReady, login, register } = useAuth();
  const { t, translateError } = useI18n();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authReady) {
    return (
      <main className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-[1000px] h-[570px] bg-white border border-slate-200 rounded-[20px] animate-pulse" />
      </main>
    );
  }

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/events'} replace />;
  }

  function switchMode(next: 'login' | 'register') {
    if (next === mode || submitting) {
      return;
    }
    setMode(next);
    setError(null);
    setPassword('');
    setShowPassword(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const cleanEmail = validateEmail(email);
        if (!password) {
          setError(translateError('PASSWORD_REQUIRED'));
          setSubmitting(false);
          return;
        }
        const signedIn = await login(cleanEmail, password);
        navigate(signedIn.role === 'admin' ? '/admin' : '/events', { replace: true });
        return;
      }

      const cleanName = validateDisplayName(displayName);
      const cleanEmail = validateEmail(email);
      const cleanPassword = validateRegistrationPassword(password);
      const registered = await register({
        displayName: cleanName,
        email: cleanEmail,
        password: cleanPassword,
      });
      navigate(registered.role === 'admin' ? '/admin' : '/events', { replace: true });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(translateError(err.code, err.message));
      } else if (err instanceof Error && 'code' in err && typeof err.code === 'string') {
        setError(translateError(err.code, err.message));
      } else {
        setError(translateError('INTERNAL_ERROR'));
      }
      setSubmitting(false);
    }
  }

  const isLogin = mode === 'login';
  const portalMode = isLogin ? 'signin' : 'signup';
  const hasMinLength = password.length >= 6;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col">
      <header className="w-full max-w-[1064px] mx-auto px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
        <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          {t.brand}
        </span>
        <LanguageSwitcher />
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <main
          className="stagepass-portal"
          data-mode={portalMode}
          data-curtain={portalMode}
        >
          {isLogin ? (
            <section
              key="pane-signin"
              className="stagepass-pane stagepass-pane--in"
              aria-labelledby="auth-heading-signin"
            >
              <div className="space-y-5">
                <div
                  role="tablist"
                  aria-label={t.auth.heroEyebrow}
                  className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={true}
                    onClick={() => switchMode('login')}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-slate-900 shadow-sm transition-colors whitespace-nowrap"
                  >
                    {t.auth.signInTab}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={false}
                    onClick={() => switchMode('register')}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
                  >
                    {t.auth.createAccountTab}
                  </button>
                </div>

                <div className="space-y-1">
                  <h1
                    id="auth-heading-signin"
                    className="font-display text-2xl sm:text-[1.75rem] font-bold text-slate-900 tracking-tight"
                  >
                    {t.auth.signInHeading}
                  </h1>
                  <p className="text-sm text-slate-600">{t.auth.signInSubheading}</p>
                </div>

                <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.auth.emailLabel}
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder={t.auth.emailPlaceholder}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.auth.passwordLabel}
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        placeholder={t.auth.passwordPlaceholder}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-12 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="absolute right-1.5 w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-50 rounded-xl transition-all cursor-pointer"
                  >
                    {submitting ? t.auth.signingIn : t.auth.signInButton}
                  </button>
                </form>

                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-600">
                    {t.auth.needAccountPrompt}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-indigo-600 hover:text-indigo-700 underline-offset-2 hover:underline cursor-pointer"
                    >
                      {t.auth.createOneLink}
                    </button>
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">{t.auth.adminHint}</p>
                </div>
              </div>
            </section>
          ) : (
            <section
              key="pane-signup"
              className="stagepass-pane stagepass-pane--up"
              aria-labelledby="auth-heading-signup"
            >
              <div className="space-y-5">
                <div
                  role="tablist"
                  aria-label={t.auth.heroEyebrow}
                  className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={false}
                    onClick={() => switchMode('login')}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
                  >
                    {t.auth.signInTab}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={true}
                    onClick={() => switchMode('register')}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-slate-900 shadow-sm transition-colors whitespace-nowrap"
                  >
                    {t.auth.createAccountTab}
                  </button>
                </div>

                <div className="space-y-1">
                  <h1
                    id="auth-heading-signup"
                    className="font-display text-2xl sm:text-[1.75rem] font-bold text-slate-900 tracking-tight"
                  >
                    {t.auth.registerHeading}
                  </h1>
                  <p className="text-sm text-slate-600">{t.auth.registerSubheading}</p>
                </div>

                <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.auth.fullNameLabel}
                    </label>
                    <div className="relative flex items-center">
                      <User
                        className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder={t.auth.fullNamePlaceholder}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.auth.emailLabel}
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder={t.auth.emailPlaceholder}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.auth.passwordLabel}
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        placeholder={t.auth.passwordPlaceholder}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-12 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="absolute right-1.5 w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          hasMinLength ? 'text-emerald-700 font-medium' : 'text-slate-500'
                        }`}
                      >
                        {hasMinLength ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Circle className="w-3 h-3" aria-hidden="true" />
                        )}
                        {t.auth.passwordRuleLength}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          hasLetterAndNumber ? 'text-emerald-700 font-medium' : 'text-slate-500'
                        }`}
                      >
                        {hasLetterAndNumber ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Circle className="w-3 h-3" aria-hidden="true" />
                        )}
                        {t.auth.passwordRuleMix}
                      </span>
                    </div>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-50 rounded-xl transition-all cursor-pointer"
                  >
                    {submitting ? t.auth.creatingAccount : t.auth.createAccountButton}
                  </button>
                </form>

                <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  {t.auth.alreadyRegisteredPrompt}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-indigo-600 hover:text-indigo-700 underline-offset-2 hover:underline cursor-pointer"
                  >
                    {t.auth.signInLink}
                  </button>
                </p>
              </div>
            </section>
          )}

          <div className="stagepass-curtain" aria-hidden="true">
            <img
              src={DEFAULT_CATEGORY_IMAGES.concert}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-15 mix-blend-luminosity"
            />
          </div>

          {isLogin ? (
            <aside key="cp-in" className="stagepass-cp stagepass-cp--in hidden md:flex">
              <p className="text-xs font-semibold tracking-wide text-indigo-200 mb-2">
                {t.auth.heroEyebrow}
              </p>
              <h2 className="font-display text-3xl font-bold text-white leading-tight text-balance mb-3">
                {t.auth.curtainSignupTitle}
              </h2>
              <p className="text-sm text-indigo-100 leading-relaxed mb-5">
                {t.auth.curtainSignupCopy}
              </p>
              <ul className="space-y-2 text-xs text-slate-200 border-t border-white/15 pt-4 mb-6">
                <li>· {t.auth.pointBrowse}</li>
                <li>· {t.auth.pointBook}</li>
                <li>· {t.auth.pointManage}</li>
              </ul>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="group inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-semibold text-sm hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                <span>{t.auth.curtainSignupButton}</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </aside>
          ) : (
            <aside key="cp-up" className="stagepass-cp stagepass-cp--up hidden md:flex">
              <p className="text-xs font-semibold tracking-wide text-indigo-200 mb-2">
                {t.auth.heroEyebrow}
              </p>
              <h2 className="font-display text-3xl font-bold text-white leading-tight text-balance mb-3">
                {t.auth.curtainSigninTitle}
              </h2>
              <p className="text-sm text-indigo-100 leading-relaxed mb-5">
                {t.auth.curtainSigninCopy}
              </p>
              <ul className="space-y-2 text-xs text-slate-200 border-t border-white/15 pt-4 mb-6">
                <li>· {t.auth.pointBrowse}</li>
                <li>· {t.auth.pointBook}</li>
                <li>· {t.auth.pointManage}</li>
              </ul>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="group inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-semibold text-sm hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                <ArrowLeft
                  className="w-4 h-4 transition-transform group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                <span>{t.auth.curtainSigninButton}</span>
              </button>
            </aside>
          )}
        </main>
      </div>
    </div>
  );
}
