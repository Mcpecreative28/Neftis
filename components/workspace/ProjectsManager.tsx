'use client';

import { useCallback, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth/client';
import WorkspaceShell, { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import { Button, Input } from '@/components/ui';
import { deleteProject, listProjects, uid, upsertProject } from '@/lib/workspace/storage';
import type { ProjectItem } from '@/lib/workspace/types';
import { useLocale } from '@/components/i18n/LocaleProvider';

const copy = {
  en: {
    title: 'Projects', eyebrow: 'Workspace', subtitle: 'Group chats with shared instructions and file notes.',
    add: 'New project', save: 'Save', cancel: 'Cancel', edit: 'Edit', remove: 'Delete', empty: 'No projects yet.',
    namePh: 'Project name', descPh: 'Short description', instrPh: 'Instructions for the assistant in this project…',
    chats: 'Linked chats', files: 'Files', none: 'None', confirmDelete: 'Delete this project?', loading: 'Loading…',
  },
  id: {
    title: 'Proyek', eyebrow: 'Ruang kerja', subtitle: 'Kelompokkan chat dengan instruksi dan catatan file bersama.',
    add: 'Proyek baru', save: 'Simpan', cancel: 'Batal', edit: 'Ubah', remove: 'Hapus', empty: 'Belum ada proyek.',
    namePh: 'Nama proyek', descPh: 'Deskripsi singkat', instrPh: 'Instruksi untuk asisten di proyek ini…',
    chats: 'Chat terkait', files: 'File', none: 'Tidak ada', confirmDelete: 'Hapus proyek ini?', loading: 'Memuat…',
  },
} as const;

type Draft = { id?: string; name: string; description: string; instructions: string; chatIds: string[]; files: ProjectItem['files'] };
const emptyDraft = (): Draft => ({ name: '', description: '', instructions: '', chatIds: [], files: [] });

export default function ProjectsManager() {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const { data: session, isPending } = authClient.useSession();
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fprojects');
  }, [isPending, session]);

  useEffect(() => {
    const id = window.setTimeout(() => { setItems(listProjects()); setReady(true); }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const save = useCallback(() => {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return;
    const now = Date.now();
    const item: ProjectItem = {
      id: draft.id ?? uid('proj'), name,
      description: draft.description.trim(), instructions: draft.instructions.trim(),
      chatIds: draft.chatIds, files: draft.files,
      createdAt: draft.id ? items.find((x) => x.id === draft.id)?.createdAt ?? now : now,
      updatedAt: now,
    };
    setItems(upsertProject(item));
    setDraft(null);
  }, [draft, items]);

  if (isPending || !session?.user) {
    return <main className="grid min-h-[100dvh] place-items-center text-[var(--muted)] text-[var(--text-sm)]">{t.loading}</main>;
  }
  const uname = session.user.name || session.user.email?.split('@')[0] || 'User';

  return (
    <WorkspaceShell active="/projects" user={{ name: uname, email: session.user.email }} hideHeader>
      <section className="nw-content nw-page-content">
        <WorkspacePageHeader eyebrow={t.eyebrow} title={t.title} description={t.subtitle} actions={<Button type="button" onClick={() => setDraft(emptyDraft())}>{t.add}</Button>} />
        <div className="nf-wm">
          {draft && (
            <div className="nf-wm-form">
              <div className="flex flex-col gap-3">
                <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={t.namePh} aria-label={t.namePh} />
                <Input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder={t.descPh} aria-label={t.descPh} />
                <textarea value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} placeholder={t.instrPh} rows={5} aria-label={t.instrPh} className="ui-textarea" />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={save}>{t.save}</Button>
                  <Button type="button" variant="ghost" onClick={() => setDraft(null)}>{t.cancel}</Button>
                </div>
              </div>
            </div>
          )}
          <ul className="nf-wm-list">
            {ready && items.length === 0 && !draft && <li className="nf-wm-empty">{t.empty}</li>}
            {items.map((p) => (
              <li key={p.id} className="nf-wm-card">
                <div className="nf-wm-copy">
                  <h2>{p.name}</h2>
                  {p.description && <p className="nf-wm-desc">{p.description}</p>}
                  {p.instructions && <p className="nf-wm-body">{p.instructions}</p>}
                  <p className="nf-wm-meta">{t.chats}: {p.chatIds.length || t.none} · {t.files}: {p.files.length || t.none}</p>
                </div>
                <div className="nf-wm-actions">
                  <button type="button" className="nf-wm-link" onClick={() => setDraft({ id: p.id, name: p.name, description: p.description, instructions: p.instructions, chatIds: [...p.chatIds], files: [...p.files] })}>{t.edit}</button>
                  <button type="button" className="nf-wm-link is-danger" onClick={() => { if (window.confirm(t.confirmDelete)) setItems(deleteProject(p.id)); }}>{t.remove}</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </WorkspaceShell>
  );
}
