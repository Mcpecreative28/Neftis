'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import './settings-page.css';

type Preferences = {
  preset: string;
  about: string;
  custom: string;
  plugins: { time: boolean; lang: boolean; brief: boolean };
  maxOut: string;
};
type Thinking = 'off' | 'low' | 'medium' | 'high' | 'max';

const defaults: Preferences = {
  preset: 'default',
  about: '',
  custom: '',
  plugins: { time: true, lang: true, brief: false },
  maxOut: '',
};

const presets = [
  ['default', 'Default'], ['friendly', 'Friendly'], ['concise', 'Concise'],
  ['formal', 'Formal'], ['playful', 'Playful'], ['teacher', 'Teacher'], ['coder', 'Coder'],
] as const;

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem('nf-prefs') || '{}') as Partial<Preferences>;
    return { ...defaults, ...saved, plugins: { ...defaults.plugins, ...saved.plugins } };
  } catch {
    return defaults;
  }
}

function readThinking(): Thinking {
  try {
    const value = localStorage.getItem('nf-think');
    return value === 'low' || value === 'medium' || value === 'high' || value === 'max' ? value : 'off';
  } catch {
    return 'off';
  }
}

export default function SettingsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [prefs, setPrefs] = useState<Preferences>(defaults);
  const [thinking, setThinking] = useState<Thinking>('off');
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fsettings');
  }, [isPending, session]);

  useEffect(() => {
    setPrefs(readPreferences());
    setThinking(readThinking());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem('nf-prefs', JSON.stringify(prefs));
      localStorage.setItem('nf-think', thinking);
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [prefs, thinking, ready]);

  if (isPending || !session?.user || !ready) {
    return <main className='ns-loading'><span className='ns-spinner' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';
  const updatePlugin = (key: keyof Preferences['plugins']) => {
    setPrefs((current) => ({ ...current, plugins: { ...current.plugins, [key]: !current.plugins[key] } }));
  };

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
          <div className='ns-heading'><div><p>WORKSPACE / ACCOUNT</p><h1>Settings</h1><span>Atur cara Neftis bekerja untukmu.</span></div><span className={'ns-save-state ' + (saved ? 'is-saved' : '')}>{saved ? 'Tersimpan' : 'Belum tersimpan'}</span></div>

          <section className='ns-section'>
            <div className='ns-section-heading'><div><h2>AI preferences</h2><p>Preferensi ini digunakan langsung oleh AI Workspace.</p></div></div>
            <div className='ns-field'>
              <label htmlFor='ns-preset'>Response style</label>
              <select id='ns-preset' value={prefs.preset} onChange={(event) => setPrefs({ ...prefs, preset: event.target.value })}>
                {presets.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </div>
            <div className='ns-field'>
              <label htmlFor='ns-about'>About you</label>
              <textarea id='ns-about' rows={3} maxLength={1200} value={prefs.about} onChange={(event) => setPrefs({ ...prefs, about: event.target.value })} placeholder='Context that helps the AI give more relevant answers.' />
            </div>
            <div className='ns-field'>
              <label htmlFor='ns-custom'>Custom instructions</label>
              <textarea id='ns-custom' rows={4} maxLength={3000} value={prefs.custom} onChange={(event) => setPrefs({ ...prefs, custom: event.target.value })} placeholder='Describe how you want the AI to respond.' />
            </div>
            <div className='ns-field'>
              <label htmlFor='ns-thinking'>Reasoning level</label>
              <select id='ns-thinking' value={thinking} onChange={(event) => setThinking(event.target.value as Thinking)}>
                <option value='off'>Off</option><option value='low'>Low</option><option value='medium'>Medium</option><option value='high'>High</option><option value='max'>Maximum</option>
              </select>
            </div>
            <div className='ns-field'>
              <label htmlFor='ns-maxout'>Maximum output tokens</label>
              <input id='ns-maxout' inputMode='numeric' value={prefs.maxOut} onChange={(event) => setPrefs({ ...prefs, maxOut: event.target.value.replace(/[^0-9]/g, '').slice(0, 7) })} placeholder='Provider default' />
            </div>
          </section>

          <section className='ns-section'>
            <div className='ns-section-heading'><div><h2>Assistant behavior</h2><p>Context helpers included in AI requests.</p></div></div>
            <div className='ns-toggle-row'><div><strong>Current date and time</strong><small>Include local time and timezone in the assistant context.</small></div><button type='button' role='switch' aria-label='Current date and time' aria-checked={prefs.plugins.time} className={'ns-switch ' + (prefs.plugins.time ? 'on' : '')} onClick={() => updatePlugin('time')}><span /></button></div>
            <div className='ns-toggle-row'><div><strong>Device language</strong><small>Ask the assistant to follow your device language unless you write in another language.</small></div><button type='button' role='switch' aria-label='Device language' aria-checked={prefs.plugins.lang} className={'ns-switch ' + (prefs.plugins.lang ? 'on' : '')} onClick={() => updatePlugin('lang')}><span /></button></div>
            <div className='ns-toggle-row'><div><strong>Concise answers</strong><small>Prefer shorter responses by default.</small></div><button type='button' role='switch' aria-label='Concise answers' aria-checked={prefs.plugins.brief} className={'ns-switch ' + (prefs.plugins.brief ? 'on' : '')} onClick={() => updatePlugin('brief')}><span /></button></div>
          </section>

          <section className='ns-section'>
            <div className='ns-section-heading'><div><h2>Manage capabilities</h2><p>Open the existing workspace tools.</p></div></div>
            <div className='ns-links'>
              <Link href='/personality'><span><Icon name='personality' /><span><strong>Personality</strong><small>Response style and custom instructions</small></span></span><Icon name='chevron' /></Link>
              <Link href='/plugins'><span><Icon name='puzzle' /><span><strong>Plugins</strong><small>Built-in assistant behaviors</small></span></span><Icon name='chevron' /></Link>
              <Link href='/models'><span><Icon name='plug' /><span><strong>API & Models</strong><small>Provider connections and verified models</small></span></span><Icon name='chevron' /></Link>
              <Link href='/skills'><span><Icon name='spark' /><span><strong>Skills</strong><small>Manage reusable assistant instructions</small></span></span><Icon name='chevron' /></Link>
              <Link href='/connectors'><span><Icon name='server' /><span><strong>Connectors</strong><small>Manage connected MCP servers</small></span></span><Icon name='chevron' /></Link>
            </div>
          </section>
          <p className='ns-footnote'>Preferences are stored in this browser and shared with the AI Workspace on this device.</p>
        </section>
      </div>
    </main>
  );
}
