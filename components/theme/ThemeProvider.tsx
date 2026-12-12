'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type AccentName = 'lime' | 'ocean' | 'coral' | 'violet' | 'amber' | 'teal';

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
  accent: AccentName;
  setTheme: (value: ThemeMode) => void;
  setAccent: (value: AccentName) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system',
  accent: 'lime',
  setTheme: () => {},
  setAccent: () => {},
});

const THEME_KEY = 'neftis:theme:v1';
const ACCENT_KEY = 'neftis:accent:v1';

function isTheme(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function isAccent(value: string | null): value is AccentName {
  return ACCENT_OPTIONS.some((item) => item.id === value);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('system');
  const [accent, setAccentState] = useState<AccentName>('lime');

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      const savedAccent = localStorage.getItem(ACCENT_KEY);
      if (isTheme(savedTheme)) setThemeState(savedTheme);
      if (isAccent(savedAccent)) setAccentState(savedAccent);
    } catch {
      // Theme preferences are optional; the default palette remains usable.
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'light' : 'dark') : theme;
      const palette = ACCENT_OPTIONS.find((item) => item.id === accent) ?? ACCENT_OPTIONS[0];
      root.dataset.theme = resolved;
      root.dataset.themeMode = theme;
      root.style.setProperty('--accent', resolved === 'light' ? palette.light : palette.dark);
      root.style.setProperty('--accent-ink', resolved === 'light' ? '#ffffff' : '#171a10');
    };
    apply();
    if (theme === 'system') media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, accent]);

  const setTheme = useCallback((value: ThemeMode) => {
    setThemeState(value);
    try { localStorage.setItem(THEME_KEY, value); } catch { /* optional */ }
  }, []);

  const setAccent = useCallback((value: AccentName) => {
    setAccentState(value);
    try { localStorage.setItem(ACCENT_KEY, value); } catch { /* optional */ }
  }, []);

  const value = useMemo(() => ({ theme, accent, setTheme, setAccent }), [theme, accent, setTheme, setAccent]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
