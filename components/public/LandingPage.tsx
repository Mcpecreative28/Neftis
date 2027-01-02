'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { copy } from './copy';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import Reveal from './Reveal';
import { DocumentFragment, HeroWorkspace, ProviderFragment, ShowcaseFragment, ThinkingFragment } from './UiFragments';

export default function LandingPage() {
  const { locale } = useLocale();
  const t = copy[locale];
  const landing = t.landing;
  const [slide, setSlide] = useState('chat');
  const activeSlide = landing.showcase.slides.find((item) => item.id === slide) ?? landing.showcase.slides[0];

  return (
    <div className="nf-site nf-landing">
      <a className="nf-skip" href="#main">{locale === 'id' ? 'Lewati ke konten' : 'Skip to content'}</a>
      <PublicHeader />
      <main id="main">
        <section className="nf-hero">
          <div className="nf-container nf-hero-copy">
            <div className="nf-hero-right">
              <h1 className="nf-hero-title" aria-label={landing.headline.join(' ')}>
                {landing.headline.map((line, index) => (
                  <span className="nf-mask" aria-hidden="true" key={line}>
                    <span className="nf-mask-inner" style={{ animationDelay: `${index * 110}ms` }}>{line}</span>
                  </span>
                ))}
              </h1>
            </div>
            <div className="nf-hero-left">
              <p className="nf-hero-standfirst">{landing.standfirst}</p>
              <p className="nf-hero-stat-inline"><strong>{landing.statValue}</strong> {landing.statLabel}</p>
              <Link href="/ai" className="nf-button nf-button--ink nf-hero-action">{landing.cta}</Link>
            </div>
          </div>
          <div className="nf-container nf-hero-media">
            <div className="nf-hero-media-inner">
              <div className="nf-hero-stat">
                <strong>{landing.statValue}</strong>
                <span>{landing.statLabel}</span>
              </div>
              <HeroWorkspace locale={locale} />
            </div>
          </div>
        </section>

        <section className="nf-features" aria-labelledby="nf-features-title">
          <div className="nf-container">
            <h2 id="nf-features-title" className="nf-section-title">{landing.featureHeading}</h2>
            <Reveal>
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
            </Reveal>
          </div>
        </section>

        <section className="nf-showcase" aria-label={activeSlide.title}>
          <div className="nf-showcase-grid">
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
                    <h2>{item.title}</h2>
                    <p>{item.body}</p>
                  </div>
                ))}
              </div>
              <div className="nf-showcase-bottom">
                <div className="nf-showcase-actions">
                  <Link href="/ai" className="nf-button nf-button--ink">{landing.showcase.primary}</Link>
                  <Link href="/faq" className="nf-button nf-button--soft">{landing.showcase.secondary}</Link>
                </div>
                <p className="nf-caption">{landing.showcase.caption}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="nf-how" aria-labelledby="nf-how-title">
          <div className="nf-container nf-how-grid">
            <div className="nf-how-main">
              <h2 id="nf-how-title" className="nf-section-title nf-how-title">{landing.howHeading}</h2>
              <div className="nf-steps">
                {landing.steps.map((step, index) => (
                  <Reveal className="nf-step-wrap" key={step.lead}>
                    <article className="nf-step">
                      <p className="nf-step-lead">{step.lead}</p>
                      <div className="nf-call">
                        <span className="nf-call-label">{step.callLabel}</span>
                        <p className="nf-call-value">{step.callValue}</p>
                        {step.callValueTwo && <p className="nf-call-value">{step.callValueTwo}</p>}
                      </div>
                      <div className="nf-step-response">
                        {index === 0 && <ProviderFragment locale={locale} />}
                        {index === 1 && <DocumentFragment locale={locale} />}
                        {index === 2 && <ThinkingFragment locale={locale} />}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
            <aside className="nf-how-side" aria-label={locale === 'id' ? 'Angka singkat' : 'Short facts'}>
              <p>{landing.howNotes[0]}</p>
              <p>{landing.howNotes[1]}</p>
              <p>{landing.howNotes[2]}</p>
            </aside>
          </div>
        </section>

        <section className="nf-faq" aria-labelledby="nf-faq-title">
          <div className="nf-container">
            <div className="nf-faq-list">
              <div className="nf-faq-row nf-faq-row--heading">
                <h2 id="nf-faq-title">{landing.faqHeading}</h2>
              </div>
              {landing.faq.map((item) => (
                <Reveal key={item.q}>
                  <div className="nf-faq-row">
                    <h3>{item.q}</h3>
                    <p>{item.a}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Link href="/faq" className="nf-text-link">{landing.faqMore}</Link>
          </div>
        </section>

        <section className="nf-close" aria-labelledby="nf-close-title">
          <div className="nf-container nf-close-inner">
            <h2 id="nf-close-title" className="nf-close-title" aria-label={landing.closeHeadline.join(' ')}>
              {landing.closeHeadline.map((line) => (
                <span className="nf-mask" aria-hidden="true" key={line}>
                  <span className="nf-mask-inner">{line}</span>
                </span>
              ))}
            </h2>
            <div className="nf-close-bottom">
              <p>{landing.closeBody}</p>
              <Link href="/ai" className="nf-button nf-button--paper">{landing.closeButton}</Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter variant="landing" />
    </div>
  );
}
