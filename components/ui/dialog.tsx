'use client';

import { useEffect, useRef, type ReactNode, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';

export function Dialog({
  open,
  onClose,
  title,
  children,
  className = '',
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const onBackdrop = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
      onMouseDown={onBackdrop}
    >
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'dialog-title' : undefined}
        tabIndex={-1}
        className={[
          'fx-dialog-panel relative w-full max-w-md max-h-[min(90dvh,640px)] overflow-auto',
          'bg-[var(--elevated)] text-[var(--text)] border border-[var(--line)]',
          'rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] p-[var(--space-5)]',
          className,
        ].join(' ')}
      >
        {title && (
          <h2 id="dialog-title" className="text-[var(--text-lg)] font-semibold mb-[var(--space-3)] tracking-[var(--tracking-tight)]">
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
