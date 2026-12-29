'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { Att } from './files';

export type ComposerProps = {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  busy: boolean;
  disabled?: boolean;
  placeholder: string;
  attachments?: Att[];
  onRemoveAttachment?: (id: string) => void;
  onAttach?: (files: FileList | null) => void;
  listening?: boolean;
  onToggleMic?: () => void;
  labels: {
    send: string;
    stop: string;
    attach: string;
    dictate: string;
  };
  leading?: ReactNode;
  maxRows?: number;
};

export function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  busy,
  disabled,
  placeholder,
  attachments = [],
  onRemoveAttachment,
  onAttach,
  listening,
  onToggleMic,
  labels,
  leading,
  maxRows = 8,
}: ComposerProps) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const canSend = !busy && !disabled && (value.trim().length > 0 || attachments.length > 0);

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSubmit();
    }
  };

  const resize = () => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const line = 20;
    const max = line * maxRows + 16;
    el.style.height = Math.min(el.scrollHeight, max) + 'px';
  };

  return (
    <div className="shrink-0 border-t border-[var(--line)] bg-[var(--surface)] px-3 py-3 md:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {attachments.length > 0 && (
          <ul className="mb-2 flex flex-wrap gap-2">
            {attachments.map((a) => (
              <li
                key={a.id}
                className="flex max-w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg)] p-1.5 pr-2 text-[var(--text-xs)]"
              >
                {a.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.preview} alt="" className="size-8 rounded object-cover" />
                ) : (
                  <span className="grid size-8 place-items-center rounded bg-[var(--accent-muted)] text-[10px] font-bold text-[var(--accent)]">
                    {a.kind.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="max-w-28 truncate">{a.name}</span>
                {onRemoveAttachment && (
                  <button
                    type="button"
                    aria-label="Remove"
                    onClick={() => onRemoveAttachment(a.id)}
                    className="text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {leading}

        <div className="flex items-end gap-2 rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--bg)] p-2 shadow-[var(--shadow-sm)] focus-within:border-[var(--accent)]">
          {onAttach && (
            <>
              <input
                ref={fileRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  onAttach(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                aria-label={labels.attach}
                title={labels.attach}
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-md)] text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] disabled:opacity-40"
              >
                +
              </button>
            </>
          )}

          <textarea
            ref={taRef}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              requestAnimationFrame(resize);
            }}
            onKeyDown={onKey}
            placeholder={placeholder}
            rows={1}
            disabled={disabled}
            className="max-h-40 min-h-[36px] flex-1 resize-none bg-transparent px-1 py-2 text-[var(--text-sm)] text-[var(--text)] placeholder:text-[var(--muted)] outline-none"
          />

          {busy && onStop ? (
            <button
              type="button"
              aria-label={labels.stop}
              onClick={onStop}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-muted)]"
            >
              ■
            </button>
          ) : canSend ? (
            <button
              type="button"
              aria-label={labels.send}
              onClick={onSubmit}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
            >
              ↑
            </button>
          ) : onToggleMic ? (
            <button
              type="button"
              aria-label={labels.dictate}
              aria-pressed={!!listening}
              onClick={onToggleMic}
              className={[
                'grid size-9 shrink-0 place-items-center rounded-full border transition-colors',
                listening
                  ? 'border-red-400 text-red-500'
                  : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              ◉
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
