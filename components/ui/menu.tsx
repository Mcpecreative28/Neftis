'use client';

import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react';

export function Menu({
  trigger,
  children,
  align = 'start',
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'end';
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex">
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div
          role="menu"
          className={[
            'absolute z-[var(--z-dropdown)] mt-1 min-w-[10rem] py-1',
            'bg-[var(--elevated)] border border-[var(--line)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)]',
            align === 'end' ? 'right-0' : 'left-0',
          ].join(' ')}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  children,
  onSelect,
  danger,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { onSelect?: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={[
        'w-full text-left px-3 py-2 text-[var(--text-sm)]',
        'hover:bg-[var(--accent-muted)] focus:bg-[var(--accent-muted)] focus:outline-none',
        danger ? 'text-[var(--danger)]' : 'text-[var(--text)]',
      ].join(' ')}
      onClick={(e) => {
        onSelect?.();
        rest.onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
