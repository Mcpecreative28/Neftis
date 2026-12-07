'use client';

import { useState } from 'react';
import { Icon, Spinner, ThinkOrb } from './icons';
import type { T } from './i18n';
import type { Step } from './types';

export function Think({ steps, think, live, elapsed, t }: { steps: Step[]; think: string; live: boolean; elapsed: number; t: T }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const failed = !live && steps.some((step) => step.state === 'err');
  const isOpen = open ?? (live || failed);
  const current = [...steps].reverse().find((step) => step.state === 'run');
  const completed = steps.filter((step) => step.state === 'done').length;
  const errors = steps.filter((step) => step.state === 'err').length;
  const total = live ? elapsed : steps.reduce((max, step) => Math.max(max, step.at + (step.ms ?? 0)), 0);
  const seconds = (Math.max(0, total) / 1000).toFixed(1);
  const heading = live ? current?.text ?? t('working') : failed ? t('failed') : think ? t('thought', { s: seconds }) : t('finished', { s: seconds });

  return (
    <section className='nf-think-panel'>
      <button type='button' aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} className='nf-think-toggle'>
        <span className='nf-think-mark'>{live ? <ThinkOrb className='size-5' /> : failed ? <Icon name='alert' className='size-4' /> : <Icon name='check' className='size-4' />}</span>
        <span className='nf-think-heading'><strong>{heading}</strong><small>{completed} completed{errors ? ' · ' + errors + ' failed' : ''} · {seconds}s</small></span>
        {live && <span className='nf-think-live'><Spinner className='size-3' />LIVE</span>}
        <Icon name='chevron' className={'nf-think-chevron ' + (isOpen ? 'is-open' : '')} />
      </button>
      {isOpen && <ol className='nf-think-timeline'>{steps.map((step, index) => (
        <li key={step.id} className={'nf-think-step is-' + step.state}>
          <span className='nf-think-step-mark'>{step.state === 'run' ? <Spinner className='size-3.5' /> : step.state === 'err' ? <Icon name='x' className='size-3.5' /> : <Icon name='check' className='size-3.5' />}</span>
          <span className='nf-think-step-copy'><strong>{step.text}</strong>{step.detail && <small>{step.detail}</small>}</span>
          {step.ms !== undefined && step.ms > 0 && <time>{step.ms < 1000 ? step.ms + ' ms' : (step.ms / 1000).toFixed(1) + ' s'}</time>}
          {index < steps.length - 1 && <span className='nf-think-connector' />}
        </li>
      ))}</ol>}
    </section>
  );
}
