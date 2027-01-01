'use client';

import { useCallback, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth/client';
import WorkspaceShell, { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import { Button, Input, Switch } from '@/components/ui';
import { deleteSkill, listSkills, uid, upsertSkill } from '@/lib/workspace/storage';
import type { SkillItem } from '@/lib/workspace/types';
import { useLocale } from '@/components/i18n/LocaleProvider';

const copy = {
  en: {
    title: 'Skills', eyebrow: 'AI', subtitle: 'Reusable instructions. Toggle per skill; import from a public GitHub repo.',
    add: 'Create skill', import: 'Import from GitHub', save: 'Save', cancel: 'Cancel', edit: 'Edit', remove: 'Delete',
    empty: 'No skills yet.', namePh: 'Skill name', textPh: 'Instruction body…', urlPh: 'https://github.com/owner/repo',
    enabled: 'Enabled', confirmDelete: 'Delete this skill?', loading: 'Loading…', importFail: 'Import failed',
  },
  id: {
    title: 'Skills', eyebrow: 'AI', subtitle: 'Instruksi yang bisa dipakai ulang. Aktifkan per skill; impor dari repo GitHub publik.',
    add: 'Buat skill', import: 'Impor dari GitHub', save: 'Simpan', cancel: 'Batal', edit: 'Ubah', remove: 'Hapus',
    empty: 'Belum ada skill.', namePh: 'Nama skill', textPh: 'Isi instruksi…', urlPh: 'https://github.com/owner/repo',
    enabled: 'Aktif', confirmDelete: 'Hapus skill ini?', loading: 'Memuat…', importFail: 'Impor gagal',
  },
} as const;

type Draft = { id?: string; name: string; text: string; on: boolean };

export default function SkillsManager() {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const { data: session, isPending } = authClient.useSession();
  const [items, setItems] = useState<SkillItem[]>([]);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fskills');
  }, [isPending, session]);

  useEffect(() => {
    const id = window.setTimeout(() => { setItems(listSkills()); setReady(true); }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const save = useCallback(() => {
    if (!draft) return;
    const name = draft.name.trim();
    const text = draft.text.trim();
    if (!name || !text) return;
    const now = Date.now();
    setItems(upsertSkill({
      id: draft.id ?? uid('skill'), name, text, on: draft.on,
      createdAt: draft.id ? items.find((x) => x.id === draft.id)?.createdAt ?? now : now,
      updatedAt: now,
    }));
    setDraft(null);
  }, [draft, items]);

  const doImport = async () => {
    const url = importUrl.trim();
    if (!url) return;
    setImporting(true);
    setError('');
    try {
      const res = await fetch('/api/skills/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { error?: string; skills?: SkillItem[] };
      if (!res.ok) throw new Error(data.error || t.importFail);
      for (const s of data.skills ?? []) {
        upsertSkill({ ...s, id: s.id || uid('skill'), on: s.on !== false, source: s.source || url });
      }
      setItems(listSkills());
      setImportUrl('');
    } catch (e) {
      setError(e instanceof Error ? e.message : t.importFail);
    } finally {
      setImporting(false);
    }
  };

  if (isPending || !session?.user) {
    return <main className="grid min-h-[100dvh] place-items-center text-[var(--muted)] text-[var(--text-sm)]">{t.loading}</main>;
  }
  const uname = session.user.name || session.user.email?.split('@')[0] || 'User';

  return (
    <WorkspaceShell active="/skills" user={{ name: uname, email: session.user.email }} hideHeader>
      <section className="nw-content nw-page-content">
        <WorkspacePageHeader eyebrow={t.eyebrow} title={t.title} description={t.subtitle} actions={<Button type="button" onClick={() => setDraft({ name: '', text: '', on: true })}>{t.add}</Button>} />
        <div className="nf-wm">
          <div className="nf-wm-import">
            <Input value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder={t.urlPh} className="flex-1" aria-label={t.urlPh} />
            <Button type="button" variant="ghost" loading={importing} onClick={() => void doImport()}>{t.import}</Button>
          </div>
          {error && <p className="nf-wm-error">{error}</p>}
          {draft && (
            <div className="nf-wm-form">
              <div className="flex flex-col gap-3">
                <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={t.namePh} aria-label={t.namePh} />
                <textarea value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} placeholder={t.textPh} rows={6} aria-label={t.textPh} className="ui-textarea" />
                <label className="nf-wm-toggle">
                  <Switch checked={draft.on} onCheckedChange={(v) => setDraft({ ...draft, on: v })} />
                  {t.enabled}
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={save}>{t.save}</Button>
                  <Button type="button" variant="ghost" onClick={() => setDraft(null)}>{t.cancel}</Button>
                </div>
              </div>
            </div>
          )}
          <ul className="nf-wm-list">
            {ready && items.length === 0 && !draft && <li className="nf-wm-empty">{t.empty}</li>}
            {items.map((s) => (
              <li key={s.id} className="nf-wm-card">
                <div className="nf-wm-copy">
                  <h2>{s.name}</h2>
                  <p className="nf-wm-body is-clamp">{s.text}</p>
                  {s.source && <p className="nf-wm-meta">{s.source}</p>}
                </div>
                <div className="nf-wm-side">
                  <Switch checked={!!s.on} onCheckedChange={() => setItems(upsertSkill({ ...s, on: !s.on, updatedAt: Date.now() }))} label={t.enabled} />
                  <div className="nf-wm-actions">
                    <button type="button" className="nf-wm-link" onClick={() => setDraft({ id: s.id, name: s.name, text: s.text, on: !!s.on })}>{t.edit}</button>
                    <button type="button" className="nf-wm-link is-danger" onClick={() => { if (window.confirm(t.confirmDelete)) setItems(deleteSkill(s.id)); }}>{t.remove}</button>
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
