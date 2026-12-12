import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { TRANSLATIONS, type Language, type TranslationCatalog } from './translations.ts';

const LANG_STORAGE_KEY = 'stagepass_lang';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: TranslationCatalog;
  translateError: (code?: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en';
  }
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore restricted storage environments
    }
  }, [lang]);

  const setLang = (next: Language) => {
    setLangState(next);
  };

  const t = TRANSLATIONS[lang];

  const translateError = (code?: string, fallback?: string) => {
    if (code && t.errors[code]) {
      return t.errors[code]!;
    }
    return fallback || t.errors.INTERNAL_ERROR || 'Request failed.';
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, translateError }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useI18n must be used within LanguageProvider.');
  }
  return ctx;
}
