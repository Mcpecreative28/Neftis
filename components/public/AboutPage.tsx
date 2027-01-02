'use client';

import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { copy } from './copy';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import Reveal from './Reveal';
import WorkspaceGallery from './WorkspaceGallery';

export default function AboutPage() {
  const { locale } = useLocale();
  const t = copy[locale].about;
  const skip = locale === 'id' ? 'Lewati ke konten' : 'Skip to content';

  return (
    <div className="nf-site nf-page">
      <a className="nf-skip" href="#main">{skip}</a>
      <PublicHeader />
      <main id="main">
        <section className="nf-page-hero">
          <div className="nf-container nf-page-hero-grid">
            <div className="nf-page-hero-main">
              <h1 className="nf-page-title">{t.headline}</h1>
            </div>
            <div className="nf-page-hero-side">
              <p className="nf-page-standfirst">{t.standfirst}</p>
            </div>
          </div>
        </section>

        <section className="nf-about-body" aria-label={t.headline}>
          <div className="nf-container">
            {t.sections.map((section) => (
              <Reveal key={section.heading}>
                <div className="nf-prose-grid">
                  <h2>{section.heading}</h2>
                  <div className="nf-prose-copy">
                    {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </div>
                </div>
              </Reveal>
            ))}

            <div className="nf-about-stack">
              <h2 className="nf-section-title">{t.stackHeading}</h2>
              <dl className="nf-stack">
                {t.stackRows.map(([name, text]) => (
                  <Reveal key={name}>
                    <div className="nf-stack-row">
                      <dt>{name}</dt>
                      <dd>{text}</dd>
                    </div>
                  </Reveal>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <WorkspaceGallery locale={locale} heading={t.galleryHeading} body={t.galleryBody} caption={t.galleryCaption} />

        <section className="nf-about-body" aria-label={t.securityHeading}>
          <div className="nf-container">
            <Reveal>
              <div className="nf-prose-grid nf-security-block">
                <h2>{t.securityHeading}</h2>
                <div className="nf-prose-copy">
                  {t.securityParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  <p><a className="nf-text-link" href="/.well-known/security.txt">security.txt</a></p>
                </div>
              </div>
            </Reveal>

            <div className="nf-repo-note">
              <p>{t.repoBody}</p>
              <a className="nf-text-link" href="https://github.com/Mcpecreative28/Neftis" target="_blank" rel="noopener noreferrer">Mcpecreative28/Neftis</a>
              <p className="nf-caption">{t.repoNote}</p>
            </div>
          </div>
        </section>

        <section className="nf-contact-band" aria-labelledby="nf-about-contact">
          <div className="nf-container nf-contact-grid">
            <h2 id="nf-about-contact">{t.contactHeading}</h2>
            <div className="nf-contact-copy">
              <p>{t.contactBody}</p>
              <div className="nf-contact-actions">
                <a className="nf-button nf-button--paper" href={`mailto:${t.email}`}>{t.email}</a>
                <Link className="nf-text-link nf-link-on-dark" href="/faq">{t.faqLink}</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter variant="page" />
    </div>
  );
}
