'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { authClient } from '@/lib/auth/client';
import WorkspaceShell, { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import WorkspaceLoading from '@/components/workspace/WorkspaceLoading';
import { Button, Input, Switch } from '@/components/ui';
import { Icon } from '@/components/chat/icons';
import { listMemory, saveMemory, uid } from '@/lib/workspace/storage';
import { pushCloudMemory, syncCloudMemory } from '@/lib/workspace/memory-sync';
import type { MemoryItem } from '@/lib/workspace/types';
import { useLocale } from '@/components/i18n/LocaleProvider';
import './memory-manager.css';

const copy = {
  en: {
    title: 'Memory', eyebrow: 'Workspace',
    subtitle: 'Facts and preferences Neftis can use in chat. Pause an item to keep it without injecting it.',
    heroNote: 'Active memories are added to the chat context on every device signed in to your account.',
    synced: 'Synced to your account', syncing: 'Syncing…', localOnly: 'Showing this device only', retry: 'Retry',
    syncError: 'Memory could not be synced right now. Your saved data has not been changed.',
    add: 'Add memory', newTitle: 'New memory', editTitle: 'Edit memory', save: 'Save memory', cancel: 'Cancel', edit: 'Edit', remove: 'Delete',
    empty: 'No memories yet', emptyBody: 'Add notes about yourself, preferences, or recurring context. Only active memories are sent to the model.',
    noResults: 'No memories match these filters', noResultsBody: 'Try a different search, status, or tag.',
    clearFilters: 'Clear filters',
    titlePh: 'Short title, e.g. Writing style', contentPh: 'What should Neftis remember?', tagsPh: 'Tags, comma-separated (optional)',
    enabled: 'Active in chat', enabledDraft: 'Use this memory in chat',
    filterAll: 'All', filterActive: 'Active', filterPaused: 'Paused',
    searchPh: 'Search memories…', searchLabel: 'Search memories', filterLabel: 'Filter by status', tagsLabel: 'Filter by tag', allTags: 'All tags',
    activeBadge: 'Active', pausedBadge: 'Paused', updated: 'Updated', showMore: 'Show more', showLess: 'Show less',
    confirmDelete: 'Delete this memory?', deleteHint: 'This removes it from chat context on all devices.', confirm: 'Delete', deleting: 'Deleting…',
    saveError: 'Memory could not be saved. Check your connection and try again.',
    toggleError: 'The memory status could not be changed. Try again.',
    deleteError: 'The memory could not be deleted. Try again.',
    contentRequired: 'Write what Neftis should remember.', titleTooLong: 'Keep the title under 200 characters.',
    contentTooLong: 'Memory content must be under 20,000 characters.', tooManyTags: 'Use at most 20 tags.', tagTooLong: 'Each tag must be under 80 characters.',
    loadingLabel: 'Loading memories…',
    totalLabel: 'memories', totalLabelOne: 'memory', activeLabel: 'active', pausedLabel: 'paused',
    untitled: 'Untitled',
  },
  id: {
    title: 'Memori', eyebrow: 'Ruang kerja',
    subtitle: 'Fakta dan preferensi yang bisa dipakai Neftis di chat. Jeda item untuk menyimpannya tanpa disuntikkan.',
    heroNote: 'Memori aktif ditambahkan ke konteks chat di setiap perangkat yang masuk ke akunmu.',
    synced: 'Tersinkron ke akunmu', syncing: 'Menyinkronkan…', localOnly: 'Hanya dari perangkat ini', retry: 'Coba lagi',
    syncError: 'Memori belum dapat disinkronkan. Data tersimpan tidak diubah.',
    add: 'Tambah memori', newTitle: 'Memori baru', editTitle: 'Ubah memori', save: 'Simpan memori', cancel: 'Batal', edit: 'Ubah', remove: 'Hapus',
    empty: 'Belum ada memori', emptyBody: 'Tambahkan catatan tentang diri, preferensi, atau konteks berulang. Hanya memori aktif yang dikirim ke model.',
    noResults: 'Tidak ada memori yang cocok', noResultsBody: 'Coba kata kunci, status, atau tag yang lain.',
    clearFilters: 'Hapus filter',
    titlePh: 'Judul singkat, mis. Gaya menulis', contentPh: 'Apa yang harus diingat Neftis?', tagsPh: 'Tag, pisahkan koma (opsional)',
    enabled: 'Aktif di chat', enabledDraft: 'Pakai memori ini di chat',
    filterAll: 'Semua', filterActive: 'Aktif', filterPaused: 'Dijeda',
    searchPh: 'Cari memori…', searchLabel: 'Cari memori', filterLabel: 'Saring berdasarkan status', tagsLabel: 'Saring berdasarkan tag', allTags: 'Semua tag',
    activeBadge: 'Aktif', pausedBadge: 'Dijeda', updated: 'Diperbarui', showMore: 'Selengkapnya', showLess: 'Ringkas',
    confirmDelete: 'Hapus memori ini?', deleteHint: 'Memori ini akan hilang dari konteks chat di semua perangkat.', confirm: 'Hapus', deleting: 'Menghapus…',
    saveError: 'Memori belum dapat disimpan. Periksa koneksi lalu coba lagi.',
    toggleError: 'Status memori belum dapat diubah. Coba lagi.',
    deleteError: 'Memori belum dapat dihapus. Coba lagi.',
    contentRequired: 'Tulis apa yang harus diingat Neftis.', titleTooLong: 'Judul maksimal 200 karakter.',
    contentTooLong: 'Isi memori maksimal 20.000 karakter.', tooManyTags: 'Gunakan paling banyak 20 tag.', tagTooLong: 'Setiap tag maksimal 80 karakter.',
    loadingLabel: 'Memuat memori…',
    totalLabel: 'memori', totalLabelOne: 'memori', activeLabel: 'aktif', pausedLabel: 'dijeda',
    untitled: 'Tanpa judul',
  },
} as const;

type Filter = 'all' | 'active' | 'paused';
type Draft = { id?: string; title: string; content: string; tags: string; enabled: boolean };
const emptyDraft = (): Draft => ({ title: '', content: '', tags: '', enabled: true });
const LIMIT_CONTENT = 20000;

function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(',')) {
    const tag = part.trim().replace(/^#/, '');
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

function formatUpdated(value: number, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function MemoryManager() {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const { data: session, isPending: authPending } = authClient.useSession();
  const signedIn = Boolean(session?.user);
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [actionError, setActionError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  useEffect(() => {
    if (!authPending && !signedIn) window.location.replace('/login?next=%2Fmemory');
  }, [authPending, signedIn]);

  const load = useCallback(async () => {
    setLoading(true);
    setSyncError('');
    try {
      const cloudItems = await syncCloudMemory();
      setItems(cloudItems);
    } catch {
      setItems(listMemory());
      setSyncError(t.syncError);
    } finally {
      setLoading(false);
    }
  }, [t.syncError]);

  useEffect(() => {
    if (authPending || !signedIn) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [authPending, signedIn, load]);

  useEffect(() => {
    if (!draft) return;
    const frame = window.requestAnimationFrame(() => {
      if (draft.id) return;
      const input = document.querySelector<HTMLInputElement>('.mem-editor input');
      input?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [draft]);

  const totalActive = useMemo(() => items.filter((item) => item.enabled).length, [items]);
  const totalPaused = items.length - totalActive;
  const allTags = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) for (const tag of item.tags) if (!map.has(tag.toLowerCase())) map.set(tag.toLowerCase(), tag);
    return [...map.values()].sort((a, b) => a.localeCompare(b));
  }, [items]);
  const effectiveTag = activeTag && allTags.some((tag) => tag.toLowerCase() === activeTag.toLowerCase()) ? activeTag : null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const sorted = [...items].sort((a, b) => b.updatedAt - a.updatedAt);
    return sorted.filter((item) => {
      if (filter === 'active' && !item.enabled) return false;
      if (filter === 'paused' && item.enabled) return false;
      if (effectiveTag && !item.tags.some((tag) => tag.toLowerCase() === effectiveTag.toLowerCase())) return false;
      if (!needle) return true;
      return item.title.toLowerCase().includes(needle) || item.content.toLowerCase().includes(needle) || item.tags.some((tag) => tag.toLowerCase().includes(needle));
    });
  }, [items, filter, effectiveTag, query]);

  const markPending = (id: string, on: boolean) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  };

  const applyServerItems = (next: MemoryItem[]) => {
    setItems(next);
    saveMemory(next);
  };

  const writeItem = async (item: MemoryItem) => {
    const next = await pushCloudMemory([item]);
    applyServerItems(next);
  };

  const openNew = () => {
    setActionError('');
    setDraftError('');
    setConfirmDeleteId(null);
    setDraft(emptyDraft());
  };

  const openEdit = (item: MemoryItem) => {
    setActionError('');
    setDraftError('');
    setConfirmDeleteId(null);
    setDraft({ id: item.id, title: item.title, content: item.content, tags: item.tags.join(', '), enabled: item.enabled });
  };

  const validateDraft = (value: Draft): { item?: MemoryItem; error?: string } => {
    const title = value.title.trim();
    const content = value.content.trim();
    const tags = parseTags(value.tags);
    if (!content) return { error: t.contentRequired };
    if (title.length > 200) return { error: t.titleTooLong };
    if (content.length > LIMIT_CONTENT) return { error: t.contentTooLong };
    if (tags.length > 20) return { error: t.tooManyTags };
    if (tags.some((tag) => tag.length > 80)) return { error: t.tagTooLong };
    const now = Date.now();
    const existing = value.id ? items.find((item) => item.id === value.id) : undefined;
    return {
      item: {
        id: value.id ?? uid('mem'),
        title: title || t.untitled,
        content,
        enabled: value.enabled,
        tags,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      },
    };
  };

  const saveDraft = async () => {
    if (!draft || savingDraft) return;
    const checked = validateDraft(draft);
    if (!checked.item) {
      setDraftError(checked.error ?? t.saveError);
      return;
    }
    setSavingDraft(true);
    setDraftError('');
    setActionError('');
    try {
      await writeItem(checked.item);
      setDraft(null);
    } catch {
      setDraftError(t.saveError);
    } finally {
      setSavingDraft(false);
    }
  };

  const toggleItem = async (item: MemoryItem) => {
    if (pendingIds.has(item.id) || savingDraft) return;
    markPending(item.id, true);
    setActionError('');
    try {
      await writeItem({ ...item, enabled: !item.enabled, updatedAt: Date.now() });
    } catch {
      setActionError(t.toggleError);
    } finally {
      markPending(item.id, false);
    }
  };

  const removeItem = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setActionError('');
    try {
      const response = await fetch(`/api/workspace/memory?id=${encodeURIComponent(id)}`, {
        method: 'DELETE', credentials: 'same-origin', cache: 'no-store',
      });
      if (!response.ok) throw new Error('Memory delete failed');
      const next = items.filter((item) => item.id !== id);
      applyServerItems(next);
      setConfirmDeleteId(null);
      if (draft?.id === id) setDraft(null);
    } catch {
      setActionError(t.deleteError);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setActiveTag(null);
  };

  const draftTags = draft ? parseTags(draft.tags) : [];
  const filtersActive = query.trim().length > 0 || filter !== 'all' || Boolean(effectiveTag);

  if (authPending || !signedIn) return <WorkspaceLoading label={t.loadingLabel} />;

  const name = session?.user?.name || session?.user?.email?.split('@')[0] || 'User';

  return (
    <WorkspaceShell active="/memory" user={{ name, email: session?.user?.email }} hideHeader>
      <section className="nw-content nw-page-content mem-page">
        <WorkspacePageHeader
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.subtitle}
          actions={<Button type="button" onClick={openNew}><Icon name="plus" className="size-4" />{t.add}</Button>}
        />

        <section className="mem-overview" aria-label={t.title}>
          <div className="mem-overview-copy">
            <span className="mem-overview-icon"><Icon name="brain" className="size-5" /></span>
            <div>
              <strong>{loading ? t.syncing : syncError ? t.localOnly : t.synced}</strong>
              <p>{t.heroNote}</p>
            </div>
          </div>
          <div className="mem-metrics">
            <div><strong>{loading ? '—' : items.length}</strong><span>{items.length === 1 ? t.totalLabelOne : t.totalLabel}</span></div>
            <div><strong>{loading ? '—' : totalActive}</strong><span>{t.activeLabel}</span></div>
            <div><strong>{loading ? '—' : totalPaused}</strong><span>{t.pausedLabel}</span></div>
          </div>
        </section>

        {syncError && (
          <div className="mem-alert" role="status">
            <Icon name="x" className="size-4" />
            <p>{syncError}</p>
            <button type="button" onClick={() => void load()} disabled={loading}>
              <Icon name="refresh" className="size-3.5" />{loading ? t.syncing : t.retry}
            </button>
          </div>
        )}

        {actionError && (
          <div className="mem-alert" role="alert">
            <Icon name="x" className="size-4" />
            <p>{actionError}</p>
            <button type="button" onClick={() => setActionError('')} aria-label={t.cancel}><Icon name="x" className="size-3.5" /></button>
          </div>
        )}

        {draft && (
          <section className="mem-editor" aria-label={draft.id ? t.editTitle : t.newTitle}>
            <div className="mem-editor-head">
              <span className="mem-editor-icon"><Icon name={draft.id ? 'edit' : 'plus'} className="size-4" /></span>
              <div>
                <h2>{draft.id ? t.editTitle : t.newTitle}</h2>
                <p>{t.enabledDraft}</p>
              </div>
              <button type="button" className="mem-icon-btn" onClick={() => { if (!savingDraft) { setDraft(null); setDraftError(''); } }} aria-label={t.cancel} disabled={savingDraft}>
                <Icon name="x" className="size-4" />
              </button>
            </div>
            <div className="mem-editor-grid">
              <label className="mem-field">
                <span>{t.titlePh}</span>
                <Input
                  value={draft.title}
                  onChange={(event) => { setDraft({ ...draft, title: event.target.value }); if (draftError) setDraftError(''); }}
                  placeholder={t.titlePh}
                  aria-label={t.titlePh}
                  maxLength={240}
                  disabled={savingDraft}
                />
              </label>
              <label className="mem-field mem-field-wide">
                <span>{t.contentPh}</span>
                <textarea
                  value={draft.content}
                  onChange={(event) => { setDraft({ ...draft, content: event.target.value }); if (draftError) setDraftError(''); }}
                  placeholder={t.contentPh}
                  aria-label={t.contentPh}
                  rows={5}
                  maxLength={LIMIT_CONTENT + 500}
                  disabled={savingDraft}
                  className="ui-textarea mem-textarea"
                  aria-invalid={draftError ? true : undefined}
                />
                <small className={draft.content.length > LIMIT_CONTENT ? 'is-over' : ''}>{draft.content.length.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')} / {LIMIT_CONTENT.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}</small>
              </label>
              <label className="mem-field mem-field-wide">
                <span>{t.tagsPh}</span>
                <Input
                  value={draft.tags}
                  onChange={(event) => { setDraft({ ...draft, tags: event.target.value }); if (draftError) setDraftError(''); }}
                  placeholder={t.tagsPh}
                  aria-label={t.tagsPh}
                  disabled={savingDraft}
                />
                {draftTags.length > 0 && (
                  <div className="mem-tag-preview">
                    {draftTags.slice(0, 20).map((tag) => <span key={tag}>{tag}</span>)}
                    {draftTags.length > 20 && <em>+{draftTags.length - 20}</em>}
                  </div>
                )}
              </label>
              <label className="mem-toggle-row">
                <Switch checked={draft.enabled} onCheckedChange={(checked) => setDraft({ ...draft, enabled: checked })} label={t.enabledDraft} disabled={savingDraft} />
                <span><strong>{t.enabledDraft}</strong><small>{t.heroNote}</small></span>
              </label>
            </div>
            {draftError && <p className="mem-editor-error" role="alert">{draftError}</p>}
            <div className="mem-editor-actions">
              <Button type="button" loading={savingDraft} onClick={() => void saveDraft()}>{savingDraft ? t.syncing : t.save}</Button>
              <Button type="button" variant="ghost" disabled={savingDraft} onClick={() => { setDraft(null); setDraftError(''); }}>{t.cancel}</Button>
            </div>
          </section>
        )}

        <section className="mem-toolbar" aria-label={t.searchLabel}>
          <div className="mem-search">
            <Icon name="search" className="size-4" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.searchPh}
              aria-label={t.searchLabel}
            />
            {query && <button type="button" onClick={() => setQuery('')} aria-label={t.clearFilters}><Icon name="x" className="size-3.5" /></button>}
          </div>
          <div className="mem-segments" role="group" aria-label={t.filterLabel}>
            {([
              ['all', t.filterAll, items.length],
              ['active', t.filterActive, totalActive],
              ['paused', t.filterPaused, totalPaused],
            ] as const).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                className={filter === value ? 'is-active' : ''}
                onClick={() => setFilter(value)}
              >
                {label}<span>{loading ? '—' : count}</span>
              </button>
            ))}
          </div>
        </section>

        {allTags.length > 0 && !loading && (
          <div className="mem-tagbar" role="group" aria-label={t.tagsLabel}>
            <button type="button" className={!effectiveTag ? 'is-active' : ''} aria-pressed={!effectiveTag} onClick={() => setActiveTag(null)}>{t.allTags}</button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={effectiveTag?.toLowerCase() === tag.toLowerCase() ? 'is-active' : ''}
                aria-pressed={effectiveTag?.toLowerCase() === tag.toLowerCase()}
                onClick={() => setActiveTag(effectiveTag?.toLowerCase() === tag.toLowerCase() ? null : tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="mem-list" aria-busy="true" aria-label={t.loadingLabel}>
            {[0, 1, 2].map((row) => (
              <div key={row} className="mem-card mem-card-skeleton">
                <span className="nf-skel-block mem-skel-icon" />
                <div className="mem-skel-copy">
                  <span className="nf-skel-block mem-skel-title" />
                  <span className="nf-skel-block mem-skel-line" />
                  <span className="nf-skel-block mem-skel-line is-short" />
                </div>
                <span className="nf-skel-block mem-skel-switch" />
              </div>
            ))}
            <span className="sr-only" role="status">{t.loadingLabel}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="mem-empty">
            <span className="mem-empty-icon"><Icon name="brain" className="size-6" /></span>
            <h2>{t.empty}</h2>
            <p>{t.emptyBody}</p>
            <Button type="button" onClick={openNew}><Icon name="plus" className="size-4" />{t.add}</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mem-empty">
            <span className="mem-empty-icon"><Icon name="search" className="size-6" /></span>
            <h2>{t.noResults}</h2>
            <p>{t.noResultsBody}</p>
            {filtersActive && <Button type="button" variant="ghost" onClick={clearFilters}>{t.clearFilters}</Button>}
          </div>
        ) : (
          <div className="mem-list">
            {filtered.map((item) => {
              const pending = pendingIds.has(item.id);
              const expanded = expandedIds.has(item.id);
              const isLong = item.content.length > 280;
              const confirming = confirmDeleteId === item.id;
              return (
                <article key={item.id} className={'mem-card' + (item.enabled ? '' : ' is-paused')}>
                  <span className={'mem-card-marker' + (item.enabled ? '' : ' is-paused')} aria-hidden="true" />
                  <div className="mem-card-body">
                    <div className="mem-card-top">
                      <h3>{item.title}</h3>
                      <span className={'mem-state' + (item.enabled ? ' is-active' : '')}>
                        <span aria-hidden="true" />{item.enabled ? t.activeBadge : t.pausedBadge}
                      </span>
                    </div>
                    <p className={'mem-card-content' + (isLong && !expanded ? ' is-clamped' : '')}>{item.content}</p>
                    {isLong && (
                      <button type="button" className="mem-more" aria-expanded={expanded} onClick={() => toggleExpanded(item.id)}>
                        {expanded ? t.showLess : t.showMore}
                      </button>
                    )}
                    <div className="mem-card-meta">
                      {item.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className={'mem-chip' + (effectiveTag?.toLowerCase() === tag.toLowerCase() ? ' is-active' : '')}
                          onClick={() => setActiveTag(effectiveTag?.toLowerCase() === tag.toLowerCase() ? null : tag)}
                        >
                          {tag}
                        </button>
                      ))}
                      <span className="mem-updated"><Icon name="clock" className="size-3" />{t.updated} {formatUpdated(item.updatedAt, locale)}</span>
                    </div>
                  </div>
                  <div className="mem-card-side">
                    <div className="mem-switch-wrap">
                      {pending && <span className="mem-inline-busy" aria-hidden="true" />}
                      <Switch
                        checked={item.enabled}
                        disabled={pending || deletingId === item.id}
                        onCheckedChange={() => void toggleItem(item)}
                        label={t.enabled}
                      />
                    </div>
                    {confirming ? (
                      <div className="mem-confirm" role="group" aria-label={t.confirmDelete}>
                        <p><strong>{t.confirmDelete}</strong><small>{t.deleteHint}</small></p>
                        <div>
                          <Button type="button" variant="danger" size="sm" loading={deletingId === item.id} onClick={() => void removeItem(item.id)}>
                            {deletingId === item.id ? t.deleting : t.confirm}
                          </Button>
                          <button type="button" className="mem-text-btn" disabled={deletingId === item.id} onClick={() => setConfirmDeleteId(null)}>{t.cancel}</button>
                        </div>
                      </div>
                    ) : (
                      <div className="mem-card-actions">
                        <button type="button" className="mem-icon-btn" disabled={pending || deletingId === item.id || savingDraft} onClick={() => openEdit(item)} aria-label={t.edit} title={t.edit}>
                          <Icon name="edit" className="size-4" />
                        </button>
                        <button type="button" className="mem-icon-btn is-danger" disabled={pending || Boolean(deletingId) || savingDraft} onClick={() => { setActionError(''); setConfirmDeleteId(item.id); }} aria-label={t.remove} title={t.remove}>
                          <Icon name="trash" className="size-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </WorkspaceShell>
  );
}
