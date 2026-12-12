import { useI18n } from '../i18n/LanguageContext.tsx';

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center p-1 rounded-lg border shrink-0 ${
        dark
          ? 'bg-white/10 border-white/15'
          : 'bg-slate-100 border-slate-200'
      }`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
          lang === 'en'
            ? 'bg-white text-slate-900 shadow-sm'
            : dark
              ? 'text-slate-200 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        {t.languageNameEn}
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
          lang === 'hi'
            ? 'bg-white text-slate-900 shadow-sm'
            : dark
              ? 'text-slate-200 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        {t.languageNameHi}
      </button>
    </div>
  );
}
