'use client';

import { useLocale } from '@/components/i18n/LocaleProvider';
import { copy } from './copy';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import Reveal from './Reveal';
import WorkspaceGallery from './WorkspaceGallery';

export default function FaqPage() {
  const { locale } = useLocale();
  const t = copy[locale].faqPage;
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

        <div className="nf-faq-page">
          <div className="nf-container">
            {t.groups.map((group) => (
              <section className="nf-faq-group" key={group.id} aria-labelledby={`nf-group-${group.id}`}>
                <h2 id={`nf-group-${group.id}`} className="nf-group-title">{group.heading}</h2>
                <div className="nf-faq-list">
                  {group.items.map((item) => (
                    <Reveal key={item.q}>
                      <div className="nf-faq-row">
                        <h3>{item.q}</h3>
                        <p>{item.a}</p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <WorkspaceGallery locale={locale} heading={t.galleryHeading} body={t.galleryBody} caption={t.galleryCaption} />

        <section className="nf-contact-band" aria-labelledby="nf-faq-contact">
          <div className="nf-container nf-contact-grid">
            <h2 id="nf-faq-contact">{t.contactHeading}</h2>
            <div className="nf-contact-copy">
              <p>{t.contactBody}</p>
              <div className="nf-contact-actions">
                <a className="nf-button nf-button--paper" href={`mailto:${t.email}`}>{t.email}</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter variant="page" />
    </div>
  );
}
