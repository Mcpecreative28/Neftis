'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

type SavedPosition = { windowY: number; containers: Record<string, number> };
const STORAGE_KEY = 'neftis:navigation-memory:v1';

function readPositions(): Record<string, SavedPosition> {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) as Record<string, SavedPosition> : {};
  } catch {
    return {};
  }
}

function writePosition(key: string, position: SavedPosition) {
  try {
    const all = readPositions();
    all[key] = position;
    const entries = Object.entries(all).slice(-40);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Storage can be disabled or full; navigation must still work.
  }
}

function routeKey(pathname: string) {
  return pathname + window.location.search;
}

export function NavigationMemory() {
  const pathname = usePathname();
  const activeKey = useRef<string | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

    const save = () => {
      if (!activeKey.current) return;
      const containers: Record<string, number> = {};
      document.querySelectorAll<HTMLElement>('[data-neftis-scroll-key]').forEach((element) => {
        const key = element.dataset.neftisScrollKey;
        if (key) containers[key] = element.scrollTop;
      });
      writePosition(activeKey.current, { windowY: window.scrollY, containers });
    };

    const onScroll = () => {
      if (frame.current !== null) return;
      frame.current = window.requestAnimationFrame(() => {
        frame.current = null;
        save();
      });
    };

    const onPageHide = () => save();
    const onVisibility = () => { if (document.visibilityState === 'hidden') save(); };
    const onLinkIntent = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || anchor.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      save();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    document.addEventListener('click', onLinkIntent, true);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);

    const nextKey = routeKey(pathname);
    activeKey.current = nextKey;
    const saved = readPositions()[nextKey];
    let firstFrame = 0;
    let secondFrame = 0;
    if (saved) {
      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => {
          window.scrollTo({ top: saved.windowY, left: 0, behavior: 'instant' });
          document.querySelectorAll<HTMLElement>('[data-neftis-scroll-key]').forEach((element) => {
            const key = element.dataset.neftisScrollKey;
            if (key && saved.containers[key] !== undefined) element.scrollTop = saved.containers[key];
          });
        });
      });
    }

    return () => {
      save();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('click', onLinkIntent, true);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [pathname]);

  return null;
}
