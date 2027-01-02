'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { copy } from './copy';
import { BrandMark } from './BrandMark';

export default function PublicHeader() {
  const { locale, setPreference } = useLocale();
  const t = copy[locale].nav;
  const [open, setOpen] = useState(false);
  const nextLocale = locale === 'en' ? 'id' : 'en';
  const navLabel = locale === 'id' ? 'Navigasi utama' : 'Main navigation';

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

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
      <Link href="/ai" className="nf-nav-open" onClick={() => setOpen(false)}>{t.open}</Link>
    </>
  );

  return (
    <header className="nf-header">
      <div className="nf-container nf-header-inner">
        <Link href="/" className="nf-brand" aria-label={t.home}>
          <BrandMark className="nf-brand-mark" />
          <span>NEFTIS</span>
        </Link>
        <nav className="nf-nav" aria-label={navLabel}>{links}</nav>
        <button
          type="button"
          className="nf-menu-toggle"
          aria-expanded={open}
          aria-controls="nf-mobile-nav"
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
