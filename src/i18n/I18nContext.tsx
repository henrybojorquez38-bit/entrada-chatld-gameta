import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  LanguageOption,
  TranslationKey,
  WORLD_LANGUAGES,
  resolveDictionary,
} from './translations';

interface I18nContextValue {
  lang: string;
  setLang: (code: string) => void;
  currentLanguage: LanguageOption;
  t: (key: TranslationKey) => string;
}

const STORAGE_KEY = 'chatld_locale';

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && WORLD_LANGUAGES.some((l) => l.code === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'es';
  });

  const currentLanguage = useMemo(
    () => WORLD_LANGUAGES.find((l) => l.code === lang) ?? WORLD_LANGUAGES[0],
    [lang],
  );

  const dictionary = useMemo(() => resolveDictionary(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = currentLanguage.dir ?? 'ltr';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang, currentLanguage.dir]);

  const setLang = useCallback((code: string) => {
    setLangState(code);
  }, []);

  const t = useCallback((key: TranslationKey) => dictionary[key] ?? key, [dictionary]);

  const value = useMemo(
    () => ({ lang, setLang, currentLanguage, t }),
    [lang, setLang, currentLanguage, t],
  );

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
