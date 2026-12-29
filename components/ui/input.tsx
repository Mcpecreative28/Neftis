'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { error?: boolean };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ className = '', error, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={[
          'w-full h-9 px-3 text-[var(--text-base)] text-[var(--text)]',
          'bg-[var(--surface)] border rounded-[var(--radius-md)]',
          'placeholder:text-[var(--muted)]',
          'focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'transition-colors duration-[var(--duration-fast)]',
          error ? 'border-[var(--danger)]' : 'border-[var(--line)]',
          className,
        ].filter(Boolean).join(' ')}
        {...rest}
      />
    );
  },
);
