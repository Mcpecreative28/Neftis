'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import './workspace-pages.css';

type Message = { role?: string; content?: string; stats?: { inTok?: number; outTok?: number } };
type Chat = { id: string; title?: string; messages?: Message[]; createdAt?: string | number; updatedAt?: string | number };
type Project = { id: string; name: string; description: string; createdAt: number; chatIds?: string[]; instructions?: string };
type Artifact = { id: string; name: string; content: string; createdAt: number };


const workspaceId: Record<string, string> = {
  'Workspace':'Ruang kerja','WORKSPACE / HISTORY':'RUANG KERJA / RIWAYAT','WORKSPACE / ORGANIZATION':'RUANG KERJA / ORGANISASI','WORKSPACE / OUTPUTS':'RUANG KERJA / HASIL',
  'Overview':'Ringkasan','Activity':'Aktivitas','Projects':'Proyek','Artifacts':'Artefak','AI Workspace':'Ruang kerja AI','API keys':'API key','Model Library':'Pustaka model','Personality':'Kepribadian','Connectors':'Konektor','Skills':'Skills','Plugins':'Plugin','Settings':'Pengaturan','Memory network':'Jaringan memori',
  'Ringkasan':'Overview','Riwayat':'Activity','Projects':'Projects','Artifacts':'Artifacts','AI Workspace':'AI workspace','API keys':'API keys','Model Library':'Model Library','Personality':'Personality','Connectors':'Connectors','Skills':'Skills','Plugins':'Plugins','Settings':'Settings',
  'Riwayat percakapan':'Conversation history','Aktivitas yang tersimpan di browser ini.':'Activity saved in this browser.','Percakapan tanpa judul':'Untitled conversation','Belum ada pesan':'No messages yet','Belum ada aktivitas':'No activity yet','Percakapan yang kamu mulai akan muncul di sini.':'Conversations you start will appear here.','Mulai percakapan':'Start a conversation',
  'Ruang kerja proyek':'Project workspace','Kumpulkan percakapan dan pekerjaan berdasarkan tujuan.':'Organize conversations and work by goal.','Proyek baru':'New project','Nama proyek':'Project name','Deskripsi':'Description','Instruksi proyek':'Project instructions','Tujuan proyek':'Project goal','Konteks, aturan, dan preferensi yang harus dipakai AI di proyek ini':'Context, rules and preferences for the AI in this project','Batal':'Cancel','Simpan perubahan':'Save changes','Buat proyek':'Create project','Belum ada deskripsi.':'No description yet.','conversation':'conversation','conversations linked':'conversations linked','Buka proyek':'Open project','Belum ada proyek':'No projects yet','Buat ruang pertama untuk mengatur pekerjaanmu.':'Create your first space to organize your work.','Cognee memory':'Cognee memory','Import':'Import','Export':'Export','Simpan file dari hasil percakapan.':'Files saved from conversation results.','File yang disimpan dari hasil percakapan.':'Files saved from conversation results.','Cari artefak…':'Search artifacts…','Cari artefak':'Search artifacts','File kosong':'Empty file','Unduh':'Download','Hapus':'Delete','Tidak ada hasil':'No results','Belum ada artefak':'No artifacts yet','Simpan file dari jawaban Neftis untuk mengumpulkannya di sini.':'Save files from Neftis responses to collect them here.','Buka chat':'Open chat',
  'Saved artifacts':'Saved artifacts','Create a new project':'Create a new project','Waktu tidak tersedia':'Time unavailable',
};
function workspaceText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return workspaceId[value] ?? value;
  const reverse = Object.entries(workspaceId).find(([, translated]) => translated === value);
  return reverse?.[0] ?? value;
}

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
  const { locale } = useLocale();
  const { data: session, isPending } = authClient.useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
        <div className='nw-top-actions'><span className='nw-user'>{name}</span><Link href='/settings' aria-label={workspaceText(locale, 'Settings')} className='nw-icon-link'><Icon name='personality' /></Link><button type='button' aria-label='Buka navigasi' aria-expanded={mobileMenuOpen} className='nw-icon-link nw-menu-trigger' onClick={() => setMobileMenuOpen((open) => !open)}><Icon name='menu' /></button></div>
        {mobileMenuOpen && <nav className='nw-mobile-menu' aria-label='Navigasi workspace'>
          {[['/dashboard','Overview'],['/ai','AI Workspace'],['/activity','Activity'],['/projects','Projects'],['/artifacts','Artifacts'],['/providers','API keys'],['/models','Model Library'],['/personality','Personality'],['/connectors','Connectors'],['/skills','Skills'],['/plugins','Plugins'],['/settings','Settings']].map(([href,label]) => <Link key={href} href={href}>{workspaceText(locale, label)}</Link>)}
        </nav>}
      </header>
      <div className='nw-layout'>
        <aside className='nw-sidebar'>
          <div className='nw-side-label'>{workspaceText(locale, 'Workspace').toUpperCase()}</div>
          <nav>
            <Link href='/dashboard' ><Icon name='dashboard' />{workspaceText(locale, 'Overview')}</Link>
            <Link href='/activity' className={title === 'Activity' ? 'active' : ''} ><Icon name='chat' />{workspaceText(locale, 'Activity')}</Link>
            <Link href='/projects' className={title === 'Projects' ? 'active' : ''} ><Icon name='doc' />{workspaceText(locale, 'Projects')}</Link>
            <Link href='/artifacts' className={title === 'Artifacts' ? 'active' : ''} ><Icon name='layers' />{workspaceText(locale, 'Artifacts')}</Link>
            <Link href='/ai' ><Icon name='spark' />{workspaceText(locale, 'AI Workspace')}</Link>
            <Link href='/providers' ><Icon name='key' />{workspaceText(locale, 'API keys')}</Link>
            <Link href='/models' ><Icon name='network' />{workspaceText(locale, 'Model Library')}</Link>
            <Link href='/memory' ><Icon name='network' />{workspaceText(locale, 'Memory network')}</Link>
            <Link href='/settings' ><Icon name='personality' />{workspaceText(locale, 'Settings')}</Link>
          </nav>
          <div className='nw-side-foot'><span />{session.user.email}</div>
        </aside>
        <section className='nw-content'>
          <div className='nw-heading'><div><p>{eyebrow}</p><h1>{title}</h1></div></div>
          {children}
        </section>
      </div>
    </main>
  );
}

