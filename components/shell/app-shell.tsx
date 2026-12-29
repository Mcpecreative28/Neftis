'use client';

import { useCallback, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconButton, Sheet } from '@/components/ui';
import { CommandPalette, useCommandPaletteHotkey, useDefaultCommands, type CommandItem } from './command-palette';

type NavItem = { href: string; label: string };
type NavGroup = { label: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { href: '/ai', label: 'Chat' },
      { href: '/dashboard', label: 'Overview' },
      { href: '/activity', label: 'Activity' },
      { href: '/projects', label: 'Projects' },
      { href: '/artifacts', label: 'Artifacts' },
    ],
  },
  {
    label: 'AI',
    items: [
      { href: '/providers', label: 'Providers' },
      { href: '/models', label: 'Models' },
      { href: '/connectors', label: 'Connectors' },
      { href: '/skills', label: 'Skills' },
      { href: '/plugins', label: 'Plugins' },
      { href: '/memory', label: 'Memory' },
    ],
  },
  {
    label: 'Account',
    items: [{ href: '/settings', label: 'Settings' }],
  },
];

function ShellNavLinks({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-5 px-2 py-3">
      {NAV.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-[var(--tracking-wide)] text-[var(--muted)]">
              {group.label}
            </p>
          )}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={item.label}
                    className={[
                      'flex items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 h-9 text-[var(--text-sm)] transition-colors',
                      active
                        ? 'bg-[var(--accent-muted)] text-[var(--text)] font-medium'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg)] hover:text-[var(--text)]',
                      collapsed ? 'justify-center' : '',
                    ].join(' ')}
                  >
                    <span className="size-5 shrink-0 rounded-[var(--radius-sm)] bg-[var(--line)] flex items-center justify-center text-[10px] font-bold text-[var(--muted)]">
                      {item.label.slice(0, 1)}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export type AppShellProps = {
  user?: { name: string; email?: string | null };
  title?: ReactNode;
  actions?: ReactNode;
  /** When set, replaces default workspace navigation in the sidebar. */
  sidebarContent?: ReactNode;
  rightPanel?: ReactNode;
  rightPanelOpen?: boolean;
  onRightPanelOpenChange?: (open: boolean) => void;
  commands?: CommandItem[];
  children: ReactNode;
};

export function AppShell({
  user,
  title,
  actions,
  sidebarContent,
  rightPanel,
  rightPanelOpen: rightControlled,
  onRightPanelOpenChange,
  commands: extraCommands,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdKey, setCmdKey] = useState(0);
  const [rightInternal, setRightInternal] = useState(false);

  const rightOpen = rightControlled ?? rightInternal;
  const setRightOpen = onRightPanelOpenChange ?? setRightInternal;

  const commands = useDefaultCommands(extraCommands ?? []);
  const openCmd = useCallback(() => {
    setCmdKey((k) => k + 1);
    setCmdOpen(true);
  }, []);
  useCommandPaletteHotkey(openCmd);

  return (
    <div
      className="flex h-[100dvh] w-full overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}
    >
      <aside
        className={[
          'hidden md:flex flex-col border-r border-[var(--line)] bg-[var(--surface)] shrink-0 transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-out)]',
          sidebarCollapsed ? 'w-[var(--sidebar-collapsed)]' : 'w-[var(--sidebar-width)]',
        ].join(' ')}
      >
        <div className="flex items-center gap-2 h-12 px-2 border-b border-[var(--line)] shrink-0">
          <Link href="/ai" className="flex items-center gap-2 min-w-0 px-1.5 font-semibold tracking-[var(--tracking-tight)]">
            <span className="size-7 rounded-[var(--radius-md)] bg-[var(--accent)] text-white flex items-center justify-center text-xs shrink-0">N</span>
            {!sidebarCollapsed && <span className="truncate">Neftis</span>}
          </Link>
          <div className="flex-1" />
          <IconButton
            label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            size="sm"
            onClick={() => setSidebarCollapsed((v) => !v)}
          >
            <span aria-hidden className="text-xs">{sidebarCollapsed ? '»' : '«'}</span>
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto min-h-0">
          {sidebarContent ?? <ShellNavLinks pathname={pathname} collapsed={sidebarCollapsed} />}
        </div>
        {user && !sidebarCollapsed && (
          <div className="border-t border-[var(--line)] p-3 text-[var(--text-xs)] text-[var(--muted)] truncate">{user.name}</div>
        )}
      </aside>

      <div className="flex flex-1 min-w-0 flex-col">
        <header className="flex items-center gap-2 h-12 px-3 border-b border-[var(--line)] bg-[var(--surface)] shrink-0">
          <IconButton label="Menu" size="sm" className="md:hidden" onClick={() => setMobileNavOpen(true)}>
            <span aria-hidden>☰</span>
          </IconButton>
          <div className="min-w-0 flex-1">
            {title ? (
              <div className="text-[var(--text-sm)] font-medium truncate">{title}</div>
            ) : (
              <button
                type="button"
                onClick={openCmd}
                className="text-[var(--text-sm)] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
              >
                Cari… <kbd className="ml-1 text-[10px] opacity-70">⌘K</kbd>
              </button>
            )}
          </div>
          <IconButton label="Command palette" size="sm" onClick={openCmd}>
            <span aria-hidden className="text-xs">⌘K</span>
          </IconButton>
          {rightPanel && (
            <IconButton
              label={rightOpen ? 'Tutup panel' : 'Buka panel'}
              size="sm"
              onClick={() => setRightOpen(!rightOpen)}
            >
              <span aria-hidden>▦</span>
            </IconButton>
          )}
          {actions}
        </header>

        <div className="flex flex-1 min-h-0">
          <main className="flex-1 min-w-0 overflow-y-auto">{children}</main>
          {rightPanel && rightOpen && (
            <aside
              className="hidden md:flex flex-col border-l border-[var(--line)] bg-[var(--surface)] shrink-0 overflow-y-auto"
              style={{ width: 'min(var(--panel-max), 32vw)' }}
            >
              {rightPanel}
            </aside>
          )}
        </div>
      </div>

      <Sheet open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} side="left" title="Neftis">
        {sidebarContent ?? <ShellNavLinks pathname={pathname} collapsed={false} onNavigate={() => setMobileNavOpen(false)} />}
        {user && <p className="mt-4 text-[var(--text-xs)] text-[var(--muted)] truncate">{user.name}</p>}
      </Sheet>

      {rightPanel && (
        <div className="md:hidden">
          <Sheet open={rightOpen} onClose={() => setRightOpen(false)} side="right" title="Panel">
            {rightPanel}
          </Sheet>
        </div>
      )}

      <CommandPalette key={cmdKey} open={cmdOpen} onClose={() => setCmdOpen(false)} items={commands} />
    </div>
  );
}
