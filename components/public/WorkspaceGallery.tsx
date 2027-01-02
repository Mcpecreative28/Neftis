'use client';

import type { PublicLocale } from './copy';
import Reveal from './Reveal';
import { ShowcaseFragment, ThinkingFragment } from './UiFragments';

type Props = {
  locale: PublicLocale;
  heading: string;
  body: string;
  caption: string;
};

export default function WorkspaceGallery({ locale, heading, body, caption }: Props) {
  return (
    <section className="nf-gallery" aria-labelledby="nf-gallery-title">
      <div className="nf-container">
        <div className="nf-gallery-head">
          <h2 id="nf-gallery-title">{heading}</h2>
          <div className="nf-gallery-intro">
            <p>{body}</p>
            <p className="nf-caption">{caption}</p>
          </div>
        </div>
        <div className="nf-gallery-grid">
          <Reveal><ShowcaseFragment slide="chat" locale={locale} /></Reveal>
          <Reveal><ShowcaseFragment slide="generate" locale={locale} /></Reveal>
          <Reveal><ShowcaseFragment slide="connect" locale={locale} /></Reveal>
          <Reveal><ThinkingFragment locale={locale} /></Reveal>
        </div>
      </div>
    </section>
  );
}