export function ActivityPage() {
  const { locale } = useLocale();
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
      <div className='nw-panel-head'><div><h2>{workspaceText(locale, 'Riwayat percakapan')}</h2><p>{workspaceText(locale, 'Aktivitas yang tersimpan di browser ini.')}</p></div><span className='nw-count'>{rows.length}</span></div>
      {rows.length ? <div className='nw-list'>{rows.map((chat) => <Link key={chat.id} href={'/ai?chat=' + encodeURIComponent(chat.id)} className='nw-row'>
        <span className='nw-row-icon'><Icon name='chat' /></span><span className='nw-row-copy'><strong>{chat.title || workspaceText(locale, 'Percakapan tanpa judul')}</strong><small>{(chat.last?.content || workspaceText(locale, 'Belum ada pesan')).slice(0, 120)}</small></span><time>{dateLabel(chat.date)}</time><Icon name='chevron' />
      </Link>)}</div> : <div className='nw-empty'><Icon name='chat' /><strong>{workspaceText(locale, 'Belum ada aktivitas')}</strong><p>{workspaceText(locale, 'Percakapan yang kamu mulai akan muncul di sini.')}</p><Link href='/ai'>{workspaceText(locale, 'Mulai percakapan')} <Icon name='chevron' /></Link></div>}
    </section>
  </WorkspaceFrame>;
}

