'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppLocale = 'id' | 'en';
export type LocalePreference = 'system' | AppLocale;

type LocaleContextValue = {
  locale: AppLocale;
  preference: LocalePreference;
  setPreference: (value: LocalePreference) => void;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  preference: 'system',
  setPreference: () => {},
});

function systemLocale(): AppLocale {
  if (typeof navigator === 'undefined') return 'en';
  const language = (navigator.languages?.[0] ?? navigator.language ?? '').toLowerCase();
  return language.startsWith('id') ? 'id' : 'en';
}

function readSavedPreference(): LocalePreference {
  try {
    const saved = localStorage.getItem('nf-locale') ?? localStorage.getItem('nf-public-language');
    return saved === 'id' || saved === 'en' ? saved : 'system';
  } catch {
    return 'system';
  }
}

function persistPreference(value: LocalePreference) {
  try {
    localStorage.setItem('nf-locale', value);
  } catch {
    /* private mode or disabled storage */
  }
  try {
    localStorage.setItem('nf-public-language', value);
  } catch {
    /* optional legacy key */
  }
  if (value === 'id' || value === 'en') {
    document.cookie = `nf-locale=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } else {
    document.cookie = 'nf-locale=; Path=/; Max-Age=0; SameSite=Lax';
  }
}

export function LocaleProvider({
  children,
  initialLocale = 'en',
  initialPreference = 'system',
}: {
  children: ReactNode;
  initialLocale?: AppLocale;
  initialPreference?: LocalePreference;
}) {
  const [preference, setPreferenceState] = useState<LocalePreference>(initialPreference);
  const [locale, setLocale] = useState<AppLocale>(initialLocale);

  useEffect(() => {
    const apply = () => {
      const nextPreference = readSavedPreference();
      const nextLocale = nextPreference === 'system' ? systemLocale() : nextPreference;
      setPreferenceState(nextPreference);
      setLocale(nextLocale);
    };
    apply();
    window.addEventListener('storage', apply);
    window.addEventListener('languagechange', apply);
    return () => {
      window.removeEventListener('storage', apply);
      window.removeEventListener('languagechange', apply);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setPreference = useCallback((value: LocalePreference) => {
    persistPreference(value);
    const nextLocale = value === 'system' ? systemLocale() : value;
    setPreferenceState(value);
    setLocale(nextLocale);
  }, []);

  const value = useMemo(() => ({ locale, preference, setPreference }), [locale, preference, setPreference]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}
