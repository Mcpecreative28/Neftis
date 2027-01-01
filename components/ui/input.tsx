'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { error?: boolean };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ className = '', error, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={[
          'w-full h-[42px] px-3.5 text-[13px] text-[var(--text)]',
          'bg-[color-mix(in_srgb,var(--surface)_66%,transparent)] border border-[var(--line-soft)] rounded-[14px]',
          'placeholder:text-[var(--muted)]',
          'focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:ring-[3px] focus:ring-[color-mix(in_srgb,var(--accent)_15%,transparent)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'transition-colors duration-[var(--duration-fast)]',
          error ? 'border-[var(--danger)]' : '',
          className,
        ].filter(Boolean).join(' ')}
        {...rest}
      />
    );
  },
);
