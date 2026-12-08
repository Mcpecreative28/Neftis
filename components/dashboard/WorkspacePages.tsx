'use client';

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import './workspace-pages.css';

type Message = { role?: string; content?: string; stats?: { inTok?: number; outTok?: number } };
type Chat = { id: string; title?: string; messages?: Message[]; createdAt?: string | number; updatedAt?: string | number };
type Project = { id: string; name: string; description: string; createdAt: number; chatIds?: string[] };

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

function dateLabel(value?: string | number) {
  if (!value) return 'Waktu tidak tersedia';
  const date = typeof value === 'number' ? new Date(value) : new Date(value);
  return Number.isNaN(date.getTime()) ? 'Waktu tidak tersedia' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function WorkspaceFrame({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fdashboard');
  }, [isPending, session]);

  if (isPending || !session?.user) {
    return <main className='nw-loading'><span className='nw-loader' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';
  return (
    <main className='nw-shell'>
      <header className='nw-topbar'>
        <Link href='/dashboard' className='nw-brand'><Logo className='nw-logo' /><span>Neftis</span></Link>
        <div className='nw-top-actions'><span className='nw-user'>{name}</span><Link href='/settings' aria-label='Pengaturan' className='nw-icon-link'><Icon name='personality' /></Link></div>
      </header>
      <div className='nw-layout'>
        <aside className='nw-sidebar'>
          <div className='nw-side-label'>WORKSPACE</div>
          <nav>
            <Link href='/dashboard'><Icon name='dashboard' />Ringkasan</Link>
            <Link href='/activity' className={title === 'Activity' ? 'active' : ''}><Icon name='chat' />Activity</Link>
            <Link href='/projects' className={title === 'Projects' ? 'active' : ''}><Icon name='doc' />Projects</Link>
            <Link href='/ai'><Icon name='spark' />AI Workspace</Link>
            <Link href='/providers'><Icon name='key' />API connections</Link>
            <Link href='/models'><Icon name='network' />Model Library</Link>
            <Link href='/memory'><Icon name='network' />Memory network</Link>
            <Link href='/settings'><Icon name='personality' />Settings</Link>
          </nav>
          <div className='nw-side-foot'><span />{session.user.email}</div>
        </aside>
        <section className='nw-content'>
          <div className='nw-heading'><div><p>{eyebrow}</p><h1>{title}</h1></div></div>
          <nav className='nw-mobile-nav' aria-label='Workspace'><Link href='/dashboard'>Ringkasan</Link><Link href='/activity'>Activity</Link><Link href='/projects'>Projects</Link><Link href='/settings'>Settings</Link></nav>
          {children}
        </section>
      </div>
    </main>
  );
}

export function ActivityPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  useEffect(() => {
    const timer = window.setTimeout(() => setChats(readLocal<Chat[]>('nf-chats', [])), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const rows = useMemo(() => chats.map((chat, index) => ({
    ...chat,
    index,
    last: chat.messages?.[chat.messages.length - 1],
    date: chat.updatedAt ?? chat.createdAt,
  })).sort((a, b) => {
    const ta = a.date ? new Date(a.date).getTime() : -a.index;
    const tb = b.date ? new Date(b.date).getTime() : -b.index;
    return tb - ta;
  }), [chats]);

  return <WorkspaceFrame title='Activity' eyebrow='WORKSPACE / HISTORY'>
    <section className='nw-panel'>
      <div className='nw-panel-head'><div><h2>Riwayat percakapan</h2><p>Aktivitas yang tersimpan di browser ini.</p></div><span className='nw-count'>{rows.length}</span></div>
      {rows.length ? <div className='nw-list'>{rows.map((chat) => <Link key={chat.id} href={'/ai?chat=' + encodeURIComponent(chat.id)} className='nw-row'>
        <span className='nw-row-icon'><Icon name='chat' /></span><span className='nw-row-copy'><strong>{chat.title || 'Percakapan tanpa judul'}</strong><small>{(chat.last?.content || 'Belum ada pesan').slice(0, 120)}</small></span><time>{dateLabel(chat.date)}</time><Icon name='chevron' />
      </Link>)}</div> : <div className='nw-empty'><Icon name='chat' /><strong>Belum ada aktivitas</strong><p>Percakapan yang kamu mulai akan muncul di sini.</p><Link href='/ai'>Mulai percakapan <Icon name='chevron' /></Link></div>}
    </section>
  </WorkspaceFrame>;
}

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProjects(readLocal<Project[]>('nf-projects', []));
      setChats(readLocal<Chat[]>('nf-chats', []));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function persist(next: Project[]) {
    setProjects(next);
    try { localStorage.setItem('nf-projects', JSON.stringify(next)); } catch { /* storage may be unavailable */ }
  }

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    persist([{ id: crypto.randomUUID(), name: cleanName, description: description.trim(), createdAt: Date.now() }, ...projects]);
    setName('');
    setDescription('');
    setCreating(false);
  }

  return <WorkspaceFrame title='Projects' eyebrow='WORKSPACE / ORGANIZATION'>
    <section className='nw-panel'>
      <div className='nw-panel-head'><div><h2>Ruang kerja proyek</h2><p>Kumpulkan percakapan dan pekerjaan berdasarkan tujuan.</p></div><button className='nw-primary' onClick={() => setCreating((value) => !value)}><Icon name='plus' />Proyek baru</button></div>
      {creating && <form className='nw-project-form' onSubmit={createProject}>
        <label>Nama proyek<input value={name} onChange={(event) => setName(event.target.value)} maxLength={72} required placeholder='Contoh: Riset produk' /></label>
        <label>Deskripsi<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={240} rows={2} placeholder='Tujuan atau konteks proyek (opsional)' /></label>
        <div className='nw-form-actions'><button type='button' className='nw-secondary' onClick={() => setCreating(false)}>Batal</button><button type='submit' className='nw-primary' disabled={!name.trim()}>Buat proyek</button></div>
      </form>}
      {projects.length ? <div className='nw-project-grid'>{projects.map((project) => <article className='nw-project-card' key={project.id}>
        <div className='nw-project-icon'><Icon name='doc' /></div><div className='nw-project-title'><h3>{project.name}</h3><p>{project.description || 'Belum ada deskripsi.'}</p></div><details className='nw-project-links'><summary>{(project.chatIds ?? []).length} conversations linked</summary><div>{chats.slice(0, 20).map((chat) => <label key={chat.id}><input type='checkbox' checked={(project.chatIds ?? []).includes(chat.id)} onChange={(event) => persist(projects.map((item) => item.id !== project.id ? item : { ...item, chatIds: event.target.checked ? [...(item.chatIds ?? []), chat.id] : (item.chatIds ?? []).filter((id) => id !== chat.id) }))} /><span>{chat.title || 'Untitled conversation'}</span></label>)}</div></details><div className='nw-project-foot'><time>{dateLabel(project.createdAt)}</time><button aria-label={'Hapus proyek ' + project.name} onClick={() => persist(projects.filter((item) => item.id !== project.id))}><Icon name='trash' /></button></div>
      </article>)}</div> : <div className='nw-empty'><Icon name='doc' /><strong>Belum ada proyek</strong><p>Buat ruang pertama untuk mengatur pekerjaanmu.</p><button className='nw-text-button' onClick={() => setCreating(true)}>Buat proyek <Icon name='chevron' /></button></div>}
    </section>
  </WorkspaceFrame>;
}
