'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './icons';
import type { T } from './i18n';
import type { Step } from './types';

function ActivityMark() {
  return <span className='nf-think-activity' aria-hidden='true'><i /><i /><i /></span>;
}

export function Think({ steps, think, live, elapsed, t }: { steps: Step[]; think: string; live: boolean; elapsed: number; t: T }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const reasoningRef = useRef<HTMLDivElement>(null);
  const timelineId = useId();
  const reasoning = think && think !== 'available' ? think : '';
  const failed = !live && steps.some((step) => step.state === 'err');
  const isOpen = open ?? (live || failed);
  useEffect(() => {
    if (live && isOpen && reasoningRef.current) reasoningRef.current.scrollTop = reasoningRef.current.scrollHeight;
  }, [live, isOpen, open, reasoning]);
  const current = [...steps].reverse().find((step) => step.state === 'run');
  const completed = steps.filter((step) => step.state === 'done').length;
  const errors = steps.filter((step) => step.state === 'err').length;
  const total = live ? elapsed : steps.reduce((max, step) => Math.max(max, step.at + (step.ms ?? 0)), 0);
  const seconds = (Math.max(0, total) / 1000).toFixed(1);
  const heading = live ? current?.text ?? t('working') : failed ? t('failed') : t('finished', { s: seconds });
  const state = live ? 'live' : failed ? 'failed' : 'done';

  return (
    <section className='nf-think-panel' data-state={state} aria-label={t('working')}>
      <button type='button' aria-expanded={isOpen} aria-controls={timelineId} onClick={() => setOpen(!isOpen)} className='nf-think-toggle'>
        <span className={'nf-think-mark ' + (live ? 'is-live' : failed ? 'is-failed' : 'is-done')}>
          {live ? <ActivityMark /> : failed ? <Icon name='x' /> : <Icon name='check' />}
        </span>
        <span className='nf-think-heading'>
          <strong className={live ? 'nf-think-heading-live' : ''}>{heading}</strong>
          <small>{live && reasoning ? t('thought', { s: seconds }) : `${completed} ${t('completed')}${errors ? ' · ' + t('sFailedCount', { n: errors }) : ''} · ${seconds}s`}</small>
        </span>
        {live && <span className='nf-think-live' aria-label={t('working')} />}
        <Icon name='chevron' className={'nf-think-chevron ' + (isOpen ? 'is-open' : '')} />
      </button>
      <div className='nf-think-progress' aria-hidden='true'>
        {steps.map((step) => <span key={step.id} className={'is-' + step.state} />)}
        {live && !current && <span className='is-run' />}
      </div>
      {isOpen && reasoning && (
        <div className='nf-think-reasoning'>
          <div className='nf-think-reasoning-head'>
            <span className='nf-think-reasoning-label'>{t('thought', { s: seconds })}</span>
            {live && <span className='nf-think-stream' aria-hidden='true'><i /><i /><i /></span>}
          </div>
          <div ref={reasoningRef} className='nf-think-reasoning-body' tabIndex={0}>{reasoning}</div>
        </div>
      )}
      {isOpen && <ol id={timelineId} className='nf-think-timeline' aria-live='polite'>{steps.map((step, index) => (
        <li key={step.id} data-kind={step.kind} className={'nf-think-step is-' + step.state}>
          <span className='nf-think-step-mark'>
            {step.state === 'run' ? <span className='nf-think-step-pulse' /> : step.state === 'err' ? <Icon name='x' /> : <Icon name='check' />}
          </span>
          <span className='nf-think-step-copy'>
            <strong>{step.text}</strong>
            {step.detail && <small>{step.detail}</small>}
          </span>
          {step.ms !== undefined && step.ms > 0 && <time>{step.ms < 1000 ? step.ms + ' ms' : (step.ms / 1000).toFixed(1) + ' s'}</time>}
          {index < steps.length - 1 && <span className='nf-think-connector' />}
        </li>
      ))}</ol>}
    </section>
  );
}
