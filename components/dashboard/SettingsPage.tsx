'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import './settings-page.css';

const areas = [
  { href: '/personality', icon: 'personality', title: 'Personality', detail: 'Gaya respons, konteks pengguna, dan instruksi khusus.' },
  { href: '/connectors', icon: 'server', title: 'Connectors', detail: 'Hubungkan server MCP dan kelola tools eksternal.' },
  { href: '/skills', icon: 'spark', title: 'Skills', detail: 'Buat dan aktifkan instruksi modular untuk AI.' },
  { href: '/plugins', icon: 'puzzle', title: 'Plugins', detail: 'Atur perilaku bawaan asisten Neftis.' },
  { href: '/providers', icon: 'key', title: 'API connections', detail: 'Hubungkan provider dan verifikasi akses.' },
  { href: '/models', icon: 'network', title: 'Model Library', detail: 'Pilih model aktif dan lihat model terverifikasi.' },
  { href: '/memory', icon: 'network', title: 'Memory network', detail: 'Lihat relasi dari percakapan, proyek, dan skills.' },
] as const;

export default function SettingsPage() {
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fsettings');
  }, [isPending, session]);

  if (isPending || !session?.user) {
    return <main className='ns-loading'><span className='ns-spinner' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';

  return (
    <main className='ns-shell'>
      <header className='ns-topbar'>
        <Link href='/dashboard' className='ns-brand'><Logo className='ns-logo' />Neftis</Link>
        <div className='ns-top-right'><span>{name}</span><Link href='/dashboard' aria-label='Dashboard'><Icon name='dashboard' /></Link></div>
      </header>
      <div className='ns-layout'>
        <aside className='ns-sidebar'>
          <p>ACCOUNT</p>
          <nav>
            <Link href='/dashboard'><Icon name='dashboard' />Overview</Link>
            <Link href='/activity'><Icon name='chat' />Activity</Link>
            <Link href='/projects'><Icon name='doc' />Projects</Link>
            <Link href='/settings' className='active'><Icon name='personality' />Settings</Link>
            <Link href='/ai'><Icon name='spark' />AI workspace</Link>
          </nav>
          <div className='ns-account'><span className='ns-avatar'>{name.slice(0, 1).toUpperCase()}</span><div><strong>{name}</strong><small>{session.user.email}</small></div></div>
        </aside>

        <section className='ns-content'>
          <div className='ns-heading'>
            <div><p>WORKSPACE / ACCOUNT</p><h1>Settings</h1><span>Pengaturan asisten dan koneksi dalam satu tempat.</span></div>
          </div>
          <section className='ns-section'>
            <div className='ns-section-heading'><div><h2>Assistant setup</h2><p>Setiap bagian memiliki pengaturan dan statusnya sendiri.</p></div></div>
            <div className='ns-links'>
              {areas.map((area) => (
                <Link href={area.href} key={area.href}>
                  <span><Icon name={area.icon} /><span><strong>{area.title}</strong><small>{area.detail}</small></span></span>
                  <Icon name='chevron' />
                </Link>
              ))}
            </div>
          </section>
          <p className='ns-footnote'>Preferensi Personality dan perilaku asisten tetap tersimpan melalui pengaturan AI Workspace pada perangkat ini.</p>
        </section>
      </div>
    </main>
  );
}
