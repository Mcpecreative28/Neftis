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
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LocalePreference>('system');
  const [locale, setLocale] = useState<AppLocale>('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('nf-locale') ?? localStorage.getItem('nf-public-language');
    const next = saved === 'id' || saved === 'en' ? saved : 'system';
    setPreferenceState(next);
    setLocale(next === 'system' ? systemLocale() : next);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale === 'id' ? 'id' : 'en';
  }, [locale, ready]);

  useEffect(() => {
    if (!ready || preference !== 'system') return;
    const update = () => setLocale(systemLocale());
    window.addEventListener('languagechange', update);
    return () => window.removeEventListener('languagechange', update);
  }, [preference, ready]);

  const setPreference = useCallback((value: LocalePreference) => {
    setPreferenceState(value);
    localStorage.setItem('nf-locale', value);
    setLocale(value === 'system' ? systemLocale() : value);
  }, []);

  const value = useMemo(() => ({ locale, preference, setPreference }), [locale, preference, setPreference]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}
