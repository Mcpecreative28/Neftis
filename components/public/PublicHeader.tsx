'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import { copy } from './copy';
import { BrandMark } from './BrandMark';

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.2 14.2A8.5 8.5 0 0 1 9.8 3.8 8.5 8.5 0 1 0 20.2 14.2Z" />
    </svg>
  );
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('storage', onChange);
  return () => {
    observer.disconnect();
    window.removeEventListener('storage', onChange);
  };
}

function themeSnapshot() {
  return document.documentElement.dataset.theme === 'dark';
}

export default function PublicHeader() {
  const { locale, setPreference } = useLocale();
  const { setTheme } = useTheme();
  const t = copy[locale].nav;
  const [open, setOpen] = useState(false);
  const dark = useSyncExternalStore(subscribeTheme, themeSnapshot, () => false);
  const nextLocale = locale === 'en' ? 'id' : 'en';
  const navLabel = locale === 'id' ? 'Navigasi utama' : 'Main navigation';
  const themeLabel = locale === 'id'
    ? (dark ? 'Aktifkan tema terang' : 'Aktifkan tema gelap')
    : (dark ? 'Switch to light theme' : 'Switch to dark theme');

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggleTheme = () => {
    setTheme(dark ? 'light' : 'dark');
  };

  const links = (
    <>
      <Link href="/about" onClick={() => setOpen(false)}>{t.about}</Link>
      <Link href="/faq" onClick={() => setOpen(false)}>{t.faq}</Link>
      <button
        type="button"
        className="nf-lang-switch"
        lang={nextLocale}
        onClick={() => { setPreference(nextLocale); setOpen(false); }}
        aria-label={t.switchLabel}
      >
        {t.switchLabel}
      </button>
      <button type="button" className="nf-theme-button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
        {dark ? <SunIcon /> : <MoonIcon />}
      </button>
      <Link href="/ai" className="nf-nav-open" onClick={() => setOpen(false)}>{t.open}</Link>
    </>
  );

  return (
    <header className="nf-header">
      <div className="nf-container nf-header-inner">
        <Link href="/" className="nf-brand" aria-label={t.home}>
          <BrandMark className="nf-brand-mark" />
          <span>Neftis</span>
        </Link>
        <nav className="nf-nav" aria-label={navLabel}>{links}</nav>
        <button
          type="button"
          className="nf-menu-toggle"
          aria-expanded={open}
          aria-controls="nf-mobile-nav"
          aria-label={open ? t.close : t.menu}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t.close : t.menu}
        </button>
      </div>
      {open && (
        <nav id="nf-mobile-nav" className="nf-mobile-nav" aria-label={navLabel}>{links}</nav>
      )}
    </header>
  );
}
