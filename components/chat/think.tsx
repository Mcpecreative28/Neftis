'use client';

import { useState } from 'react';
import { Icon, Spinner, ThinkOrb } from './icons';
import type { T } from './i18n';
import type { Step } from './types';

/** Shows what the assistant is really doing. Every row comes from an event of the actual request. */
export function Think({ steps, think, live, elapsed, t }: { steps: Step[]; think: string; live: boolean; elapsed: number; t: T }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const failed = !live && steps.some((s) => s.kind === 'error');
  const isOpen = open ?? (live || failed);
  const cur = [...steps].reverse().find((s) => s.state === 'run') ?? steps[steps.length - 1];
  const total = live ? elapsed : steps.reduce((m, s) => Math.max(m, s.at + (s.ms ?? 0)), 0);
  const secs = (Math.max(0, total) / 1000).toFixed(1);
  const head = live ? cur?.text ?? t('working') : failed ? t('failed') : think ? t('thought', { s: secs }) : t('finished', { s: secs });
  return (
    <div className='nf-rise mb-3 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)]/60'>
      <button type='button' onClick={() => setOpen(!isOpen)} className='flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-[var(--fg)]!'>
        {live ? <ThinkOrb className='size-5 shrink-0' /> : failed ? <Icon name='x' className='size-5 shrink-0 text-[var(--acc3)]' /> : <Icon name='check' className='size-5 shrink-0 text-[var(--acc2)]' />}
        <span className={'min-w-0 flex-1 truncate ' + (live ? 'nf-shine' : failed ? 'text-[var(--acc3)]' : '')}>{head}</span>
        <span className='shrink-0 text-xs tabular-nums text-[var(--mute)]'>{secs} s</span>
        <Icon name='chevron' className={'size-4 shrink-0 text-[var(--mute)] transition ' + (isOpen ? 'rotate-180' : '')} />
      </button>
      {isOpen && (
        <div className='border-t border-[var(--line)] px-3.5 py-3'>
          <ol className='flex flex-col gap-2'>
            {steps.map((s) => (
              <li key={s.id} className='flex gap-2.5 text-[13px]'>
                <span className='mt-0.5 shrink-0'>
                  {s.state === 'run' ? <Spinner className='size-3.5 text-[var(--acc)]' /> : s.state === 'err' ? <Icon name='x' className='size-3.5 text-[var(--acc3)]' stroke={2.4} /> : <Icon name='check' className='size-3.5 text-[var(--acc2)]' stroke={2.4} />}
                </span>
                <span className='min-w-0 flex-1'>
                  <span className={s.state === 'err' ? 'text-[var(--acc3)]' : ''}>{s.text}</span>
                  {s.ms !== undefined && s.ms > 0 && <span className='ml-2 text-xs tabular-nums text-[var(--mute)]'>{s.ms < 1000 ? s.ms + ' ms' : (s.ms / 1000).toFixed(1) + ' s'}</span>}
                  {s.detail && <span className='mt-0.5 block max-h-24 overflow-auto text-xs text-[var(--mute)] [overflow-wrap:anywhere]'>{s.detail}</span>}
                </span>
              </li>
            ))}
          </ol>
          {think && <div className='mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-xl bg-[var(--panel2)] p-3 text-xs leading-relaxed text-[var(--mute)] [overflow-wrap:anywhere]'>{think}</div>}
        </div>
      )}
    </div>
  );
}
