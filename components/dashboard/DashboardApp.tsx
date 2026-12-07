'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import './dashboard.css';

type LocalMessage = {
  role?: string;
  content?: string;
  stats?: { inTok?: number; outTok?: number; ms?: number; via?: string };
};
type LocalChat = { id: string; title: string; messages?: LocalMessage[]; jobStatus?: string };
type LocalConnection = { on?: boolean; models?: Array<{ ok?: boolean | null }> };

function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

export default function DashboardApp() {
  const { data: session, isPending } = authClient.useSession();
  const [chats, setChats] = useState<LocalChat[]>([]);
  const [connections, setConnections] = useState<LocalConnection[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setChats(readLocal<LocalChat[]>('nf-chats', []));
    setConnections(readLocal<LocalConnection[]>('nf-conns', []));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fdashboard');
  }, [isPending, session]);

  const metrics = useMemo(() => {
    const messages = chats.flatMap((chat) => chat.messages ?? []);
    const tokens = messages.reduce((total, message) => total + (message.stats?.inTok ?? 0) + (message.stats?.outTok ?? 0), 0);
    const activeConnections = connections.filter((connection) => connection.on && connection.models?.some((model) => model.ok === true)).length;
    return { chats: chats.length, messages: messages.length, tokens, activeConnections };
  }, [chats, connections]);

  if (isPending || !session?.user) {
    return <main className='nd-loading'><span className='nd-loader' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';
  const initials = name.trim().slice(0, 1).toUpperCase();
  const recent = chats.slice(0, 5);

  return (
    <main className='nd-shell'>
      <header className='nd-topbar'>
        <Link href='/ai' className='nd-brand'><Logo className='nd-logo' /><span>Neftis</span></Link>
        <div className='nd-top-actions'>
          <Link href='/ai' className='nd-top-link'><Icon name='plus' />Chat baru</Link>
          <Link href='/settings' className='nd-icon-link' aria-label='Pengaturan'><Icon name='personality' /></Link>
          <span className='nd-avatar' title={name}>{initials}</span>
        </div>
      </header>

      <div className='nd-layout'>
        <aside className='nd-sidebar'>
          <div className='nd-user-card'>
            <span className='nd-avatar nd-avatar-large'>{initials}</span>
            <div className='nd-user-meta'><strong>{name}</strong><span>{session.user.email}</span></div>
          </div>
          <nav className='nd-nav'>
            <Link className='is-active' href='/dashboard'><Icon name='spark' />Ringkasan</Link>
            <Link href='/activity'><Icon name='chat' />Activity</Link>
            <Link href='/projects'><Icon name='doc' />Projects</Link>
            <Link href='/ai'><Icon name='chat' />AI Workspace</Link>
            <Link href='/models'><Icon name='plug' />API & model</Link>
            <Link href='/settings'><Icon name='personality' />Pengaturan</Link>
          </nav>
          <div className='nd-sidebar-foot'><span className='nd-status-dot' />Workspace pribadi</div>
        </aside>

        <section className='nd-content'>
          <div className='nd-heading'>
            <div><p className='nd-eyebrow'>NEFTIS / ACCOUNT</p><h1>Selamat datang, {name.split(' ')[0]}.</h1><p>Aktivitas dan koneksi AI dalam satu tempat.</p></div>
            <Link href='/ai' className='nd-primary'><Icon name='plus' />Mulai percakapan</Link>
          </div>

          <div className='nd-metrics'>
            <article className='nd-metric'><span>Percakapan</span><strong>{loaded ? metrics.chats : '—'}</strong><small>Riwayat di perangkat ini</small></article>
            <article className='nd-metric'><span>Pesan</span><strong>{loaded ? metrics.messages : '—'}</strong><small>Total pesan tersimpan</small></article>
            <article className='nd-metric'><span>Token tercatat</span><strong>{loaded ? metrics.tokens.toLocaleString() : '—'}</strong><small>Dari respons yang menyertakan statistik</small></article>
            <article className='nd-metric'><span>Koneksi aktif</span><strong>{loaded ? metrics.activeConnections : '—'}</strong><small>Provider dengan model terverifikasi</small></article>
          </div>

          <div className='nd-columns'>
            <section className='nd-panel nd-recent'>
              <div className='nd-panel-head'><div><h2>Percakapan terbaru</h2><p>Lanjutkan pekerjaan terakhir.</p></div><Link href='/ai'>Lihat semua <Icon name='chevron' /></Link></div>
              {recent.length ? <div className='nd-chat-list'>{recent.map((chat) => {
                const last = chat.messages?.[chat.messages.length - 1];
                return <Link href={'/ai?chat=' + encodeURIComponent(chat.id)} key={chat.id} className='nd-chat-row'><span className='nd-chat-mark'><Icon name='chat' /></span><span className='nd-chat-copy'><strong>{chat.title || 'Percakapan'}</strong><small>{(last?.content || 'Belum ada pesan').slice(0, 92)}</small></span><Icon name='chevron' /></Link>;
              })}</div> : <div className='nd-empty'><span className='nd-empty-mark'><Icon name='chat' /></span><strong>Belum ada percakapan</strong><p>Mulai chat pertamamu di Neftis.</p><Link href='/ai'>Buka AI Workspace <Icon name='chevron' /></Link></div>}
            </section>

            <section className='nd-panel nd-shortcuts'>
              <div className='nd-panel-head'><div><h2>Akses cepat</h2><p>Kelola workspace.</p></div></div>
              <Link href='/models' className='nd-shortcut'><span><Icon name='plug' /></span><div><strong>API dan model</strong><small>Atur koneksi, model, dan fallback.</small></div><Icon name='chevron' /></Link>
              <Link href='/settings' className='nd-shortcut'><span><Icon name='user' /></span><div><strong>AI preferences</strong><small>Atur gaya respons dan perilaku assistant.</small></div><Icon name='chevron' /></Link>
              <Link href='/skills' className='nd-shortcut'><span><Icon name='spark' /></span><div><strong>Skills</strong><small>Kelola instruksi AI yang dapat digunakan ulang.</small></div><Icon name='chevron' /></Link>\n              <Link href='/connectors' className='nd-shortcut'><span><Icon name='server' /></span><div><strong>Connectors</strong><small>Kelola server MCP yang terhubung.</small></div><Icon name='chevron' /></Link>
            </section>
          </div>
          <p className='nd-footnote'>Statistik percakapan dan token dihitung dari riwayat lokal yang tersedia di browser ini.</p>
        </section>
      </div>
    </main>
  );
}
