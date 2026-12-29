'use client';

import type { Chat } from './types';

export type ChatHistoryProps = {
  chats: Chat[];
  activeId: string | null;
  search: string;
  onSearch: (q: string) => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
  labels: {
    newChat: string;
    history: string;
    search: string;
    empty: string;
    remove: string;
  };
  ready?: boolean;
};

export function ChatHistory({
  chats,
  activeId,
  search,
  onSearch,
  onSelect,
  onDelete,
  onNew,
  labels,
  ready = true,
}: ChatHistoryProps) {
  const q = search.trim().toLowerCase();
  const shown = q ? chats.filter((c) => c.title.toLowerCase().includes(q)) : chats;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <button
        type="button"
        onClick={onNew}
        className="mx-2 mt-1 inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent)] px-3 text-[var(--text-sm)] font-medium text-white transition-opacity hover:opacity-90"
      >
        <span aria-hidden>+</span>
        {labels.newChat}
      </button>

      <div className="flex items-center justify-between px-3 pt-1">
        <span className="text-[10px] font-semibold uppercase tracking-[var(--tracking-wide)] text-[var(--muted)]">
          {labels.history}
        </span>
        <span className="text-[10px] tabular-nums text-[var(--muted)]">{shown.length}</span>
      </div>

      <div className="relative px-2">
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={labels.search}
          className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg)] px-3 text-[var(--text-sm)] text-[var(--text)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--accent)]"
          aria-label={labels.search}
        />
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto px-1 pb-2" role="list">
        {shown.map((c) => {
          const active = c.id === activeId;
          return (
            <li key={c.id} className="group flex items-center rounded-[var(--radius-md)]">
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                className={[
                  'flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left text-[var(--text-sm)] transition-colors',
                  active
                    ? 'bg-[var(--accent-muted)] text-[var(--text)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg)] hover:text-[var(--text)]',
                ].join(' ')}
              >
                <span className="size-1.5 shrink-0 rounded-full bg-[var(--line)]" aria-hidden />
                <span className="truncate">{c.title || 'Untitled'}</span>
              </button>
              <button
                type="button"
                aria-label={labels.remove}
                onClick={() => onDelete(c.id)}
                className="mr-1 rounded-[var(--radius-sm)] p-1.5 text-[var(--muted)] opacity-0 transition-opacity hover:text-[var(--danger,#a4232f)] focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"
              >
                ×
              </button>
            </li>
          );
        })}
        {ready && chats.length === 0 && (
          <li className="px-3 py-2 text-[var(--text-sm)] text-[var(--muted)]">{labels.empty}</li>
        )}
      </ul>
    </div>
  );
}
