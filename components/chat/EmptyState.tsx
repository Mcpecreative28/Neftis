'use client';

import { Logo, Icon } from './icons';
import type { Key, T } from './i18n';

type Idea = { icon: string; t: Key; p: Key; d: Key };

export default function EmptyState({ t, ideas, onChoose }: {
  t: T;
  ideas: Idea[];
  onChoose: (prompt: string) => void;
}) {
  return (
    <div className='nf-welcome mx-auto flex max-w-3xl flex-col items-stretch gap-7 pt-[9vh] text-left'>
      <div className='nf-welcome-copy'>
        <div className='nf-welcome-kicker'><Logo className='size-5' />NEFTIS / AI WORKSPACE</div>
        <h2 className='nf-welcome-title'>{t('ask')}</h2>
        <p>{t('welcomeHint')}</p>
      </div>
      <div className='nf-suggestion-list'>
        {ideas.map((idea, index) => (
          <button key={idea.t} onClick={() => onChoose(t(idea.p))} className='nf-suggestion-card group'>
            <span className='nf-suggestion-index'>{String(index + 1).padStart(2, '0')}</span>
            <span className='nf-suggestion-icon'><Icon name={idea.icon} className='size-[17px]' /></span>
            <span className='nf-suggestion-copy'><strong>{t(idea.t)}</strong><small>{t(idea.d)}</small></span>
            <Icon name='arrow-right' className='nf-suggestion-arrow' />
          </button>
        ))}
      </div>
    </div>
  );
}
