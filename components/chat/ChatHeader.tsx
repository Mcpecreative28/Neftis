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
  onOpenCommand?: () => void;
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
  onOpenCommand,
}: Props) {
  return (
    <header className='nf-topbar flex items-center gap-2 px-3 py-2.5 md:px-5'>
      <button aria-label={menuLabel} onClick={menuOpen} className='grid size-10 shrink-0 place-items-center rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--panel2)_60%,transparent)] md:hidden'><Icon name='menu' /></button>
      <h1 className='min-w-0 flex-1 truncate text-sm font-medium text-[var(--mute)]'>{title}</h1>
      <div className='nf-header-actions ml-auto flex min-w-0 items-center gap-2'>
        <div className='nf-desktop-header-controls hidden items-center gap-2 md:flex'>
          {onOpenCommand && (
            <button
              type='button'
              onClick={onOpenCommand}
              aria-label={lang === 'id' ? 'Buka command palette' : 'Open command palette'}
              aria-keyshortcuts='Meta+K Control+K'
              className='nf-command-trigger inline-flex h-10 min-w-[150px] max-w-[210px] items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--line)_65%,transparent)] bg-[color-mix(in_srgb,var(--panel2)_50%,transparent)] px-3.5 text-left text-[12.5px] text-[var(--mute)] transition hover:border-[var(--acc-border)] hover:text-[var(--fg)]'
            >
              <Icon name='search' className='size-4 shrink-0' />
              <span className='min-w-0 flex-1 truncate'>{lang === 'id' ? 'Cari…' : 'Search…'}</span>
              <kbd className='shrink-0 rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface)_60%,transparent)] px-1.5 py-0.5 font-mono text-[9.5px] leading-none'>⌘K</kbd>
            </button>
          )}
          <div className='nf-header-model-stack'>
            {hasConnection ? (
              <Dropdown value={modelValue} options={modelOptions} onChange={onModelChange} label={modelLabel} icon='spark' align='right' up />
            ) : (
              <button type='button' onClick={onConnect} className={primary + ' nf-model-connect'}><Icon name='key' className='size-4' /><span>{connectLabel}</span></button>
            )}
            <Dropdown value={level} options={thinkOptions} onChange={onLevelChange} label={reasoningLabel} icon='bulb' align='right' up variant='reasoning' />
          </div>
          {!authPending && (
            <a aria-label={signedIn ? 'Dashboard' : lang === 'id' ? 'Masuk atau daftar' : 'Sign in'} title={signedIn ? 'Dashboard' : lang === 'id' ? 'Masuk / Daftar' : 'Sign in'} href={signedIn ? '/settings' : '/login?next=%2Fdashboard'} className='nf-account-link nf-settings-link inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--line)_65%,transparent)] bg-[color-mix(in_srgb,var(--panel2)_50%,transparent)] px-3.5 text-[12.5px] font-semibold text-[var(--fg)]! transition hover:border-[var(--acc-border)] hover:bg-[color-mix(in_srgb,var(--panel2)_80%,transparent)]'>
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
        <button type='button' aria-label={moreLabel} title={moreLabel} onClick={moreOpen} className='nf-mobile-more grid size-10 shrink-0 place-items-center rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--panel2)_60%,transparent)] text-[var(--text)] md:hidden'><Icon name='dots' /></button>
      </div>
    </header>
  );
}
