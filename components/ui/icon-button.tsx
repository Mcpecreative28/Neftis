'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
};

const base = 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted transition duration-200 ease-[var(--easing)] hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-55 active:scale-[.98]';

/** Square action control. Requires an accessible label; never render an unlabeled icon button. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, className = '', type, ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type ?? 'button'} aria-label={label} title={label} className={[base, className].join(' ')} {...rest}>
      {children}
    </button>
  );
});
