'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog } from '@/components/ui';
import { matchesSearch, scoreSearch } from '@/lib/search/normalize';

export type CommandItem = {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  keywords?: string;
  /** Long-tail data (chats, connectors, tools, skills) appears only while a query is typed. */
  idle?: boolean;
  action: () => void;
};

function SearchGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  );
}

export function CommandPalette({
  open,
  onClose,
  items,
  placeholder = 'Cari perintah, chat, halaman…',
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string;
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const search = useMemo(() => {
    const q = query.trim();
    const source = q ? items.filter((item) => matchesSearch(`${item.label} ${item.hint ?? ''} ${item.keywords ?? ''} ${item.group ?? ''}`, q)) : items.filter((item) => !item.idle);
    const map = new Map<string, { name: string; rows: { item: CommandItem; score: number; order: number; index: number }[] }>();
    source.forEach((item, order) => {
      const name = item.group ?? '';
      const hay = `${item.label} ${item.hint ?? ''} ${item.keywords ?? ''} ${item.group ?? ''}`;
      const bucket = map.get(name) ?? { name, rows: [] };
      bucket.rows.push({ item, score: q ? scoreSearch(item.label, hay, q) : 1, order, index: 0 });
      map.set(name, bucket);
    });
    const groups = Array.from(map.values());
    const flat: CommandItem[] = [];
    for (const group of groups) {
      group.rows.sort((a, b) => b.score - a.score || a.order - b.order);
      for (const row of group.rows) {
        row.index = flat.length;
        flat.push(row.item);
      }
    }
    return { groups, flat, hiddenIdle: q ? 0 : items.filter((item) => item.idle).length };
  }, [items, query]);
  const { groups, flat, hiddenIdle } = search;
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0));

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open, query]);

  const close = () => {
    setQuery('');
    setActive(0);
    onClose();
  };

  const run = (item: CommandItem) => {
    close();
    item.action();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter' && flat[activeIndex]) {
      e.preventDefault();
      run(flat[activeIndex]);
    }
  };

  const onQueryChange = (value: string) => {
    setQuery(value);
    setActive(0);
  };

  return (
    <Dialog open={open} onClose={close} className="p-0 max-w-[36rem] overflow-hidden">
      <div className="flex items-center gap-3 px-4 border-b border-[color-mix(in_srgb,var(--line)_70%,transparent)]">
        <span className="text-[var(--muted)] shrink-0"><SearchGlyph /></span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className="w-full h-[52px] bg-transparent text-[14px] text-[var(--text)] placeholder:text-[var(--muted)] outline-none"
          aria-label="Command palette"
          role="combobox"
          aria-expanded
          aria-controls="command-palette-list"
          aria-activedescendant={flat[activeIndex] ? `cmd-${flat[activeIndex].id}` : undefined}
        />
        <kbd className="hidden sm:inline-flex h-6 shrink-0 items-center rounded-full border border-[var(--line)] bg-[var(--panel2)] px-2 font-mono text-[10px] text-[var(--muted)]">esc</kbd>
      </div>
      <div ref={listRef} id="command-palette-list" role="listbox" className="max-h-[min(52dvh,380px)] overflow-auto overscroll-contain p-2">
        {flat.length === 0 && (
          <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
            <span className="text-[13px] font-medium text-[var(--text)]">Tidak ada hasil</span>
            <span className="text-[11.5px] text-[var(--muted)]">Coba kata lain seperti chat, model, atau pengaturan.</span>
          </div>
        )}
        {groups.map((group) => (
          <div key={group.name || 'root'} className="pb-1">
            {group.name && (
              <div className="px-3 pb-1.5 pt-2.5 font-mono text-[9.5px] font-medium uppercase tracking-[.13em] text-[var(--dim)]">
                {group.name}
              </div>
            )}
            {group.rows.map(({ item, index }) => (
              <button
                key={item.id}
                id={`cmd-${item.id}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                data-active={index === activeIndex}
                onMouseEnter={() => setActive(index)}
                onClick={() => run(item)}
                className={[
                  'flex w-full items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-left transition-colors',
                  'text-[13px]',
                  index === activeIndex
                    ? 'bg-[color-mix(in_srgb,var(--acc)_11%,transparent)] text-[var(--text)]'
                    : 'text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--panel2)_75%,transparent)]',
                ].join(' ')}
              >
                <span className="min-w-0 truncate font-medium text-[var(--text)]">{item.label}</span>
                {item.hint && (
                  <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">{item.hint}</span>
                )}
              </button>
            ))}
          </div>
        ))}
        {hiddenIdle > 0 && flat.length > 0 && (
          <div className="px-3 pb-1 pt-2 text-[11px] text-[var(--muted)]">
            Ketik untuk mencari {hiddenIdle} chat, konektor, plugin, skill, memori, dan item lainnya.
          </div>
        )}
      </div>
      <div className="flex items-center gap-4 border-t border-[color-mix(in_srgb,var(--line)_65%,transparent)] px-4 py-2.5 text-[10.5px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5"><kbd className="font-mono">↑↓</kbd> navigasi</span>
        <span className="inline-flex items-center gap-1.5"><kbd className="font-mono">↵</kbd> pilih</span>
        <span className="ml-auto hidden sm:inline-flex items-center gap-1.5"><kbd className="font-mono">⌘K</kbd> buka</span>
      </div>
    </Dialog>
  );
}

export function useCommandPaletteHotkey(onOpen: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpen]);
}

export function useDefaultCommands(extras: CommandItem[] = []): CommandItem[] {
  const router = useRouter();
  return useMemo(
    () => [
      { id: 'new-chat', label: 'Chat baru', hint: 'N', keywords: 'new chat', group: 'Chat', action: () => router.push('/ai') },
      { id: 'dashboard', label: 'Dashboard', keywords: 'overview', group: 'Navigasi', action: () => router.push('/dashboard') },
      { id: 'providers', label: 'Providers', keywords: 'byok key model', group: 'Navigasi', action: () => router.push('/providers') },
      { id: 'models', label: 'Models', group: 'Navigasi', action: () => router.push('/models') },
      { id: 'connectors', label: 'Connectors', keywords: 'mcp', group: 'Navigasi', action: () => router.push('/connectors') },
      { id: 'skills', label: 'Skills', group: 'Navigasi', action: () => router.push('/skills') },
      { id: 'memory', label: 'Memory', group: 'Navigasi', action: () => router.push('/memory') },
      { id: 'projects', label: 'Projects', group: 'Navigasi', action: () => router.push('/projects') },
      { id: 'settings', label: 'Settings', group: 'Navigasi', action: () => router.push('/settings') },
      { id: 'activity', label: 'Activity', group: 'Navigasi', action: () => router.push('/activity') },
      ...extras,
    ],
    [router, extras],
  );
}
