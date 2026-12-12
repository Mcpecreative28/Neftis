'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { ACCENT_OPTIONS, useTheme, type ThemeMode } from '@/components/theme/ThemeProvider';
import './settings-page.css';


const settingsId: Record<string, string> = {
  'Personality':'Kepribadian','Gaya respons, konteks pengguna, dan instruksi khusus.':'Response style, user context and custom instructions.','Connectors':'Konektor','Hubungkan server MCP dan kelola tools eksternal.':'Connect MCP servers and manage external tools.','Skills':'Skills','Buat dan aktifkan instruksi modular untuk AI.':'Create and enable reusable AI instructions.','Plugins':'Plugin','Atur perilaku bawaan asisten Neftis.':'Configure Neftis assistant tools.','API keys':'API key','Hubungkan provider dan verifikasi akses.':'Connect providers and verify access.','Model Library':'Pustaka model','Pilih model aktif dan lihat model terverifikasi.':'Choose the active model and view verified models.','Memory network':'Jaringan memori','Lihat relasi dari percakapan, proyek, dan skills.':'Explore relationships between chats, projects and skills.',
  'ACCOUNT':'AKUN','Overview':'Ringkasan','Activity':'Aktivitas','Projects':'Proyek','Artifacts':'Artefak','AI workspace':'Ruang kerja AI','Settings':'Pengaturan','WORKSPACE / ACCOUNT':'RUANG KERJA / AKUN','Pengaturan asisten dan koneksi dalam satu tempat.':'Assistant and connection settings in one place.','Assistant setup':'Pengaturan asisten','Setiap bagian memiliki pengaturan dan statusnya sendiri.':'Each area has its own settings and status.','Preferensi Personality dan perilaku asisten tetap tersimpan melalui pengaturan AI Workspace pada perangkat ini.':'Personality preferences and assistant behavior are saved through AI Workspace settings on this device.',
  'Language':'Bahasa','Appearance':'Tampilan','Theme':'Tema','Accent color':'Warna aksen','System':'Sistem','Light':'Terang','Dark':'Gelap','System language':'Bahasa sistem','Follow this device automatically':'Ikuti bahasa perangkat secara otomatis','English':'Inggris','Indonesia':'Indonesia','Language preference':'Preferensi bahasa','Your interface language follows your device unless you choose a language here.':'Bahasa antarmuka mengikuti perangkat kecuali kamu memilih bahasa di sini.',
};
function settingsText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return settingsId[value] ?? value;
  return Object.entries(settingsId).find(([, indonesian]) => indonesian === value)?.[0] ?? value;
}

const areas = [
  { href: '/personality', icon: 'personality', title: 'Personality', detail: 'Gaya respons, konteks pengguna, dan instruksi khusus.' },
  { href: '/connectors', icon: 'server', title: 'Connectors', detail: 'Hubungkan server MCP dan kelola tools eksternal.' },
  { href: '/skills', icon: 'spark', title: 'Skills', detail: 'Buat dan aktifkan instruksi modular untuk AI.' },
  { href: '/plugins', icon: 'puzzle', title: 'Plugins', detail: 'Atur perilaku bawaan asisten Neftis.' },
  { href: '/providers', icon: 'key', title: 'API keys', detail: 'Hubungkan provider dan verifikasi akses.' },
  { href: '/models', icon: 'network', title: 'Model Library', detail: 'Pilih model aktif dan lihat model terverifikasi.' },
  { href: '/memory', icon: 'network', title: 'Memory network', detail: 'Lihat relasi dari percakapan, proyek, dan skills.' },
] as const;

