'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

type Size = 'sm' | 'md' | 'lg';
type Variant = 'ghost' | 'outline' | 'solid';

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  size?: Size;
  variant?: Variant;
  children: ReactNode;
};

const sizeClass: Record<Size, string> = {
  sm: 'size-8 rounded-[var(--radius-md)]',
  md: 'size-9 rounded-[var(--radius-md)]',
  lg: 'size-11 rounded-[var(--radius-lg)]',
};

const variantClass: Record<Variant, string> = {
  ghost: 'bg-transparent text-[var(--muted)] hover:bg-[var(--accent-muted)] hover:text-[var(--text)]',
  outline: 'bg-transparent border border-[var(--line)] text-[var(--text-secondary)] hover:bg-[var(--surface)]',
  solid: 'bg-[var(--surface)] text-[var(--text)] border border-[var(--line)] hover:bg-[var(--elevated)]',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ label, size = 'md', variant = 'ghost', className = '', children, type = 'button', ...rest }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={[
          'inline-flex items-center justify-center transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]',
          'disabled:opacity-50 disabled:pointer-events-none',
          'duration-[var(--duration-fast)] ease-[var(--ease-out)]',
          sizeClass[size],
          variantClass[variant],
          className,
        ].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </button>
    );
  },
);
