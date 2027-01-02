'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const IMMERSIVE_CLASS = 'nf-immersive';
const MOBILE_QUERY = '(max-width: 767px)';

export default function AppRuntime() {
  const pathname = usePathname();

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  // Keep the app frame equal to the real visible viewport so the Android Chrome
  // toolbar or an on-screen keyboard never covers the composer or sidebar.
  useEffect(() => {
    const root = document.documentElement;
    if (!root) return;
    const viewport = window.visualViewport;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const height = Math.round(viewport?.height ?? window.innerHeight);
      const top = Math.round(viewport?.offsetTop ?? 0);
      root.style.setProperty('--nf-visual-height', `${height}px`);
      root.style.setProperty('--nf-visual-top', `${Math.max(0, top)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      root.style.removeProperty('--nf-visual-height');
      root.style.removeProperty('--nf-visual-top');
    };
  }, []);

  // Calm immersive mode: hide only the workspace app bars while the main pane
  // is scrolled down on a phone. Scrolling up brings them straight back. The
  // browser's own Fullscreen API stays behind the explicit fullscreen button
  // because it requires a user gesture.
  useEffect(() => {
    document.body.classList.remove(IMMERSIVE_CLASS);
    const media = window.matchMedia(MOBILE_QUERY);
    let lastY = 0;
    let scroller: Element | null = null;
    let frame = 0;
    let pendingY: number | null = null;

    const mainScroller = (target: EventTarget | null): Element | null => {
      if (!(target instanceof Element)) return null;
      if (target.closest('aside, .nf-sidebar, .nf-select-menu, .nf-menus, textarea, input, .nf-history-list')) return null;
      if (target.matches('.ws-main')) return target;
      if (target.closest('.nf-main')) {
        const overflow = window.getComputedStyle(target).overflowY;
        if (overflow === 'auto' || overflow === 'scroll') return target;
      }
      return null;
    };

    const apply = () => {
      frame = 0;
      if (pendingY === null || !media.matches) return;
      const y = pendingY;
      pendingY = null;
      const delta = y - lastY;
      if (y <= 24) {
        document.body.classList.remove(IMMERSIVE_CLASS);
      } else if (delta > 10 && y > 72) {
        document.body.classList.add(IMMERSIVE_CLASS);
      } else if (delta < -8) {
        document.body.classList.remove(IMMERSIVE_CLASS);
      }
      lastY = y;
    };

    const onScroll = (event: Event) => {
      if (!media.matches) {
        document.body.classList.remove(IMMERSIVE_CLASS);
        return;
      }
      const el = mainScroller(event.target);
      if (!el) return;
      if (el !== scroller) {
        scroller = el;
        lastY = el.scrollTop;
      }
      pendingY = el.scrollTop;
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const onFocus = (event: FocusEvent) => {
      if (!media.matches || !(event.target instanceof Element)) return;
      if (event.target.closest('.nf-topbar, .ws-appbar')) {
        document.body.classList.remove(IMMERSIVE_CLASS);
      }
    };

    const onViewportChange = () => {
      if (!media.matches) document.body.classList.remove(IMMERSIVE_CLASS);
    };

    document.addEventListener('scroll', onScroll, true);
    document.addEventListener('focusin', onFocus);
    media.addEventListener('change', onViewportChange);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('focusin', onFocus);
      media.removeEventListener('change', onViewportChange);
      document.body.classList.remove(IMMERSIVE_CLASS);
    };
  }, [pathname]);

  return null;
}
