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

const base = 'inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em] transition duration-200 ease-[var(--easing)] disabled:cursor-not-allowed disabled:opacity-55 active:scale-[.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_srgb,var(--accent)_22%,transparent)]';

const variantClass: Record<ButtonVariant, string> = {
  primary: 'ui-primary-action hover:brightness-105',
  ghost: 'border border-[color-mix(in_srgb,var(--line)_70%,transparent)] bg-transparent text-[var(--text)] hover:border-[var(--accent-border)] hover:bg-[color-mix(in_srgb,var(--surface-2)_75%,transparent)]',
  danger: 'border border-[var(--danger)] bg-transparent text-[var(--danger)] hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]',
};

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs',
  md: 'h-[42px] px-5 text-[13px]',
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
