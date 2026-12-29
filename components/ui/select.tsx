'use client';

import { forwardRef, type SelectHTMLAttributes } from 'react';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ className = '', error, children, ...rest }, ref) {
    return (
      <select
        ref={ref}
        className={[
          'w-full h-9 px-3 text-[var(--text-base)] text-[var(--text)]',
          'bg-[var(--surface)] border rounded-[var(--radius-md)]',
          'focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'transition-colors duration-[var(--duration-fast)]',
          error ? 'border-[var(--danger)]' : 'border-[var(--line)]',
          className,
        ].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </select>
    );
  },
);
