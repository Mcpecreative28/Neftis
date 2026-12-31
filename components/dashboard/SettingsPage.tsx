'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon } from '@/components/chat/icons';
import WorkspaceShell, { BentoGrid, BentoPanel, WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { ACCENT_OPTIONS, useTheme, type ThemeMode } from '@/components/theme/ThemeProvider';
import PalettePicker from '@/components/theme/PalettePicker';
import { HOLIDAY_STORAGE_KEY, holidayDecision, isHolidayWindow } from '@/lib/holiday';
import './settings-page.css';


const settingsId: Record<string, string> = {
  'Personality':'Kepribadian','Gaya respons, konteks pengguna, dan instruksi khusus.':'Response style, user context and custom instructions.','Connectors':'Konektor','Hubungkan server MCP dan kelola tools eksternal.':'Connect MCP servers and manage external tools.','Skills':'Skills','Buat dan aktifkan instruksi modular untuk AI.':'Create and enable reusable AI instructions.','Plugins':'Plugin','Atur perilaku bawaan asisten Neftis.':'Configure Neftis assistant tools.','API keys':'API key','Hubungkan provider dan verifikasi akses.':'Connect providers and verify access.','Model Library':'Pustaka model','Pilih model aktif dan lihat model terverifikasi.':'Choose the active model and view verified models.','Memory network':'Jaringan memori','Lihat relasi dari percakapan, proyek, dan skills.':'Explore relationships between chats, projects and skills.',
  'ACCOUNT':'AKUN','Overview':'Ringkasan','Activity':'Aktivitas','Projects':'Proyek','Artifacts':'Artefak','AI workspace':'Ruang kerja AI','Settings':'Pengaturan','WORKSPACE / ACCOUNT':'RUANG KERJA / AKUN','Pengaturan asisten dan koneksi dalam satu tempat.':'Assistant and connection settings in one place.','Assistant setup':'Pengaturan asisten','Setiap bagian memiliki pengaturan dan statusnya sendiri.':'Each area has its own settings and status.','Preferensi Personality dan perilaku asisten tetap tersimpan melalui pengaturan AI Workspace pada perangkat ini.':'Personality preferences and assistant behavior are saved through AI Workspace settings on this device.',
  'Language':'Bahasa','Appearance':'Tampilan','Theme':'Tema','Accent color':'Warna aksen','System':'Sistem','Light':'Terang','Dark':'Gelap','System language':'Bahasa sistem','Follow this device automatically':'Ikuti bahasa perangkat secara otomatis','English':'Inggris','Indonesia':'Indonesia','Language preference':'Preferensi bahasa','Holiday theme':'Tema Natal','Show seasonal accents while the holiday window is open.':'Tampilkan aksen musiman selama jendela Natal aktif.','On':'Aktif','Off':'Mati','Your interface language follows your device unless you choose a language here.':'Bahasa antarmuka mengikuti perangkat kecuali kamu memilih bahasa di sini.',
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
  const [holidayOn, setHolidayOn] = useState(false);
  const [inWindow, setInWindow] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem(HOLIDAY_STORAGE_KEY);
        setInWindow(isHolidayWindow(new Date()));
        setHolidayOn(holidayDecision(new Date(), stored) === 'on');
      } catch { /* optional */ }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const toggleHoliday = (next: boolean) => {
    try {
      localStorage.setItem(HOLIDAY_STORAGE_KEY, next ? 'on' : 'off');
    } catch { /* optional */ }
    setHolidayOn(next);
    if (next && isHolidayWindow(new Date())) {
      document.documentElement.dataset.holiday = 'xmas';
    } else {
      document.documentElement.removeAttribute('data-holiday');
    }
  };

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fsettings');
  }, [isPending, session]);

  if (isPending || !session?.user) {
    return <main className='ns-loading'><span className='ns-spinner' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';

  return (
    <WorkspaceShell className='ns-shell' active='/settings' user={{ name, email: session.user.email }} hideHeader>
      <section className='ns-content ns-page-content'>
          <WorkspacePageHeader eyebrow={settingsText(locale, 'WORKSPACE / ACCOUNT')} title={settingsText(locale, 'Settings')} description={settingsText(locale, 'Pengaturan asisten dan koneksi dalam satu tempat.')} />
          <BentoGrid className='ns-bento-grid'>
          <BentoPanel span={12} className='ns-section'>
            <div className='ns-section-heading'><div><h2>{settingsText(locale, 'Assistant setup')}</h2><p>{settingsText(locale, 'Setiap bagian memiliki pengaturan dan statusnya sendiri.')}</p></div></div>
            <BentoGrid className='ns-links'>
              {areas.map((area) => (
                <Link href={area.href} key={area.href} className='ws-bento-card' data-span={4}>
                  <span><Icon name={area.icon} /><span><strong>{settingsText(locale, area.title)}</strong><small>{settingsText(locale, area.detail)}</small></span></span>
                  <Icon name='chevron' />
                </Link>
              ))}
            </BentoGrid>
          </BentoPanel>
          <BentoPanel span={7} className='ns-section ns-appearance'>
            <div className='ns-section-heading'><div><h2>{settingsText(locale, 'Appearance')}</h2><p>{settingsText(locale, 'Theme')}</p></div></div>
            <div className='ns-theme-options' role='group' aria-label={settingsText(locale, 'Theme')}>
              {(['system','light','dark'] as ThemeMode[]).map((value) => (
                <button key={value} type='button' className={theme === value ? 'is-active' : ''} aria-pressed={theme === value} onClick={() => setTheme(value)}>
                  <Icon name={value === 'system' ? 'monitor' : value === 'light' ? 'sun' : 'moon'} />
                  <span>{settingsText(locale, value === 'system' ? 'System' : value === 'light' ? 'Light' : 'Dark')}</span>
                </button>
              ))}
            </div>
            <PalettePicker />
            <div className='ns-accent-heading'><strong>{settingsText(locale, 'Accent color')}</strong><span>{ACCENT_OPTIONS.find((item) => item.id === accent)?.label ?? (locale === 'id' ? 'Bawaan gaya tema' : 'Theme default')}</span></div>
            <div className='ns-accent-options' role='group' aria-label={settingsText(locale, 'Accent color')}>
              {ACCENT_OPTIONS.map((item) => (
                <button key={item.id} type='button' className={accent === item.id ? 'is-active' : ''} aria-label={item.label} aria-pressed={accent === item.id} title={item.label} style={{ '--ns-swatch': item.dark } as CSSProperties} onClick={() => setAccent(item.id)} />
              ))}
            </div>
            {inWindow && (
              <div className='ns-holiday-row' style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <strong>{settingsText(locale, 'Holiday theme')}</strong>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>{settingsText(locale, 'Show seasonal accents while the holiday window is open.')}</p>
                </div>
                <button type='button' className={holidayOn ? 'is-active' : ''} aria-pressed={holidayOn} onClick={() => toggleHoliday(!holidayOn)}>
                  {settingsText(locale, holidayOn ? 'On' : 'Off')}
                </button>
              </div>
            )}
          </BentoPanel>
          <BentoPanel span={5} className='ns-section ns-language'><div className='ns-section-heading'><div><h2>{settingsText(locale, 'Language preference')}</h2><p>{settingsText(locale, 'Your interface language follows your device unless you choose a language here.')}</p></div></div><label>{settingsText(locale, 'Language')}<select value={preference} onChange={(event) => setPreference(event.target.value as 'system' | 'id' | 'en')}><option value='system'>{settingsText(locale, 'Follow this device automatically')}</option><option value='id'>Indonesia</option><option value='en'>English</option></select></label></BentoPanel>
          </BentoGrid>
          <p className='ns-footnote'>{settingsText(locale, 'Preferensi Personality dan perilaku asisten tetap tersimpan melalui pengaturan AI Workspace pada perangkat ini.')}</p>
        </section>
    </WorkspaceShell>
  );
}
