'use client';

import { useState, type ReactNode } from 'react';

export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const pos =
    side === 'top'
      ? 'bottom-full left-1/2 -translate-x-1/2 mb-2'
      : side === 'bottom'
        ? 'top-full left-1/2 -translate-x-1/2 mt-2'
        : side === 'left'
          ? 'right-full top-1/2 -translate-y-1/2 mr-2'
          : 'left-full top-1/2 -translate-y-1/2 ml-2';

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={[
            'absolute z-[var(--z-dropdown)] px-2 py-1 text-[var(--text-xs)] whitespace-nowrap',
            'bg-[var(--elevated)] text-[var(--text)] border border-[var(--line)] rounded-[var(--radius-sm)] shadow-[var(--shadow-sm)]',
            'pointer-events-none',
            pos,
          ].join(' ')}
        >
          {content}
        </span>
      )}
    </span>
  );
}
