'use client';

import type { PointerEvent } from 'react';
import { Icon } from './icons';
import { BrandMark } from '@/components/public/BrandMark';
import type { Key, T } from './i18n';

type Idea = { icon: string; t: Key; p: Key; d: Key };

// Pointer spotlight: feeds the cursor position into --fx-x / --fx-y so the
// card's radial highlight (components/chat/prism.css) follows the pointer.
function trackSpotlight(event: PointerEvent<HTMLButtonElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--fx-x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
  el.style.setProperty('--fx-y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
}

export default function EmptyState({ t, ideas, onChoose }: {
  t: T;
  ideas: Idea[];
  onChoose: (prompt: string) => void;
}) {
  return (
    <div className='nf-welcome'>
      <div className='nf-welcome-copy'>
        <div className='nf-welcome-brand'><BrandMark className='size-5' /><span>Neftis</span></div>
        <h2 className='nf-welcome-title'>{t('ask')}</h2>
        <p>{t('welcomeHint')}</p>
      </div>
      <div className='nf-suggestion-list'>
        {ideas.map((idea, index) => (
          <button
            key={idea.t}
            type='button'
            onPointerMove={trackSpotlight}
            onClick={() => onChoose(t(idea.p))}
            className='nf-suggestion-card'
          >
            <span className='nf-suggestion-index'>{String(index + 1).padStart(2, '0')}</span>
            <span className='nf-suggestion-icon'><Icon name={idea.icon} className='size-[18px]' /></span>
            <span className='nf-suggestion-copy'><strong>{t(idea.t)}</strong><small>{t(idea.d)}</small></span>
            <Icon name='arrow-right' className='nf-suggestion-arrow' />
          </button>
        ))}
      </div>
    </div>
  );
}
