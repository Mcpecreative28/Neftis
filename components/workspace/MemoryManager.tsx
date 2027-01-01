'use client';

import { useCallback, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth/client';
import WorkspaceShell, { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import { Button, Input, Switch } from '@/components/ui';
import { listMemory, saveMemory, uid } from '@/lib/workspace/storage';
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
    <WorkspaceShell active="/memory" user={{ name, email: session.user.email }} hideHeader>
      <section className="nw-content nw-page-content">
        <WorkspacePageHeader eyebrow={t.eyebrow} title={t.title} description={t.subtitle} actions={<Button type="button" onClick={() => setDraft(emptyDraft())}>{t.add}</Button>} />
        <div className="nf-wm">
          {error && <p role="status" className="nf-wm-error">{error}</p>}
          {draft && (
            <div className="nf-wm-form">
              <div className="flex flex-col gap-3">
                <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={t.titlePh} aria-label={t.titlePh} />
                <textarea value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder={t.contentPh} rows={4} aria-label={t.contentPh} className="ui-textarea" />
                <Input value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder={t.tagsPh} aria-label={t.tagsPh} />
                <label className="nf-wm-toggle">
                  <Switch checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
                  {t.enabled}
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" loading={saving} onClick={save}>{t.save}</Button>
                  <Button type="button" variant="ghost" onClick={() => setDraft(null)}>{t.cancel}</Button>
                </div>
              </div>
            </div>
          )}
          <ul className="nf-wm-list">
            {ready && items.length === 0 && !draft && <li className="nf-wm-empty">{t.empty}</li>}
            {items.map((m) => (
              <li key={m.id} className="nf-wm-card">
                <div className="nf-wm-copy">
                  <div className="nf-wm-head">
                    <h2>{m.title}</h2>
                    {!m.enabled && <span className="nf-wm-chip">off</span>}
                  </div>
                  <p className="nf-wm-body">{m.content}</p>
                  {m.tags.length > 0 && <p className="nf-wm-meta">{m.tags.join(' · ')}</p>}
                </div>
                <div className="nf-wm-side">
                  <Switch checked={m.enabled} disabled={saving} onCheckedChange={() => void persist({ ...m, enabled: !m.enabled, updatedAt: Date.now() })} label={t.enabled} />
                  <div className="nf-wm-actions">
                    <button type="button" disabled={saving} className="nf-wm-link" onClick={() => setDraft({ id: m.id, title: m.title, content: m.content, tags: m.tags.join(', '), enabled: m.enabled })}>{t.edit}</button>
                    <button type="button" disabled={saving} className="nf-wm-link is-danger" onClick={() => void remove(m.id)}>{t.remove}</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </WorkspaceShell>
  );
}