export default function SettingsPage() {
  const { locale, preference, setPreference } = useLocale();
  const { theme, accent, setTheme, setAccent } = useTheme();
  const { data: session, isPending } = authClient.useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
        <div className='ns-top-right'><span>{name}</span><Link href='/dashboard' aria-label={settingsText(locale, 'Overview')}><Icon name='dashboard' /></Link><button type='button' className='ns-menu-trigger' aria-label={settingsText(locale, 'Open workspace navigation')} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}><Icon name='menu' /></button></div>
      </header>
      {mobileMenuOpen && <nav className='ns-mobile-menu' aria-label='Workspace navigation'><Link href='/dashboard'>Overview</Link><Link href='/activity'>Activity</Link><Link href='/projects'>Projects</Link><Link href='/artifacts'>Artifacts</Link><Link href='/ai'>AI workspace</Link><Link href='/providers'>API keys</Link><Link href='/models'>Model Library</Link><Link href='/personality'>Personality</Link><Link href='/connectors'>Connectors</Link><Link href='/skills'>Skills</Link><Link href='/plugins'>Plugins</Link><Link href='/memory'>Memory network</Link></nav>}
      <div className='ns-layout'>
        <aside className='ns-sidebar'>
          <p>{settingsText(locale, 'ACCOUNT')}</p>
          <nav>
            <Link href='/dashboard'><Icon name='dashboard' />{settingsText(locale, 'Overview')}</Link>
            <Link href='/activity'><Icon name='chat' />{settingsText(locale, 'Activity')}</Link>
            <Link href='/projects'><Icon name='doc' />{settingsText(locale, 'Projects')}</Link>
            <Link href='/settings' className='active'><Icon name='personality' />{settingsText(locale, 'Settings')}</Link>
            <Link href='/ai'><Icon name='spark' />{settingsText(locale, 'AI workspace')}</Link>
          </nav>
          <div className='ns-account'><span className='ns-avatar'>{name.slice(0, 1).toUpperCase()}</span><div><strong>{name}</strong><small>{session.user.email}</small></div></div>
        </aside>

        <section className='ns-content'>
          <div className='ns-heading'>
            <div><p>{settingsText(locale, 'WORKSPACE / ACCOUNT')}</p><h1>{settingsText(locale, 'Settings')}</h1><span>{settingsText(locale, 'Pengaturan asisten dan koneksi dalam satu tempat.')}</span></div>
          </div>
          <section className='ns-section'>
            <div className='ns-section-heading'><div><h2>{settingsText(locale, 'Assistant setup')}</h2><p>{settingsText(locale, 'Setiap bagian memiliki pengaturan dan statusnya sendiri.')}</p></div></div>
            <div className='ns-links'>
              {areas.map((area) => (
                <Link href={area.href} key={area.href}>
                  <span><Icon name={area.icon} /><span><strong>{settingsText(locale, area.title)}</strong><small>{settingsText(locale, area.detail)}</small></span></span>
                  <Icon name='chevron' />
                </Link>
              ))}
            </div>
          </section>
          <section className='ns-section ns-appearance'>
            <div className='ns-section-heading'><div><h2>{settingsText(locale, 'Appearance')}</h2><p>{settingsText(locale, 'Theme')}</p></div></div>
            <div className='ns-theme-options' role='group' aria-label={settingsText(locale, 'Theme')}>
              {(['system','light','dark'] as ThemeMode[]).map((value) => (
                <button key={value} type='button' className={theme === value ? 'is-active' : ''} aria-pressed={theme === value} onClick={() => setTheme(value)}>
                  <Icon name={value === 'system' ? 'monitor' : value === 'light' ? 'sun' : 'moon'} />
                  <span>{settingsText(locale, value === 'system' ? 'System' : value === 'light' ? 'Light' : 'Dark')}</span>
                </button>
              ))}
            </div>
            <div className='ns-accent-heading'><strong>{settingsText(locale, 'Accent color')}</strong><span>{ACCENT_OPTIONS.find((item) => item.id === accent)?.label}</span></div>
            <div className='ns-accent-options' role='group' aria-label={settingsText(locale, 'Accent color')}>
              {ACCENT_OPTIONS.map((item) => (
                <button key={item.id} type='button' className={accent === item.id ? 'is-active' : ''} aria-label={item.label} aria-pressed={accent === item.id} title={item.label} style={{ '--ns-swatch': item.dark } as CSSProperties} onClick={() => setAccent(item.id)} />
              ))}
            </div>
          </section>
          <section className='ns-section ns-language'><div className='ns-section-heading'><div><h2>{settingsText(locale, 'Language preference')}</h2><p>{settingsText(locale, 'Your interface language follows your device unless you choose a language here.')}</p></div></div><label>{settingsText(locale, 'Language')}<select value={preference} onChange={(event) => setPreference(event.target.value as 'system' | 'id' | 'en')}><option value='system'>{settingsText(locale, 'Follow this device automatically')}</option><option value='id'>Indonesia</option><option value='en'>English</option></select></label></section><p className='ns-footnote'>{settingsText(locale, 'Preferensi Personality dan perilaku asisten tetap tersimpan melalui pengaturan AI Workspace pada perangkat ini.')}</p>
        </section>
      </div>
    </main>
  );
}
