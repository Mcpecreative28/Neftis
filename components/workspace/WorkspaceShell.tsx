'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/chat/icons';
import { BrandMark } from '@/components/public/BrandMark';
import { useLocale } from '@/components/i18n/LocaleProvider';
import AnnouncementStrip from '@/components/announcements/AnnouncementStrip';
import FullscreenToggle from '@/components/ui/FullscreenToggle';
import { CommandPalette, useCommandPaletteHotkey } from '@/components/shell/command-palette';
import { useGlobalSearchCommands } from '@/components/shell/use-global-search-commands';
import '@/styles/prism.css';
import '@/styles/effects.css';
import '@/app/soft-pages.css';
import './workspace-shell.css';
import '@/components/dashboard/workspace-pages.css';

type WorkspaceUser = { name: string; email?: string | null };
type WorkspaceShellProps = {
  active: string;
  user: WorkspaceUser;
  eyebrow?: string;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  hideHeader?: boolean;
  className?: string;
  children: ReactNode;
};

const groups = [
  { label: 'Workspace', items: [
    ['/dashboard', 'Overview', 'dashboard'],
    ['/ai', 'AI workspace', 'spark'],
    ['/activity', 'Activity', 'clock'],
    ['/projects', 'Projects', 'folder'],
    ['/artifacts', 'Artifacts', 'layers'],
  ] },
  { label: 'AI configuration', items: [
    ['/providers', 'API keys', 'key'],
    ['/models', 'Model Library', 'globe'],
    ['/personality', 'Personality', 'personality'],
    ['/connectors', 'Connectors', 'plug'],
    ['/skills', 'Skills', 'spark'],
    ['/plugins', 'Plugins', 'puzzle'],
    ['/memory', 'Memory', 'brain'],
  ] },
  { label: 'Preferences', items: [ ['/profile', 'Profile', 'user'], ['/settings', 'Settings', 'settings'] ] },
] as const;

const idLabels: Record<string, string> = {
  Workspace: 'Ruang kerja', 'AI configuration': 'Konfigurasi AI', Preferences: 'Preferensi',
  Overview: 'Ringkasan', 'AI workspace': 'Ruang kerja AI', Activity: 'Aktivitas',
  Projects: 'Proyek', Artifacts: 'Artefak', 'API keys': 'API key',
  'Model Library': 'Pustaka model', Personality: 'Kepribadian',
  Connectors: 'Konektor', Skills: 'Skills', Plugins: 'Plugin',
  'Memory network': 'Jaringan memori', Memory: 'Memori', Profile: 'Profil', Settings: 'Pengaturan',
  'Personal workspace': 'Ruang kerja pribadi', 'Open navigation': 'Buka navigasi',
  Admin: 'Admin', 'Admin panel': 'Panel admin',
  'Search workspace': 'Cari di ruang kerja',
  'Search chats, connectors, skills…': 'Cari chat, konektor, skill…',
  'Close navigation': 'Tutup navigasi',
};

let adminMePromise: Promise<boolean> | null = null;
function loadAdminMe() {
  if (!adminMePromise) {
    adminMePromise = fetch('/api/admin/me', { credentials: 'same-origin' })
      .then((response) => response.ok)
      .catch(() => false);
  }
  return adminMePromise;
}

function label(locale: 'id' | 'en', value: string) {
  return locale === 'id' ? (idLabels[value] ?? value) : value;
}

