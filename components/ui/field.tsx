'use client';

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const control = 'w-full rounded-[14px] border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface)_66%,transparent)] px-3.5 text-[13px] text-[var(--text)] placeholder:text-[var(--dim)] transition duration-200 ease-[var(--easing)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none focus:ring-[3px] focus:ring-[color-mix(in_srgb,var(--accent)_15%,transparent)] disabled:cursor-not-allowed disabled:opacity-55';

function FieldShell({ id, label, hint, error, children }: { id: string; label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted">{label}</label>
      {children}
      {error ? (
        <p id={id + '-error'} role="alert" className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p id={id + '-hint'} className="text-xs text-dim">{hint}</p>
      ) : null}
    </div>
  );
}

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string };

/** Labelled text input. The label is always visible; placeholder is never the only label. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, className = '', id, ...rest }, ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error}>
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? fieldId + '-error' : hint ? fieldId + '-hint' : undefined}
        className={[control, 'h-[42px]', error ? 'border-[var(--danger)]' : '', className].filter(Boolean).join(' ')}
        {...rest}
      />
    </FieldShell>
  );
});

export type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode; error?: string };

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, hint, error, className = '', id, rows = 3, ...rest }, ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error}>
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? fieldId + '-error' : hint ? fieldId + '-hint' : undefined}
        className={[control, 'py-2', error ? 'border-danger' : '', className].filter(Boolean).join(' ')}
        {...rest}
      />
    </FieldShell>
  );
});

export type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: { value: string; label: string }[] };

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, options, className = '', id, ...rest }, ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell id={fieldId} label={label}>
      <select ref={ref} id={fieldId} className={[control, 'h-10', className].filter(Boolean).join(' ')} {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </FieldShell>
  );
});
