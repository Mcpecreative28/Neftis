'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { resolveImmersive } from '@/lib/ui/immersive';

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
    let lastHeight = -1;
    let lastTop = -1;
    const apply = () => {
      frame = 0;
      const rawHeight = viewport?.height ?? window.innerHeight;
      const height = Math.round(rawHeight);
      // Mobile browsers report 0 or a tiny viewport for a frame while entering
      // or leaving fullscreen. Ignore those frames instead of collapsing the app.
      if (!Number.isFinite(height) || height < 120) return;
      const rawTop = viewport?.offsetTop ?? 0;
      const top = Math.round(Number.isFinite(rawTop) ? Math.max(0, rawTop) : 0);
      if (height !== lastHeight) {
        root.style.setProperty('--nf-visual-height', `${height}px`);
        lastHeight = height;
      }
      if (top !== lastTop) {
        root.style.setProperty('--nf-visual-top', `${top}px`);
        lastTop = top;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    document.addEventListener('fullscreenchange', schedule);
    document.addEventListener('webkitfullscreenchange', schedule);
    window.addEventListener('pageshow', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      document.removeEventListener('fullscreenchange', schedule);
      document.removeEventListener('webkitfullscreenchange', schedule);
      window.removeEventListener('pageshow', schedule);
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
      const candidate = target.matches('.ws-main, .nf-conversation-scroll, .nf-settings-page, .ch-page')
        ? target
        : target.closest('.ws-main, .nf-conversation-scroll, .nf-settings-page, .ch-page');
      return candidate ?? null;
    };

    const isTyping = () => {
      const active = document.activeElement;
      return active instanceof HTMLElement && active.matches('textarea, input, [contenteditable="true"]');
    };

    const apply = () => {
      frame = 0;
      if (pendingY === null || !media.matches) return;
      const y = pendingY;
      pendingY = null;
      // Do not flicker the app bar while a field is focused (keyboard resize,
      // caret scrolling, and textarea growth can emit synthetic scroll events).
      if (isTyping()) {
        lastY = y;
        return;
      }
      const next = resolveImmersive(document.body.classList.contains(IMMERSIVE_CLASS), y, lastY);
      document.body.classList.toggle(IMMERSIVE_CLASS, next);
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

    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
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
