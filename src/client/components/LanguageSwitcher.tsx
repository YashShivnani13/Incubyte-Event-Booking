import { useI18n } from '../i18n/LanguageContext.tsx';

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center p-1 rounded-lg border shrink-0 ${
        dark
          ? 'bg-slate-900 border-slate-700'
          : 'bg-white border-slate-300'
      }`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] cursor-pointer ${
          lang === 'en'
            ? dark
              ? 'bg-blue-700 text-white'
              : 'bg-slate-900 text-white'
            : dark
              ? 'text-slate-300 hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        {t.languageNameEn}
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] cursor-pointer ${
          lang === 'hi'
            ? dark
              ? 'bg-blue-700 text-white'
              : 'bg-slate-900 text-white'
            : dark
              ? 'text-slate-300 hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        {t.languageNameHi}
      </button>
    </div>
  );
}
