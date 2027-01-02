'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type AccentName = 'lime' | 'ocean' | 'coral' | 'violet' | 'amber' | 'teal';
export type AccentChoice = AccentName | 'auto';
export type PaletteName = 'neftis' | 'graphite' | 'ember' | 'aurora' | 'midnight';

/** Theme styles. Colours live in app/themes.css; these values only drive the previews in Settings. */
export const PALETTE_OPTIONS: { id: PaletteName; label: string; hint: { en: string; id: string }; light: string; dark: string; accent: string }[] = [
  { id: 'neftis', label: 'Neftis', hint: { en: 'Paper and deep teal. The Neftis default.', id: 'Kertas dan teal pekat. Bawaan Neftis.' }, light: '#f7f9f8', dark: '#06181b', accent: '#06525c' },
  { id: 'graphite', label: 'Graphite', hint: { en: 'Neutral paper with a deep teal accent.', id: 'Kertas netral dengan aksen teal pekat.' }, light: '#f6f7f7', dark: '#101718', accent: '#1c5a63' },
  { id: 'ember', label: 'Ember', hint: { en: 'Warm paper and rust.', id: 'Kertas hangat dan rust.' }, light: '#f8f4ee', dark: '#17110d', accent: '#9a4423' },
  { id: 'aurora', label: 'Aurora', hint: { en: 'Cool paper with a slate-teal accent.', id: 'Kertas sejuk dengan aksen slate-teal.' }, light: '#f4f7f9', dark: '#0c171e', accent: '#1f5773' },
  { id: 'midnight', label: 'Midnight', hint: { en: 'Deep teal-black, focused.', id: 'Hitam kehijauan pekat, fokus.' }, light: '#f1f6f5', dark: '#031112', accent: '#75d3c7' },
];

export const ACCENT_OPTIONS: { id: AccentName; label: string; dark: string; light: string }[] = [
  { id: 'lime', label: 'Lime', dark: '#d4f36a', light: '#66852b' },
  { id: 'ocean', label: 'Ocean', dark: '#8cc7ff', light: '#286da8' },
  { id: 'coral', label: 'Coral', dark: '#ffad99', light: '#b65340' },
  { id: 'violet', label: 'Violet', dark: '#c2b4ff', light: '#7058ac' },
  { id: 'amber', label: 'Amber', dark: '#f5cf76', light: '#96680e' },
  { id: 'teal', label: 'Teal', dark: '#83d9d2', light: '#287e76' },
];

type ThemeContextValue = {
  theme: ThemeMode;
  accent: AccentChoice;
  palette: PaletteName;
  setTheme: (value: ThemeMode) => void;
  setAccent: (value: AccentName) => void;
  setPalette: (value: PaletteName) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  accent: 'lime',
  palette: 'neftis',
  setTheme: () => {},
  setAccent: () => {},
  setPalette: () => {},
});

const THEME_KEY = 'neftis:theme:v1';
const ACCENT_KEY = 'neftis:accent:v1';
const PALETTE_KEY = 'neftis:palette:v1';
const DEFAULT_PALETTE: PaletteName = 'neftis';
const listeners = new Set<() => void>();
let themeSwitchTimer: number | null = null;

function isTheme(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function isAccent(value: string | null): value is AccentName {
  return ACCENT_OPTIONS.some((item) => item.id === value);
}

function isPalette(value: string | null): value is PaletteName {
  return PALETTE_OPTIONS.some((item) => item.id === value);
}

function getSnapshot() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const savedAccent = localStorage.getItem(ACCENT_KEY);
    const savedPalette = localStorage.getItem(PALETTE_KEY);
    return (isTheme(savedTheme) ? savedTheme : 'system') + '|' + (isAccent(savedAccent) ? savedAccent : 'auto') + '|' + (isPalette(savedPalette) ? savedPalette : DEFAULT_PALETTE);
  } catch {
    return 'system|auto|' + DEFAULT_PALETTE;
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', callback);
  };
}

function notify() {
  // Briefly enable colour transitions so switching styles fades instead of jumping.
  // A single timer prevents rapid toggles from clearing the class mid-transition.
  const root = document.documentElement;
  root.classList.add('theme-switching');
  if (themeSwitchTimer !== null) window.clearTimeout(themeSwitchTimer);
  themeSwitchTimer = window.setTimeout(() => {
    root.classList.remove('theme-switching');
    themeSwitchTimer = null;
  }, 340);
  listeners.forEach((callback) => callback());
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => 'system|auto|' + DEFAULT_PALETTE);
  const [theme, storedAccent, palette] = snapshot.split('|') as [ThemeMode, AccentChoice, PaletteName];
  // 'auto' means: use the accent that belongs to the chosen theme style.
  const accent: AccentChoice = storedAccent;

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'light' : 'dark') : theme;
      const chosen = ACCENT_OPTIONS.find((item) => item.id === storedAccent);
      root.dataset.theme = resolved;
      root.dataset.themeMode = theme;
      root.dataset.palette = palette;
      if (chosen) {
        root.style.setProperty('--accent', resolved === 'light' ? chosen.light : chosen.dark);
        root.style.setProperty('--accent-ink', resolved === 'light' ? '#ffffff' : '#171a10');
      } else {
        root.style.removeProperty('--accent');
        root.style.removeProperty('--accent-ink');
      }
    };
    apply();
    if (theme === 'system') media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, storedAccent, palette]);

  const setTheme = useCallback((value: ThemeMode) => {
    try { localStorage.setItem(THEME_KEY, value); } catch { /* optional */ }
    notify();
  }, []);

  const setAccent = useCallback((value: AccentName) => {
    try { localStorage.setItem(ACCENT_KEY, value); } catch { /* optional */ }
    notify();
  }, []);

  const setPalette = useCallback((value: PaletteName) => {
    try {
      localStorage.setItem(PALETTE_KEY, value);
      localStorage.removeItem(ACCENT_KEY); // a new style brings its own accent
    } catch { /* optional */ }
    notify();
  }, []);

  const value = useMemo(() => ({ theme, accent, palette, setTheme, setAccent, setPalette }), [theme, accent, palette, setTheme, setAccent, setPalette]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
