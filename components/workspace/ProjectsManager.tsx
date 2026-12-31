'use client';

import { useCallback, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth/client';
import { AppShell } from '@/components/shell';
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
    <AppShell user={{ name: uname, email: session.user.email }} title={t.title}>
      <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
        <p className="text-[10px] font-semibold uppercase tracking-[var(--tracking-wide)] text-[var(--muted)]">{t.eyebrow}</p>
        <h1 className="mt-1 text-[var(--text-lg)] font-semibold">{t.title}</h1>
        <p className="mt-1 text-[var(--text-sm)] text-[var(--text-secondary)]">{t.subtitle}</p>
        <div className="mt-5"><Button type="button" onClick={() => setDraft(emptyDraft())}>{t.add}</Button></div>
        {draft && (
          <div className="mt-4 rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="flex flex-col gap-3">
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={t.namePh} />
              <Input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder={t.descPh} />
              <textarea value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} placeholder={t.instrPh} rows={5}
                className="w-full rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--text-sm)] outline-none focus:border-[var(--accent)]" />
              <div className="flex gap-2">
                <Button type="button" onClick={save}>{t.save}</Button>
                <Button type="button" variant="ghost" onClick={() => setDraft(null)}>{t.cancel}</Button>
              </div>
            </div>
          </div>
        )}
        <ul className="mt-6 flex flex-col gap-3">
          {ready && items.length === 0 && !draft && (
            <li className="rounded-[var(--radius-md)] border border-dashed border-[var(--line)] px-4 py-8 text-center text-[var(--text-sm)] text-[var(--muted)]">{t.empty}</li>
          )}
          {items.map((p) => (
            <li key={p.id} className="rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-medium text-[var(--text)]">{p.name}</h2>
                  {p.description && <p className="mt-0.5 text-[var(--text-sm)] text-[var(--text-secondary)]">{p.description}</p>}
                  {p.instructions && <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-[var(--text-xs)] text-[var(--muted)]">{p.instructions}</p>}
                  <p className="mt-2 text-[10px] text-[var(--muted)]">{t.chats}: {p.chatIds.length || t.none} · {t.files}: {p.files.length || t.none}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" className="text-[var(--text-xs)] text-[var(--accent)]" onClick={() => setDraft({ id: p.id, name: p.name, description: p.description, instructions: p.instructions, chatIds: [...p.chatIds], files: [...p.files] })}>{t.edit}</button>
                  <button type="button" className="text-[var(--text-xs)] text-[var(--muted)] hover:text-red-500" onClick={() => { if (window.confirm(t.confirmDelete)) setItems(deleteProject(p.id)); }}>{t.remove}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
