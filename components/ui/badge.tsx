'use client';

import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'ok' | 'warn' | 'danger' | 'accent';

const toneClass: Record<BadgeTone, string> = {
  neutral: 'border-line bg-surface-2 text-muted',
  ok: 'border-transparent bg-cyan/15 text-cyan',
  warn: 'border-transparent bg-accent/15 text-accent',
  danger: 'border-transparent bg-danger/15 text-danger',
  accent: 'border-accent-border bg-accent-soft text-text',
};

/** Compact status label. Use real states only; never invent system status. */
export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ' + toneClass[tone]}>
      {children}
    </span>
  );
}
