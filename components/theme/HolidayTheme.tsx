'use client';

import { useEffect, useState } from 'react';
import { HOLIDAY_STORAGE_KEY, holidayDecision } from '@/lib/holiday';

/** Fixed flake count keeps cost predictable on low-spec phones. */
const FLAKES = 26;
const SNOW_SECONDS = 12;
const RECHECK_MS = 60 * 60 * 1000;

type Flake = { left: number; drift: number; duration: number; delay: number };

function weakDevice(): boolean {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency < 4) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory < 2) return true;
  return false;
}

function makeFlakes(): Flake[] {
  return Array.from({ length: FLAKES }, (_, i) => ({
    left: ((i * 37) % 100) + (Math.random() % 1),
    drift: ((i % 5) - 2) * 18,
    duration: 9 + ((i * 13) % 8),
    delay: -((i * 7) % 12),
  }));
}

/**
 * Applies <html data-holiday="xmas"> during 1 Dec - 6 Jan unless the user turned
 * the theme off. Light snow decorates the welcome screen for a few seconds only;
 * the kill switch removes everything immediately and is remembered.
 */
export function HolidayTheme() {
  const [state, setState] = useState<'on' | 'off'>('off');
  const [snowActive, setSnowActive] = useState(false);
  const [flakes, setFlakes] = useState<Flake[]>([]);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(HOLIDAY_STORAGE_KEY);
    } catch {
      /* optional */
    }
    const apply = () => {
      const next = holidayDecision(new Date(), stored);
      setState(next);
      if (next === 'on') {
        document.documentElement.dataset.holiday = 'xmas';
      } else {
        document.documentElement.removeAttribute('data-holiday');
      }
    };
    apply();
    const timer = window.setInterval(apply, RECHECK_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (state !== 'on') return;
    if (weakDevice() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const startId = requestAnimationFrame(() => {
      setFlakes(makeFlakes());
      setSnowActive(true);
    });
    const hideId = window.setTimeout(() => setSnowActive(false), SNOW_SECONDS * 1000);
    return () => {
      cancelAnimationFrame(startId);
      window.clearTimeout(hideId);
    };
  }, [state]);

  if (state !== 'on') return null;

  const turnOff = () => {
    try {
      localStorage.setItem(HOLIDAY_STORAGE_KEY, 'off');
    } catch {
      /* optional */
    }
    document.documentElement.removeAttribute('data-holiday');
    setState('off');
    setSnowActive(false);
  };

  return (
    <>
      <div className={'holiday-snow' + (snowActive ? ' is-visible' : '')} aria-hidden="true">
        {flakes.map((flake, index) => (
          <i
            key={index}
            style={{
              left: flake.left + 'vw',
              ['--snow-drift' as string]: flake.drift + 'px',
              animationDuration: flake.duration + 's',
              animationDelay: flake.delay + 's',
            }}
          />
        ))}
      </div>
      <button type="button" className="holiday-exit" onClick={turnOff}>
        Matikan tema Natal
      </button>
    </>
  );
}
