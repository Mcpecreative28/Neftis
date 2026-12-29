'use client';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean; leftIcon?: ReactNode; rightIcon?: ReactNode };
const variantClass: Record<Variant, string> = {
  primary: 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] focus-visible:ring-[var(--accent)]',
  secondary: 'bg-[var(--surface)] text-[var(--text)] border border-[var(--line)] hover:bg-[var(--elevated)]',
  ghost: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--accent-muted)] hover:text-[var(--text)]',
  danger: 'bg-[var(--danger)] text-white hover:opacity-90',
  outline: 'bg-transparent text-[var(--text)] border border-[var(--line-strong)] hover:bg-[var(--surface)]',
};
const sizeClass: Record<Size, string> = {
  sm: 'h-8 px-3 text-[var(--text-sm)] gap-1.5 rounded-[var(--radius-md)]',
  md: 'h-9 px-3.5 text-[var(--text-base)] gap-2 rounded-[var(--radius-md)]',
  lg: 'h-11 px-4 text-[var(--text-md)] gap-2 rounded-[var(--radius-lg)]',
};
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, leftIcon, rightIcon, className = '', disabled, children, type = 'button', ...rest }, ref
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={['inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:opacity-50 disabled:pointer-events-none duration-[var(--duration-fast)]', variantClass[variant], sizeClass[size], className].filter(Boolean).join(' ')}
      {...rest}>
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});
