'use client';

import { useEffect, useRef, type ReactNode, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';

type Side = 'left' | 'right' | 'bottom';

export function Sheet({
  open,
  onClose,
  side = 'right',
  title,
  children,
  className = '',
}: {
  open: boolean;
  onClose: () => void;
  side?: Side;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const sideClass =
    side === 'left'
      ? 'left-0 top-0 h-full w-[min(100%,320px)] border-r'
      : side === 'right'
        ? 'right-0 top-0 h-full w-[min(100%,320px)] border-l'
        : 'bottom-0 left-0 right-0 max-h-[85dvh] border-t rounded-t-[var(--radius-2xl)]';

  const onBackdrop = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return createPortal(
    <div role="presentation" className="fixed inset-0 z-[var(--z-modal)]" onMouseDown={onBackdrop}>
      <div className="absolute inset-0 bg-black/40" aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={[
          'absolute bg-[var(--elevated)] text-[var(--text)] border-[var(--line)] shadow-[var(--shadow-lg)]',
          'flex flex-col overflow-hidden pt-[var(--safe-top)] pb-[var(--safe-bottom)]',
          sideClass,
          className,
        ].join(' ')}
      >
        {title && (
          <div className="flex items-center justify-between px-[var(--space-4)] py-[var(--space-3)] border-b border-[var(--line)]">
            <h2 className="text-[var(--text-md)] font-semibold">{title}</h2>
            <button type="button" onClick={onClose} className="text-[var(--muted)] hover:text-[var(--text)] p-1" aria-label="Close">
              ×
            </button>
          </div>
        )}
        <div className="flex-1 overflow-auto p-[var(--space-4)]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
