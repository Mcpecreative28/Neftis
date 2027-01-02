'use client';

import { useEffect } from 'react';

/**
 * Registers the offline service worker, and on phones lets the first deliberate
 * upward swipe inside a scrollable workspace enter native fullscreen. That is
 * the only way browsers allow a page to hide Chrome's own toolbar; the app's
 * topbar then collapses to small floating chips in polish.css, while exit,
 * menu, and quick settings stay one tap away. If the browser rejects the
 * gesture, the existing fullscreen button remains available.
 */
export default function AppRuntime() {
  useEffect(() => {
    let cleanupWorker: (() => void) | undefined;

    if ('serviceWorker' in navigator) {
      const register = () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
      };
      if (document.readyState === 'complete') register();
      else window.addEventListener('load', register, { once: true });
      cleanupWorker = () => window.removeEventListener('load', register);
    }

    type FullscreenDoc = Document & {
      webkitFullscreenEnabled?: boolean;
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    type FullscreenRoot = HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    const doc = document as FullscreenDoc;
    const root = document.documentElement as FullscreenRoot;
    const scrollSelector = '.nf-conversation-scroll, .ch-page, .nf-settings-page';
    const interactiveSelector =
      'a, button, input, textarea, select, label, [role="button"], [role="dialog"], [contenteditable="true"], .nf-sidebar, .nf-topbar, .nf-composer-dock, .nf-select-menu';

    let start: { id: number; x: number; y: number; at: number } | null = null;
    let attempted = false;

    const onTouchStart = (event: TouchEvent) => {
      if (attempted || event.touches.length !== 1) {
        start = null;
        return;
      }
      const target = event.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      if (!target.closest('.nf-main') || !target.closest(scrollSelector)) return;
      if (target.closest(interactiveSelector)) return;
      if (window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) return;
      if (!window.matchMedia('(max-width: 767px)').matches) return;
      const touch = event.touches[0];
      start = { id: touch.identifier, x: touch.clientX, y: touch.clientY, at: performance.now() };
    };

    const onTouchCancel = () => {
      start = null;
    };

    const onTouchEnd = (event: TouchEvent) => {
      const gesture = start;
      start = null;
      if (!gesture || attempted) return;
      if (document.fullscreenElement ?? doc.webkitFullscreenElement) return;
      if (!(document.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? Boolean(root.requestFullscreen ?? root.webkitRequestFullscreen))) return;
      const touch = Array.from(event.changedTouches).find((item) => item.identifier === gesture.id);
      if (!touch) return;
      const dx = touch.clientX - gesture.x;
      const dy = touch.clientY - gesture.y;
      const elapsed = performance.now() - gesture.at;
      // Finger moves up, mostly vertically, in a quick, deliberate gesture.
      if (elapsed > 1200 || dy > -52 || Math.abs(dx) > Math.abs(dy) * 0.75) return;
      attempted = true;
      try {
        if (root.requestFullscreen) {
          const result = root.requestFullscreen({ navigationUI: 'hide' });
          if (result && typeof result.catch === 'function') result.catch(() => {});
        } else {
          const result = root.webkitRequestFullscreen?.();
          if (result && typeof result.catch === 'function') result.catch(() => {});
        }
      } catch {
        /* Fullscreen stays available from the explicit button. */
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      cleanupWorker?.();
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('touchcancel', onTouchCancel);
    };
  }, []);

  return null;
}
