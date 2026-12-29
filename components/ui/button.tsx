'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Spinner } from '@/components/chat/icons';

export type ButtonVariant = 'primary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

const base = 'inline-flex select-none items-center justify-center gap-2 rounded-[var(--radius-control)] font-medium transition duration-200 ease-[var(--easing)] disabled:cursor-not-allowed disabled:opacity-55 active:scale-[.98]';

const variantClass: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-95',
  ghost: 'border border-line bg-surface text-text hover:bg-surface-2',
  danger: 'border border-danger bg-transparent text-danger hover:bg-danger/10',
};

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
};

/** Primary action control. Label must be a verb ("Simpan", "Tes koneksi"). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className = '', children, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[base, variantClass[variant], sizeClass[size], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {loading ? <Spinner className={size === 'sm' ? 'size-3' : 'size-3.5'} /> : null}
      {children}
    </button>
  );
});
