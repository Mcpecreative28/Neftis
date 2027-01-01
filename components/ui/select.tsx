'use client';

import { forwardRef, type SelectHTMLAttributes } from 'react';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ className = '', error, children, ...rest }, ref) {
    return (
      <select
        ref={ref}
        className={[
          'ui-select w-full h-[42px] px-3.5 text-[13px] text-[var(--text)]',
          'bg-[color-mix(in_srgb,var(--surface)_66%,transparent)] border border-[var(--line-soft)] rounded-[14px]',
          'focus:outline-none focus:border-[var(--accent)] focus:ring-[3px] focus:ring-[color-mix(in_srgb,var(--accent)_15%,transparent)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'transition-colors duration-[var(--duration-fast)]',
          error ? 'border-[var(--danger)]' : '',
          className,
        ].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </select>
    );
  },
);
