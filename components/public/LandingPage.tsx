'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { copy } from './copy';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import { DocumentFragment, HeroWorkspace, ProviderFragment, ShowcaseFragment, ThinkingFragment } from './UiFragments';
import { BrandMark } from './BrandMark';

export default function LandingPage() {
  const { locale } = useLocale();
  const t = copy[locale];
  const landing = t.landing;
  const [slide, setSlide] = useState('chat');
  const activeSlide = landing.showcase.slides.find((item) => item.id === slide) ?? landing.showcase.slides[0];
  const ui = locale === 'id'
    ? {
        badge: 'Ruang kerja AI pribadi di browser',
        compareIntro: 'Perbandingan jujur soal apa yang kamu butuhkan untuk mulai bekerja.',
        showcaseIntro: 'Chat, pembuatan file, dan koneksi provider memakai ruang yang sama.',
        howIntro: 'Dari API key sampai file jadi, semuanya tetap di satu percakapan.',
        faqIntro: 'Jawaban singkat sebelum kamu mulai.',
        infographic: 'Tampilan antarmuka memakai data contoh.',
      }
    : {
        badge: 'Your personal AI workspace in the browser',
        compareIntro: 'An honest comparison of what you need to get work done.',
        showcaseIntro: 'Chat, file generation, and provider connections share one space.',
        howIntro: 'From API key to finished file, everything stays in one thread.',
        faqIntro: 'Short answers before you start.',
        infographic: 'Interface previews use sample data.',
      };

  return (
    <div className="nf-site nf-landing">
      <PublicHeader />
      <main id="main" tabIndex={-1}>
        <section className="nf-hero">
          <div className="nf-container nf-hero-inner">
            <div className="nf-hero-copy">
              <span className="nf-hero-badge"><span className="nf-hero-badge-dot" aria-hidden="true" />{ui.badge}</span>
              <h1 className="nf-hero-title">
                <span>{landing.headline[0]}</span>{' '}
                <span className="nf-hero-accent">{landing.headline.slice(1).join(' ')}</span>
              </h1>
              <p className="nf-hero-standfirst">{landing.standfirst}</p>
              <div className="nf-hero-actions">
                <Link href="/ai" className="nf-button nf-button--primary">{landing.cta}<span className="nf-button-arrow" aria-hidden="true">→</span></Link>
                <Link href="/faq" className="nf-button nf-button--soft">{landing.showcase.secondary}</Link>
              </div>
              <dl className="nf-hero-facts">
                <div>
                  <dt>{landing.statLabel}</dt>
                  <dd>{landing.statValue}</dd>
                </div>
                <div>
                  <dt>{locale === 'id' ? 'mode tugas dalam 7 kelompok' : 'task modes across 7 groups'}</dt>
                  <dd>72</dd>
                </div>
                <div>
                  <dt>{locale === 'id' ? 'format dokumen dari satu prompt' : 'document formats from one prompt'}</dt>
                  <dd>15</dd>
                </div>
              </dl>
            </div>
            <div className="nf-hero-media">
              <HeroWorkspace locale={locale} />
            </div>
          </div>
        </section>

        <section className="nf-section nf-features" aria-labelledby="nf-features-title">
          <div className="nf-container">
            <div className="nf-section-head">
              <h2 id="nf-features-title" className="nf-section-title">{landing.featureHeading}</h2>
              <p>{ui.compareIntro}</p>
            </div>
            <div className="nf-table-wrap">
              <table className="nf-compare">
                <colgroup>
                  <col className="nf-col-cap" />
                  <col className="nf-col-feature" />
                  <col />
                  <col />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">{landing.featureColumns[0]}</th>
                    <th scope="col" className="nf-feature-cell">{landing.featureColumns[1]}</th>
                    <th scope="col">{landing.featureColumns[2]}</th>
                    <th scope="col">{landing.featureColumns[3]}</th>
                  </tr>
                </thead>
                <tbody>
                  {landing.features.map((row) => (
                    <tr key={row[0]}>
                      <th scope="row">{row[0]}</th>
                      <td className="nf-feature-cell" data-label={landing.featureColumns[1]}>{row[1]}</td>
                      <td data-label={landing.featureColumns[2]}>{row[2]}</td>
                      <td data-label={landing.featureColumns[3]}>{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="nf-section nf-showcase" aria-label={activeSlide.title}>
          <div className="nf-container">
            <div className="nf-section-head">
              <h2 className="nf-section-title" id="nf-showcase-title">{locale === 'id' ? 'Satu ruang kerja' : 'One workspace'}</h2>
              <p>{ui.showcaseIntro}</p>
            </div>
            <div className="nf-showcase-grid" aria-labelledby="nf-showcase-title">
              <div className="nf-showcase-media">
                <ShowcaseFragment slide={activeSlide.id} locale={locale} />
              </div>
              <div className="nf-showcase-copy">
                <div className="nf-tabs" role="tablist" aria-label={locale === 'id' ? 'Jenis pekerjaan' : 'Kind of work'}>
                  {landing.showcase.slides.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      id={`nf-tab-${item.id}`}
                      aria-selected={activeSlide.id === item.id}
                      aria-controls={`nf-panel-${item.id}`}
                      tabIndex={activeSlide.id === item.id ? 0 : -1}
                      className={activeSlide.id === item.id ? 'is-active' : ''}
                      onClick={() => setSlide(item.id)}
                      onKeyDown={(event) => {
                        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                        event.preventDefault();
                        const index = landing.showcase.slides.findIndex((entry) => entry.id === slide);
                        const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + landing.showcase.slides.length) % landing.showcase.slides.length;
                        setSlide(landing.showcase.slides[next].id);
                        document.getElementById(`nf-tab-${landing.showcase.slides[next].id}`)?.focus();
                      }}
                    >
                      {item.tab}
                    </button>
                  ))}
                </div>
                <div className="nf-showcase-panel">
                  {landing.showcase.slides.map((item) => (
                    <div
                      key={item.id}
                      id={`nf-panel-${item.id}`}
                      role="tabpanel"
                      aria-labelledby={`nf-tab-${item.id}`}
                      hidden={activeSlide.id !== item.id}
                    >
                      <h3>{item.title}</h3>
                      <p>{item.body}</p>
                    </div>
                  ))}
                </div>
                <div className="nf-showcase-bottom">
                  <div className="nf-showcase-actions">
                    <Link href="/ai" className="nf-button nf-button--primary">{landing.showcase.primary}</Link>
                    <Link href="/faq" className="nf-button nf-button--soft">{landing.showcase.secondary}</Link>
                  </div>
                  <p className="nf-caption">{landing.showcase.caption}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="nf-section nf-how" aria-labelledby="nf-how-title">
          <div className="nf-container">
            <div className="nf-section-head">
              <h2 id="nf-how-title" className="nf-section-title">{landing.howHeading}</h2>
              <p>{ui.howIntro}</p>
            </div>
            <ul className="nf-how-notes" aria-label={locale === 'id' ? 'Angka singkat' : 'Short facts'}>
              {landing.howNotes.map((note) => <li key={note}>{note}</li>)}
            </ul>
            <div className="nf-steps">
              {landing.steps.map((step, index) => (
                <article className="nf-step" key={step.lead}>
                  <div className="nf-step-copy">
                    <span className="nf-step-index">{String(index + 1).padStart(2, '0')}</span>
                    <h3 className="nf-step-lead">{step.lead}</h3>
                    <div className="nf-call">
                      <span className="nf-call-label">{step.callLabel}</span>
                      <p className="nf-call-value">{step.callValue}</p>
                      {step.callValueTwo && <p className="nf-call-value">{step.callValueTwo}</p>}
                    </div>
                  </div>
                  <div className="nf-step-response">
                    {index === 0 && <ProviderFragment locale={locale} />}
                    {index === 1 && <DocumentFragment locale={locale} />}
                    {index === 2 && <ThinkingFragment locale={locale} />}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="nf-section nf-faq" aria-labelledby="nf-faq-title">
          <div className="nf-container nf-faq-inner">
            <div className="nf-section-head">
              <h2 id="nf-faq-title" className="nf-section-title">{landing.faqHeading}</h2>
              <p>{ui.faqIntro}</p>
            </div>
            <div className="nf-faq-list">
              {landing.faq.map((item) => (
                <div className="nf-faq-row" key={item.q}>
                  <h3>{item.q}</h3>
                  <p>{item.a}</p>
                </div>
              ))}
            </div>
            <Link href="/faq" className="nf-text-link">{landing.faqMore}</Link>
          </div>
        </section>

        <section className="nf-close" aria-labelledby="nf-close-title">
          <div className="nf-container">
            <div className="nf-close-inner">
              <span className="nf-close-mark" aria-hidden="true"><BrandMark /></span>
              <h2 id="nf-close-title" className="nf-close-title">{landing.closeHeadline.join(' ')}</h2>
              <p>{landing.closeBody}</p>
              <Link href="/ai" className="nf-button nf-button--primary">{landing.closeButton}</Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter variant="landing" />
    </div>
  );
}
