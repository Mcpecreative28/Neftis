'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';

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
const listeners = new Set<() => void>();

function systemLocale(): AppLocale {
  return typeof navigator !== 'undefined' && (navigator.languages?.[0] ?? navigator.language).toLowerCase().startsWith('id') ? 'id' : 'en';
}

function getLocaleSnapshot(): string {
  const saved = localStorage.getItem('nf-locale') ?? localStorage.getItem('nf-public-language');
  const preference: LocalePreference = saved === 'id' || saved === 'en' ? saved : 'system';
  const locale = preference === 'system' ? systemLocale() : preference;
  return preference + '|' + locale;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  window.addEventListener('languagechange', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', callback);
    window.removeEventListener('languagechange', callback);
  };
}

function notifyLocaleChange() {
  listeners.forEach((callback) => callback());
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getLocaleSnapshot, () => 'system|en');
  const [preference, locale] = snapshot.split('|') as [LocalePreference, AppLocale];

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setPreference = useCallback((value: LocalePreference) => {
    localStorage.setItem('nf-locale', value);
    notifyLocaleChange();
  }, []);

  const value = useMemo(() => ({ locale, preference, setPreference }), [locale, preference, setPreference]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}
