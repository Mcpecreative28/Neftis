'use client';

import { useEffect, useId, useRef, type ReactNode, type MouseEvent } from 'react';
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
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusable.length === 0) { e.preventDefault(); panel.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const firstFocusable = panelRef.current?.querySelector<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled])');
    (firstFocusable ?? panelRef.current)?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus();
    };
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
    <div role="presentation" className="fixed inset-0 z-[1000]" onMouseDown={onBackdrop}>
      <div className="absolute inset-0 bg-black/40" aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Panel'}
        tabIndex={-1}
        className={[
          'absolute bg-[var(--elevated,var(--surface))] text-[var(--text)] border-[var(--line)] shadow-[var(--shadow-lg)]',
          'flex flex-col overflow-hidden pt-[var(--safe-top)] pb-[var(--safe-bottom)]',
          sideClass,
          className,
        ].join(' ')}
      >
        {title && (
          <div className="flex items-center justify-between px-[var(--space-4)] py-[var(--space-3)] border-b border-[var(--line)]">
            <h2 id={titleId} className="text-[15px] font-semibold">{title}</h2>
            <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]" aria-label="Tutup panel">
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
