'use client';

import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { copy } from './copy';

export default function PublicFooter({ variant = 'page' }: { variant?: 'landing' | 'page' }) {
  const { locale, setPreference } = useLocale();
  const t = copy[locale].footer;
  return (
    <footer className={`nf-footer nf-footer--${variant}`}>
      <div className="nf-container">
        <div className="nf-footer-cols">
          <div className="nf-footer-col">
            <p className="nf-footer-heading">{t.contactHeading}</p>
            <a className="nf-footer-link" href="mailto:ryoga9753@gmail.com">ryoga9753@gmail.com</a>
            <p className="nf-footer-note">{t.contactNote}</p>
          </div>
          <div className="nf-footer-col">
            <p className="nf-footer-heading">{t.pagesHeading}</p>
            {t.pages.map((item) => (
              <Link key={item.href} className="nf-footer-link" href={item.href}>{item.label}</Link>
            ))}
          </div>
          <div className="nf-footer-col">
            <p className="nf-footer-heading">{t.codeHeading}</p>
            <a className="nf-footer-link" href="https://github.com/Mcpecreative28/Neftis" target="_blank" rel="noopener noreferrer">{t.codeLabel}</a>
            <p className="nf-footer-note">{t.codeNote}</p>
          </div>
          <div className="nf-footer-col">
            <p className="nf-footer-heading">{t.languageHeading}</p>
            <div className="nf-footer-langs">
              <button type="button" lang="id" aria-pressed={locale === 'id'} className={locale === 'id' ? 'is-current' : ''} onClick={() => setPreference('id')}>Bahasa Indonesia</button>
              <button type="button" lang="en" aria-pressed={locale === 'en'} className={locale === 'en' ? 'is-current' : ''} onClick={() => setPreference('en')}>English</button>
            </div>
          </div>
        </div>
        <div className="nf-footer-wordmark" aria-hidden="true">{t.giant}</div>
        <div className="nf-footer-legal">
          <span>© 2027 Neftis</span>
          <span>{t.legal}</span>
        </div>
      </div>
    </footer>
  );
}
