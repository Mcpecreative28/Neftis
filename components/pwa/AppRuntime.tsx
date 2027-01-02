'use client';

import { useEffect } from 'react';

/**
 * Registers the offline service worker only. Viewport sizing and app bars stay
 * with the browser and CSS (100dvh, sticky headers) so scrolling never hides or
 * shifts content under Chrome's toolbar.
 */
export default function AppRuntime() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}
