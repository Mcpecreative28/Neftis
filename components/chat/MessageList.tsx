'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Msg } from './types';
import type { T } from './i18n';
import Markdown from './Markdown';
import { Think } from './think';
import { AssistantOrb } from './icons';

const WINDOW = 48;

export type MessageListLabels = {
  copy: string;
  copied: string;
  retry: string;
  regenerate: string;
  saveMd: string;
  listen: string;
  showEarlier: string;
};

export type MessageListProps = {
  messages: Msg[];
  busy: boolean;
  err?: string;
  elapsed?: number;
  labels: MessageListLabels;
  onCopy: (text: string) => void;
  onRetry?: () => void;
  onRegen?: (index: number) => void;
  onSaveMd?: (text: string) => void;
  onSpeak?: (text: string) => void;
  speaking?: boolean;
  emptyState?: ReactNode;
  t: T;
};

function UserBubble({ m }: { m: Msg }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[min(100%,42rem)] rounded-[var(--radius-lg)] bg-[var(--accent-muted)] px-3.5 py-2.5 text-[var(--text-sm)] text-[var(--text)] [overflow-wrap:anywhere]">
        {m.prefix && (
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
            {m.prefix}
          </span>
        )}
        <div className="whitespace-pre-wrap">{m.content}</div>
        {m.files && m.files.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {m.files.map((f) => (
              <li
                key={f.id}
                className="rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--surface)] px-2 py-0.5 text-[10px] text-[var(--muted)]"
              >
                {f.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ActionBtn({
  label,
  onClick,
  active,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={[
        'rounded-[var(--radius-sm)] px-2 py-1 text-[10px] text-[var(--muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--text)]',
        active ? 'text-[var(--accent)]' : '',
      ].join(' ')}
    >
      {label}
    </button>
  );
}

function AssistantBubble({
  m,
  live,
  elapsed,
  isLast,
  err,
  busy,
  labels,
  onCopy,
  onRetry,
  onRegen,
  onSaveMd,
  onSpeak,
  speaking,
  index,
  t,
}: {
  m: Msg;
  live: boolean;
  elapsed?: number;
  isLast: boolean;
  err?: string;
  busy: boolean;
  labels: MessageListLabels;
  onCopy: (text: string) => void;
  onRetry?: () => void;
  onRegen?: (index: number) => void;
  onSaveMd?: (text: string) => void;
  onSpeak?: (text: string) => void;
  speaking?: boolean;
  index: number;
  t: T;
}) {
  return (
    <div className="flex gap-3">
      <AssistantOrb active={live} className="mt-1 size-7 shrink-0" />
      <div className="min-w-0 flex-1">
        {(m.steps?.length ?? 0) > 0 && (
          <Think steps={m.steps ?? []} think={m.think ?? ''} live={live} elapsed={elapsed ?? 0} t={t} />
        )}
        {m.content && (
          <div
            className={[
              'rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[var(--text-sm)]',
              live ? 'ring-1 ring-[var(--accent)]/30' : '',
            ].join(' ')}
          >
            <Markdown text={m.content} copyLabel={labels.copy} copiedLabel={labels.copied} />
          </div>
        )}
        {isLast && err && !busy && (
          <div className="mt-2 flex items-center gap-3 rounded-[var(--radius-md)] border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[var(--text-sm)]">
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{err}</span>
            {onRetry && (
              <button type="button" onClick={onRetry} className="shrink-0 font-semibold text-[var(--accent)]">
                {labels.retry}
              </button>
            )}
          </div>
        )}
        {!live && m.content && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <ActionBtn label={labels.copy} onClick={() => onCopy(m.content)} />
            {onSaveMd && <ActionBtn label={labels.saveMd} onClick={() => onSaveMd(m.content)} />}
            {onSpeak && <ActionBtn label={labels.listen} onClick={() => onSpeak(m.content)} active={speaking} />}
            {isLast && !busy && onRegen && (
              <ActionBtn label={labels.regenerate} onClick={() => onRegen(index)} />
            )}
            {m.stats && (
              <span className="ml-2 text-[10px] text-[var(--muted)]">
                {(m.stats.ms / 1000).toFixed(1)}s · {m.stats.via}
                {m.stats.outTok ? ` · ${m.stats.inTok}→${m.stats.outTok}` : ''}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function MessageList({
  messages,
  busy,
  err,
  elapsed,
  labels,
  onCopy,
  onRetry,
  onRegen,
  onSaveMd,
  onSpeak,
  speaking,
  emptyState,
  t,
}: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const [showAll, setShowAll] = useState(false);

  const last = messages[messages.length - 1];
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages.length, last?.content?.length, last?.steps?.length, busy]);

  const { start, slice } = useMemo(() => {
    if (showAll || messages.length <= WINDOW) return { start: 0, slice: messages };
    const start = messages.length - WINDOW;
    return { start, slice: messages.slice(start) };
  }, [messages, showAll]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-[var(--text-sm)] text-[var(--muted)]">
        {emptyState ?? null}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4 md:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {start > 0 && !showAll && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="self-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[var(--text-xs)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            {labels.showEarlier} ({start})
          </button>
        )}
        {slice.map((m, i) => {
          const index = start + i;
          const isLast = index === messages.length - 1;
          const live = isLast && busy && m.role === 'assistant';
          return (
            <div
              key={`${index}-${m.role}`}
              style={{ contentVisibility: isLast ? 'visible' : 'auto', containIntrinsicSize: '0 120px' }}
            >
              {m.role === 'user' ? (
                <UserBubble m={m} />
              ) : (
                <AssistantBubble
                  m={m}
                  live={live}
                  elapsed={elapsed}
                  isLast={isLast}
                  err={err}
                  busy={busy}
                  labels={labels}
                  onCopy={onCopy}
                  onRetry={onRetry}
                  onRegen={onRegen}
                  onSaveMd={onSaveMd}
                  onSpeak={onSpeak}
                  speaking={speaking}
                  index={index}
                  t={t}
                />
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </div>
  );
}
