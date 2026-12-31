'use client';

import { Dropdown, primary, type Opt } from './ui';
import { Icon } from './icons';
import type { Level } from './types';

type Props = {
  title: string;
  menuLabel: string;
  moreLabel: string;
  modelLabel: string;
  connectLabel: string;
  reasoningLabel: string;
  menuOpen: () => void;
  moreOpen: () => void;
  onConnect: () => void;
  hasConnection: boolean;
  modelValue: string;
  modelOptions: Opt[];
  onModelChange: (value: string) => void;
  level: Level;
  thinkOptions: Opt[];
  onLevelChange: (value: string) => void;
  authPending: boolean;
  signedIn: boolean;
  lang: string;
  isLightTheme: boolean;
  onThemeToggle: () => void;
};

export default function ChatHeader({
  title,
  menuLabel,
  moreLabel,
  modelLabel,
  connectLabel,
  reasoningLabel,
  menuOpen,
  moreOpen,
  onConnect,
  hasConnection,
  modelValue,
  modelOptions,
  onModelChange,
  level,
  thinkOptions,
  onLevelChange,
  authPending,
  signedIn,
  lang,
  isLightTheme,
  onThemeToggle,
}: Props) {
  return (
    <header className='nf-topbar flex items-center gap-2 px-3 py-2.5 md:px-5'>
      <button aria-label={menuLabel} onClick={menuOpen} className='grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--line)] bg-[var(--panel2)]/70 md:hidden'><Icon name='menu' /></button>
      <h1 className='min-w-0 flex-1 truncate text-sm font-medium text-[var(--mute)]'>{title}</h1>
      <div className='nf-header-actions ml-auto flex min-w-0 items-center gap-2'>
        <div className='nf-desktop-header-controls hidden items-center gap-2 md:flex'>
          <div className='nf-header-model-stack'>
            {hasConnection ? (
              <Dropdown value={modelValue} options={modelOptions} onChange={onModelChange} label={modelLabel} icon='spark' align='right' up />
            ) : (
              <button type='button' onClick={onConnect} className={primary + ' nf-model-connect'}><Icon name='key' className='size-4' /><span>{connectLabel}</span></button>
            )}
            <Dropdown value={level} options={thinkOptions} onChange={onLevelChange} label={reasoningLabel} icon='bulb' align='right' up variant='reasoning' />
          </div>
          {!authPending && (
            <a aria-label={signedIn ? 'Dashboard' : lang === 'id' ? 'Masuk atau daftar' : 'Sign in'} title={signedIn ? 'Dashboard' : lang === 'id' ? 'Masuk / Daftar' : 'Sign in'} href={signedIn ? '/settings' : '/login?next=%2Fdashboard'} className='nf-account-link nf-settings-link inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 text-xs font-semibold text-[var(--fg)]! transition hover:border-[var(--acc)]'>
              <Icon name={signedIn ? 'settings' : 'log-in'} className='size-4' />
              {signedIn ? (lang === 'id' ? 'Pengaturan' : 'Settings') : (lang === 'id' ? 'Masuk / Daftar' : 'Sign in')}
            </a>
          )}
          {signedIn && (
            <button type='button' className='nf-theme-toggle' aria-label={isLightTheme ? (lang === 'id' ? 'Aktifkan tema gelap' : 'Switch to dark theme') : (lang === 'id' ? 'Aktifkan tema terang' : 'Switch to light theme')} title={isLightTheme ? 'Dark theme' : 'Light theme'} onClick={onThemeToggle}>
              <Icon name={isLightTheme ? 'moon' : 'sun'} className='size-4' />
            </button>
          )}
        </div>
        <button type='button' aria-label={moreLabel} title={moreLabel} onClick={moreOpen} className='nf-mobile-more grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--line)] bg-[var(--panel2)] text-[var(--text)] md:hidden'><Icon name='dots' /></button>
      </div>
    </header>
  );
}
