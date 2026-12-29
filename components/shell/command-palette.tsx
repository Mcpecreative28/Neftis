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

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.label} ${item.hint ?? ''} ${item.keywords ?? ''} ${item.group ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const run = (item: CommandItem) => {
    onClose();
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
    <Dialog open={open} onClose={onClose} className="p-0 max-w-lg overflow-hidden">
      <div className="border-b border-[var(--line)]">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Cari perintah, chat, halaman…"
          className="w-full h-12 px-4 bg-transparent text-[var(--text-md)] text-[var(--text)] placeholder:text-[var(--muted)] outline-none"
          aria-label="Command palette"
        />
      </div>
      <ul className="max-h-[min(50dvh,360px)] overflow-auto py-2" role="listbox">
        {filtered.length === 0 && (
          <li className="px-4 py-3 text-[var(--text-sm)] text-[var(--muted)]">Tidak ada hasil</li>
        )}
        {filtered.map((item, i) => (
          <li key={item.id} role="option" aria-selected={i === active}>
            <button
              type="button"
              className={[
                'w-full text-left px-4 py-2.5 flex items-center justify-between gap-3',
                'text-[var(--text-sm)] transition-colors',
                i === active ? 'bg-[var(--accent-muted)] text-[var(--text)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg)]',
              ].join(' ')}
              onMouseEnter={() => setActive(i)}
              onClick={() => run(item)}
            >
              <span className="font-medium text-[var(--text)]">{item.label}</span>
              {item.hint && <span className="text-[var(--text-xs)] text-[var(--muted)] shrink-0">{item.hint}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="px-4 py-2 border-t border-[var(--line)] text-[var(--text-xs)] text-[var(--muted)] flex gap-3">
        <span>↑↓ navigasi</span>
        <span>↵ pilih</span>
        <span>esc tutup</span>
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