export function ProjectsPage() {
  const { locale } = useLocale();
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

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

  function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    if (editingId) {
      persist(projects.map((project) => project.id === editingId
        ? { ...project, name: cleanName, description: description.trim(), instructions: instructions.trim() }
        : project));
    } else {
      persist([{ id: crypto.randomUUID(), name: cleanName, description: description.trim(), instructions: instructions.trim(), createdAt: Date.now() }, ...projects]);
    }
    setName('');
    setDescription('');
    setInstructions('');
    setEditingId('');
    setCreating(false);
  }

  function editProject(project: Project) {
    setEditingId(project.id);
    setName(project.name);
    setDescription(project.description);
    setInstructions(project.instructions ?? '');
    setCreating(true);
  }

  function exportProjects() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), projects }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'neftis-projects.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importProjects(file?: File) {
    if (!file || file.size > 1_000_000) return;
    try {
      const parsed = JSON.parse(await file.text()) as { projects?: unknown } | unknown;
      const rows = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' && 'projects' in parsed ? (parsed as { projects: unknown }).projects : [];
      if (!Array.isArray(rows)) throw new Error('Format backup proyek tidak valid.');
      const imported = rows.filter((row): row is Record<string, unknown> =>
        Boolean(row && typeof row === 'object' && !Array.isArray(row) && typeof (row as Record<string, unknown>).name === 'string'))
        .slice(0, 100)
        .map((row) => ({
          id: typeof row.id === 'string' && row.id.length <= 100 ? row.id : crypto.randomUUID(),
          name: String(row.name).trim().slice(0, 72),
          description: typeof row.description === 'string' ? row.description.slice(0, 240) : '',
          instructions: typeof row.instructions === 'string' ? row.instructions.slice(0, 4000) : '',
          createdAt: typeof row.createdAt === 'number' && Number.isFinite(row.createdAt) ? row.createdAt : Date.now(),
          chatIds: Array.isArray(row.chatIds) ? row.chatIds.filter((id): id is string => typeof id === 'string').slice(0, 200) : [],
        })).filter((project) => project.name);
      const seen = new Set(projects.map((project) => project.id));
      const additions = imported.filter((project) => {
        if (seen.has(project.id)) return false;
        seen.add(project.id);
        return true;
      });
      persist([...additions, ...projects].slice(0, 200));
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Gagal mengimpor backup proyek.');
    }
  }

  return <WorkspaceFrame title='Projects' eyebrow='WORKSPACE / ORGANIZATION'>
    <section className='nw-panel'>
      <div className='nw-panel-head'><div><h2>{workspaceText(locale, 'Ruang kerja proyek')}</h2><p>{workspaceText(locale, 'Kumpulkan percakapan dan pekerjaan berdasarkan tujuan.')}</p></div><div className='nw-project-toolbar'><Link href='/connectors/cognee' className='nw-secondary' >{workspaceText(locale, 'Cognee memory')}</Link><button className='nw-secondary' onClick={() => importRef.current?.click()}>{workspaceText(locale, 'Import')}</button><input ref={importRef} type='file' accept='application/json,.json' hidden onChange={(event) => { void importProjects(event.target.files?.[0]); event.target.value = ''; }} />{projects.length > 0 && <button className='nw-secondary' onClick={exportProjects}>{workspaceText(locale, 'Export')}</button>}<button className='nw-primary' onClick={() => { setEditingId(''); setName(''); setDescription(''); setInstructions(''); setCreating((value) => !value); }}><Icon name='plus' />{workspaceText(locale, 'Proyek baru')}</button></div></div>
      {creating && <form className='nw-project-form' onSubmit={saveProject}>
        <label>{workspaceText(locale, 'Nama proyek')}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={72} required placeholder={workspaceText(locale, 'Example: Product research')} /></label>
        <label>{workspaceText(locale, 'Deskripsi')}<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={240} rows={2} placeholder={workspaceText(locale, 'Tujuan proyek')} /></label>
        <label>{workspaceText(locale, 'Instruksi proyek')}<textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={4000} rows={4} placeholder={workspaceText(locale, 'Konteks, aturan, dan preferensi yang harus dipakai AI di proyek ini')} /></label>
        <div className='nw-form-actions'><button type='button' className='nw-secondary' onClick={() => { setCreating(false); setEditingId(''); }} >{workspaceText(locale, 'Batal')}</button><button type='submit' className='nw-primary' disabled={!name.trim()}>{workspaceText(locale, editingId ? 'Simpan perubahan' : 'Buat proyek')}</button></div>
      </form>}
      {projects.length ? <div className='nw-project-grid'>{projects.map((project) => <article className='nw-project-card' key={project.id}>
        <div className='nw-project-icon'><Icon name='doc' /></div><div className='nw-project-title'><h3>{project.name}</h3><p>{project.description || workspaceText(locale, 'Belum ada deskripsi.')}</p>{project.instructions && <small className='nw-project-instructions'>{project.instructions}</small>}</div><details className='nw-project-links'><summary>{(project.chatIds ?? []).length} {workspaceText(locale, 'conversations linked')}</summary><div>{chats.slice(0, 20).map((chat) => <label key={chat.id}><input type='checkbox' checked={(project.chatIds ?? []).includes(chat.id)} onChange={(event) => persist(projects.map((item) => item.id !== project.id ? item : { ...item, chatIds: event.target.checked ? [...(item.chatIds ?? []), chat.id] : (item.chatIds ?? []).filter((id) => id !== chat.id) }))} /><span >{chat.title || workspaceText(locale, 'Untitled conversation')}</span></label>)}</div></details><div className='nw-project-foot'><time>{dateLabel(project.createdAt)}</time><button type='button' className='nw-secondary' onClick={() => editProject(project)}>Edit</button><Link href={'/ai?project=' + encodeURIComponent(project.id)} className='nw-project-open' >{workspaceText(locale, 'Buka proyek')}</Link><button aria-label={'Hapus proyek ' + project.name} onClick={() => persist(projects.filter((item) => item.id !== project.id))}><Icon name='trash' /></button></div>
      </article>)}</div> : <div className='nw-empty'><Icon name='doc' /><strong>{workspaceText(locale, 'Belum ada proyek')}</strong><p>{workspaceText(locale, 'Buat ruang pertama untuk mengatur pekerjaanmu.')}</p><button className='nw-text-button' onClick={() => setCreating(true)}>{workspaceText(locale, 'Buat proyek')} <Icon name='chevron' /></button></div>}
    </section>
  </WorkspaceFrame>;
}