export default function WorkspaceShell({ active, user, eyebrow, title, description, actions, hideHeader = false, className = '', children }: WorkspaceShellProps) {
  const { locale } = useLocale();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const openCommand = useCallback(() => setCommandOpen(true), []);
  useCommandPaletteHotkey(openCommand);
  const commands = useGlobalSearchCommands(commandOpen);
  const initial = user.name.trim().slice(0, 1).toUpperCase() || 'N';
  useEffect(() => {
    let alive = true;
    void loadAdminMe().then((allowed) => { if (alive && allowed) setIsAdmin(true); });
    return () => { alive = false; };
  }, []);
  const allGroups: readonly { label: string; items: readonly (readonly [string, string, string])[] }[] = isAdmin
    ? [...groups, { label: 'Admin', items: [['/admin', 'Admin panel', 'sliders']] as const }]
    : groups;
  const navGroups = allGroups;

  return (
    <div className={"ws-root " + className}>
      <header className="ws-appbar">
        <Link href="/ai" className="ws-brand" aria-label="Neftis AI workspace">
          <BrandMark className="ws-brand-mark" />
          <span>Neftis</span>
        </Link>
        <button type="button" className="ws-search-trigger" onClick={openCommand} aria-label={label(locale, 'Search workspace')} title={label(locale, 'Search workspace')}>
          <Icon name="search" />
          <span>{label(locale, 'Search chats, connectors, skills…')}</span>
          <kbd>⌘K</kbd>
        </button>
        <div className="ws-appbar-actions">
          <span className="ws-user-name">{user.name}</span>
          <FullscreenToggle lang={locale} className="ws-icon-button" />
          {active !== '/settings' && <Link href="/settings" className="ws-icon-button" aria-label={label(locale, 'Settings')} title={label(locale, 'Settings')}><Icon name="settings" /></Link>}
          <button type="button" className="ws-icon-button ws-mobile-trigger" aria-label={label(locale, 'Open navigation')} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}><Icon name={mobileOpen ? 'x' : 'menu'} /></button>
          {active === '/profile'
            ? <span className="ws-avatar" title={user.email || user.name}>{initial}</span>
            : <Link href="/profile" className="ws-avatar ws-avatar-link" aria-label={label(locale, 'Profile')} title={label(locale, 'Profile')}>{initial}</Link>}
        </div>
      </header>

      {mobileOpen && <button type="button" className="ws-mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <div className="ws-frame">
        <aside className={'ws-sidebar' + (mobileOpen ? ' is-open' : '')}>
          {active === '/profile' ? (
            <div className="ws-sidebar-account">
              <span className="ws-avatar ws-avatar-large">{initial}</span>
              <span className="ws-account-copy"><strong>{user.name}</strong><small>{user.email || label(locale, 'Personal workspace')}</small></span>
            </div>
          ) : (
            <Link href="/profile" className="ws-sidebar-account ws-sidebar-account-link" onClick={() => setMobileOpen(false)}>
              <span className="ws-avatar ws-avatar-large">{initial}</span>
              <span className="ws-account-copy"><strong>{user.name}</strong><small>{user.email || label(locale, 'Personal workspace')}</small></span>
            </Link>
          )}
          {navGroups.map((group) => (
            <div className="ws-nav-group" key={group.label}>
              <p>{label(locale, group.label)}</p>
              <nav aria-label={label(locale, group.label)}>
                {group.items.map(([href, name, icon]) => (
                  active === href ? (
                    <span key={href} className="ws-nav-item is-active" aria-current="page">
                      <Icon name={icon} /><span>{label(locale, name)}</span>
                    </span>
                  ) : (
                    <Link key={href} href={href} className="ws-nav-item" onClick={() => setMobileOpen(false)}>
                      <Icon name={icon} /><span>{label(locale, name)}</span>
                    </Link>
                  )
                ))}
              </nav>
            </div>
          ))}
          <div className="ws-sidebar-foot"><span className="ws-status-dot" /><span>{label(locale, 'Personal workspace')}</span>{active !== '/settings' && <Link href="/settings" aria-label={label(locale, 'Settings')}><Icon name="settings" /></Link>}</div>
        </aside>

        <main id="main" tabIndex={-1} className="ws-main">
          <AnnouncementStrip variant="workspace" />
          {!hideHeader && <WorkspacePageHeader eyebrow={eyebrow || 'WORKSPACE'} title={title} description={description} actions={actions} />}
          <div className="ws-page-body">{children}</div>
        </main>
      </div>
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        items={commands}
        placeholder={locale === 'id' ? 'Cari chat, konektor, skill, plugin, halaman…' : 'Search chats, connectors, skills, plugins, pages…'}
      />
    </div>
  );
}

export function BentoGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'ws-bento-grid ' + className}>{children}</div>;
}

export function BentoPanel({ children, className = '', span = 12 }: { children: ReactNode; className?: string; span?: 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12 }) {
  return <section className={'ws-bento-panel ' + className} data-span={span}>{children}</section>;
}


export function WorkspacePageHeader({ eyebrow, title, description, actions }: { eyebrow: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ws-page-header">
      <div className="ws-page-title">
        <h1>{title}</h1>
        {description && <p className="ws-page-description">{description}</p>}
      </div>
      {actions && <div className="ws-page-actions">{actions}</div>}
    </header>
  );
}
