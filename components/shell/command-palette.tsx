'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog } from '@/components/ui';

export type CommandItem = {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  keywords?: string;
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.label} ${item.hint ?? ''} ${item.keywords ?? ''} ${item.group ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  // Group while keeping the flat index used by keyboard navigation.
  const groups = useMemo(() => {
    const out: { name: string; rows: { item: CommandItem; index: number }[] }[] = [];
    filtered.forEach((item, index) => {
      const name = item.group ?? '';
      const last = out[out.length - 1];
      if (last && last.name === name) last.rows.push({ item, index });
      else out.push({ name, rows: [{ item, index }] });
    });
    return out;
  }, [filtered]);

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
      setActive((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && filtered[active]) {
      e.preventDefault();
      run(filtered[active]);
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
          aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
        />
        <kbd className="hidden sm:inline-flex h-6 shrink-0 items-center rounded-full border border-[var(--line)] bg-[var(--panel2)] px-2 font-mono text-[10px] text-[var(--muted)]">esc</kbd>
      </div>
      <div ref={listRef} id="command-palette-list" role="listbox" className="max-h-[min(52dvh,380px)] overflow-auto overscroll-contain p-2">
        {filtered.length === 0 && (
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
                aria-selected={index === active}
                data-active={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => run(item)}
                className={[
                  'flex w-full items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-left transition-colors',
                  'text-[13px]',
                  index === active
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