export function ArtifactsPage() {
  const { locale } = useLocale();
  const [items, setItems] = useState<Artifact[]>([]);
  const download = (item: Artifact) => {
    const url = URL.createObjectURL(new Blob([item.content], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = item.name;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setItems(readLocal<Artifact[]>('nf-artifacts', [])), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const remove = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    try { localStorage.setItem('nf-artifacts', JSON.stringify(next)); } catch { /* storage may be unavailable */ }
  };
  const visible = items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  return <WorkspaceFrame title='Artifacts' eyebrow='WORKSPACE / OUTPUTS'>
    <section className='nw-panel'>
      <div className='nw-panel-head'><div><h2>{workspaceText(locale, 'Saved artifacts')}</h2><p>{workspaceText(locale, 'File yang disimpan dari hasil percakapan.')}</p></div><span className='nw-count'>{items.length}</span></div>
      <input className='nw-artifact-search' value={query} onChange={(event) => setQuery(event.target.value)} placeholder={workspaceText(locale, 'Cari artefak…')} aria-label={workspaceText(locale, 'Cari artefak')} />
      {visible.length ? <div className='nw-list'>{visible.map((item) => <article className='nw-row' key={item.id}>
        <span className='nw-row-icon'><Icon name='doc' /></span><span className='nw-row-copy'><strong>{item.name}</strong><small>{(item.content || '').slice(0, 110) || workspaceText(locale, 'File kosong')}</small></span><time>{dateLabel(item.createdAt)}</time>
        <button type='button' className='nw-artifact-download' onClick={() => download(item)} >{workspaceText(locale, 'Unduh')}</button>
        <button type='button' className='nw-artifact-remove' aria-label={workspaceText(locale, 'Hapus') + ' ' + item.name} onClick={() => remove(item.id)}><Icon name='trash' /></button>
      </article>)}</div> : <div className='nw-empty'><Icon name='layers' /><strong>{workspaceText(locale, items.length ? 'Tidak ada hasil' : 'Belum ada artefak')}</strong><p>{workspaceText(locale, 'Simpan file dari jawaban Neftis untuk mengumpulkannya di sini.')}</p><Link href='/ai'>{workspaceText(locale, 'Buka chat')} <Icon name='chevron' /></Link></div>}
    </section>
  </WorkspaceFrame>;
}
