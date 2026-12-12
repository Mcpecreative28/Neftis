'use client';

import { useEffect, useState } from 'react';

const PREFIX = 'neftis:ui-state:v1:';

export function useRememberedState<T>(key: string, initialValue: T): [T, (value: T | ((current: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const saved = sessionStorage.getItem(PREFIX + key);
      return saved === null ? initialValue : JSON.parse(saved) as T;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // The feature is best-effort; it must never block the UI.
    }
  }, [key, value]);

  return [value, setValue];
}
