'use client';

import { useCallback, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth/client';
import { AppShell } from '@/components/shell';
import { Button, Input, Switch } from '@/components/ui';
import { deleteMemory, listMemory, saveMemory, uid } from '@/lib/workspace/storage';
import type { MemoryItem } from '@/lib/workspace/types';
import { useLocale } from '@/components/i18n/LocaleProvider';

const copy = {
  en: {
    title: 'Memory', eyebrow: 'Workspace',
    subtitle: 'Facts and preferences Neftis can use in chat. Disable an item to keep it without injecting it.',
    add: 'Add memory', save: 'Save', cancel: 'Cancel', edit: 'Edit', remove: 'Delete',
    empty: 'No memories yet. Add notes about yourself, preferences, or recurring context.',
    titlePh: 'Title', contentPh: 'What should Neftis remember?', tagsPh: 'Tags (comma-separated)',
    enabled: 'Active in chat', confirmDelete: 'Delete this memory?', loading: 'Loading…',
    saveError: 'Memory could not be synced. Your saved data has not been changed.',
  },
  id: {
    title: 'Memori', eyebrow: 'Ruang kerja',
    subtitle: 'Fakta dan preferensi yang bisa dipakai Neftis di chat. Nonaktifkan untuk menyimpan tanpa menyuntikkannya.',
    add: 'Tambah memori', save: 'Simpan', cancel: 'Batal', edit: 'Ubah', remove: 'Hapus',
    empty: 'Belum ada memori. Tambahkan catatan tentang diri, preferensi, atau konteks berulang.',
    titlePh: 'Judul', contentPh: 'Apa yang harus diingat Neftis?', tagsPh: 'Tag (pisahkan koma)',
    enabled: 'Aktif di chat', confirmDelete: 'Hapus memori ini?', loading: 'Memuat…',
    saveError: 'Memori gagal disinkronkan. Data tersimpan tidak diubah.',
  },
} as const;

type Draft = { id?: string; title: string; content: string; tags: string; enabled: boolean };
const emptyDraft = (): Draft => ({ title: '', content: '', tags: '', enabled: true });
const migrationKey = 'nf-memory-cloud-migrated-v1';

async function fetchCloudMemory(): Promise<MemoryItem[]> {
  const response = await fetch('/api/workspace/memory', {
    credentials: 'same-origin', cache: 'no-store',
  });
  if (!response.ok) throw new Error('Memory request failed');
  const data = await response.json() as { items?: MemoryItem[] };
  if (!Array.isArray(data.items)) throw new Error('Invalid memory response');
  return data.items;
}

async function pushCloudMemory(items: MemoryItem[]): Promise<MemoryItem[]> {
  const response = await fetch('/api/workspace/memory', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!response.ok) throw new Error('Memory sync failed');
  const data = await response.json() as { items?: MemoryItem[] };
  if (!Array.isArray(data.items)) throw new Error('Invalid memory response');
  return data.items;
}

export default function MemoryManager() {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const { data: session, isPending } = authClient.useSession();
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fmemory');
  }, [isPending, session]);

  useEffect(() => {
    if (isPending || !session?.user) return;
    let active = true;

    const load = async () => {
      const localItems = listMemory();
      try {
        let cloudItems = await fetchCloudMemory();
        if (window.localStorage.getItem(migrationKey) !== '1') {
          if (localItems.length) cloudItems = await pushCloudMemory(localItems);
          window.localStorage.setItem(migrationKey, '1');
        }
        if (active) {
          setItems(cloudItems);
          saveMemory(cloudItems);
        }
      } catch {
        if (active) {
          setItems(localItems);
          setError(t.saveError);
        }
      } finally {
        if (active) setReady(true);
      }
    };

    void load();
    return () => { active = false; };
  }, [isPending, session?.user, t.saveError]);

  const persist = useCallback(async (item: MemoryItem) => {
    setSaving(true);
    setError('');
    try {
      const next = await pushCloudMemory([item]);
      setItems(next);
      saveMemory(next);
      setDraft(null);
    } catch {
      setError(t.saveError);
    } finally {
      setSaving(false);
    }
  }, [t.saveError]);

  const save = useCallback(() => {
    if (!draft || saving) return;
    const title = draft.title.trim() || (locale === 'id' ? 'Tanpa judul' : 'Untitled');
    const content = draft.content.trim();
    if (!content) return;
    const now = Date.now();
    const tags = draft.tags.split(',').map((s) => s.trim()).filter(Boolean);
    const item: MemoryItem = {
      id: draft.id ?? uid('mem'),
      title,
      content,
      enabled: draft.enabled,
      tags,
      createdAt: draft.id ? items.find((x) => x.id === draft.id)?.createdAt ?? now : now,
      updatedAt: now,
    };
    void persist(item);
  }, [draft, items, locale, persist, saving]);

  const remove = async (id: string) => {
    if (!window.confirm(t.confirmDelete) || saving) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/workspace/memory?id=${encodeURIComponent(id)}`, {
        method: 'DELETE', credentials: 'same-origin', cache: 'no-store',
      });
      if (!response.ok) throw new Error('Memory delete failed');
      const next = items.filter((item) => item.id !== id);
      setItems(next);
      saveMemory(next);
    } catch {
      setError(t.saveError);
    } finally {
      setSaving(false);
    }
  };

  if (isPending || !session?.user) {
    return <main className="grid min-h-[100dvh] place-items-center text-[var(--muted)] text-[var(--text-sm)]">{t.loading}</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'User';

  return (
    <AppShell user={{ name, email: session.user.email }} title={t.title}>
      <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
        <p className="text-[10px] font-semibold uppercase tracking-[var(--tracking-wide)] text-[var(--muted)]">{t.eyebrow}</p>
        <h1 className="mt-1 text-[var(--text-lg)] font-semibold tracking-[var(--tracking-tight)]">{t.title}</h1>
        <p className="mt-1 text-[var(--text-sm)] text-[var(--text-secondary)]">{t.subtitle}</p>
        <div className="mt-5"><Button type="button" onClick={() => setDraft(emptyDraft())}>{t.add}</Button></div>
        {error && <p role="status" className="mt-3 text-[var(--text-sm)] text-red-500">{error}</p>}
        {draft && (
          <div className="mt-4 rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="flex flex-col gap-3">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={t.titlePh} />
              <textarea value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder={t.contentPh} rows={4}
                className="w-full rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--text-sm)] outline-none focus:border-[var(--accent)]" />
              <Input value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder={t.tagsPh} />
              <label className="flex items-center gap-2 text-[var(--text-sm)]">
                <Switch checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
                {t.enabled}
              </label>
              <div className="flex gap-2">
                <Button type="button" loading={saving} onClick={save}>{t.save}</Button>
                <Button type="button" variant="ghost" onClick={() => setDraft(null)}>{t.cancel}</Button>
              </div>
            </div>
          </div>
        )}
        <ul className="mt-6 flex flex-col gap-2">
          {ready && items.length === 0 && !draft && (
            <li className="rounded-[var(--radius-md)] border border-dashed border-[var(--line)] px-4 py-8 text-center text-[var(--text-sm)] text-[var(--muted)]">{t.empty}</li>
          )}
          {items.map((m) => (
            <li key={m.id} className="rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-medium text-[var(--text)]">{m.title}</h2>
                    {!m.enabled && <span className="rounded-full bg-[var(--bg)] px-2 py-0.5 text-[10px] text-[var(--muted)]">off</span>}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[var(--text-sm)] text-[var(--text-secondary)]">{m.content}</p>
                  {m.tags.length > 0 && <p className="mt-2 text-[10px] text-[var(--muted)]">{m.tags.join(' · ')}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Switch checked={m.enabled} disabled={saving} onCheckedChange={() => void persist({ ...m, enabled: !m.enabled, updatedAt: Date.now() })} label={t.enabled} />
                  <div className="flex gap-1">
                    <button type="button" disabled={saving} className="text-[var(--text-xs)] text-[var(--accent)]" onClick={() => setDraft({ id: m.id, title: m.title, content: m.content, tags: m.tags.join(', '), enabled: m.enabled })}>{t.edit}</button>
                    <button type="button" disabled={saving} className="text-[var(--text-xs)] text-[var(--muted)] hover:text-red-500" onClick={() => void remove(m.id)}>{t.remove}</button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
