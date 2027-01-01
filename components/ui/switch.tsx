'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
};

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  function Switch({ checked, onCheckedChange, label, className = '', disabled, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={[
          'relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full border transition-colors',
          'transition-colors duration-[var(--duration-fast)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          checked ? 'border-transparent bg-[var(--accent)]' : 'border-[color-mix(in_srgb,var(--line)_70%,transparent)] bg-[color-mix(in_srgb,var(--surface-2)_80%,transparent)]',
          className,
        ].filter(Boolean).join(' ')}
        {...rest}
      >
        <span
          className={[
            'pointer-events-none block size-4 rounded-full bg-white shadow-sm',
            'transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)]',
            checked ? 'translate-x-[21px]' : 'translate-x-[3px]',
          ].join(' ')}
        />
      </button>
    );
  },
);
