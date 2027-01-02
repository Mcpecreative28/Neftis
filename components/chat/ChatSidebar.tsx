'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from './icons';
import { BrandMark } from '@/components/public/BrandMark';
import { Dropdown, field, primary, type Opt } from './ui';
import type { Key, T } from './i18n';
import type { Chat } from './types';

export type View = 'chat' | 'personality' | 'connectors' | 'skills' | 'plugins' | 'models';
export type NavItem = { id: View; key: Key; icon: string };

type Props = {
  menu: boolean;
  lang: string;
  t: T;
  view: View;
  selectedPrefix: string;
  nav: NavItem[];
  projects: { id: string; name: string; description?: string }[];
  activeProjectId: string;
  projectOptions: Opt[];
  search: string;
  chats: Chat[];
  shown: Chat[];
  activeId: string | null;
  ready: boolean;
  onNewChat: () => void;
  onCloseMenu: () => void;
  onOpenView: (view: View) => void;
  onSelectPrefix: (prefix: string) => void;
  onProjectChange: (id: string) => void;
  onSearch: (value: string) => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
};

type Bucket = 'today' | 'yesterday' | 'week' | 'older';

function bucketOf(chat: Chat, now: number): Bucket {
  if (!chat.updatedAt) return 'older';
  const day = 24 * 60 * 60 * 1000;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const t0 = startOfToday.getTime();
  if (chat.updatedAt >= t0) return 'today';
  if (chat.updatedAt >= t0 - day) return 'yesterday';
  if (chat.updatedAt >= t0 - 6 * day) return 'week';
  return 'older';
}

export default function ChatSidebar({
  menu, lang, t, view, selectedPrefix, nav, projects, activeProjectId,
  projectOptions, search, shown, activeId, ready, onNewChat,
  onCloseMenu, onOpenView, onSelectPrefix, onProjectChange, onSearch,
  onSelectChat, onDeleteChat,
}: Props) {
  const isId = lang.toLowerCase().startsWith('id');
  const labels: Record<Bucket, string> = {
    today: isId ? 'Hari ini' : 'Today',
    yesterday: isId ? 'Kemarin' : 'Yesterday',
    week: isId ? '7 hari terakhir' : 'Previous 7 days',
    older: isId ? 'Lebih lama' : 'Older',
  };
  const order: Bucket[] = ['today', 'yesterday', 'week', 'older'];
  const [now, setNow] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setNow(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);
  const groups = order
    .map((key) => ({ key, items: shown.filter((chat) => bucketOf(chat, now) === key) }))
    .filter((group) => group.items.length > 0);
  let runningIndex = 0;

  return (
    <>
      <aside className={'nf-sidebar nf-sidebar-drawer nf-glass relative z-20 flex w-[272px] shrink-0 flex-col gap-3 border-r border-[var(--line)] p-3 ' + (menu ? 'is-open' : '')}>
        <div className='nf-sidebar-brand flex items-center justify-between gap-2.5 px-2 pt-1'>
          <div className='flex min-w-0 items-center gap-2.5'><BrandMark className='size-6 text-[var(--accent)]' /><span className='text-[15.5px] font-semibold tracking-[-0.015em]'>Neftis</span></div>
          <button type='button' aria-label={isId ? 'Tutup navigasi' : 'Close navigation'} onClick={onCloseMenu} className='nf-sidebar-close grid size-9 shrink-0 place-items-center rounded-full border border-[var(--line)] text-[var(--mute)] hover:bg-[var(--panel2)]'><Icon name='x' className='size-4' /></button>
        </div>
        <button onClick={onNewChat} className={primary + ' nf-new-chat justify-center'}><Icon name='plus' className='size-[18px]' />{t('newChat')}</button>
        <nav className='nf-page-nav nf-sidebar-nav flex flex-col gap-1 py-1' aria-label='Workspace pages'>
          <Link href='/dashboard' className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm'>
            <Icon name='dashboard' className='size-[18px]' />{isId ? 'Ringkasan' : 'Overview'}
          </Link>
          <button onClick={() => onOpenView('chat')} aria-current={view === 'chat' ? 'page' : undefined} className={'nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ' + (view === 'chat' ? 'is-active' : '')}>
            <Icon name='chat' className='size-[18px]' />{isId ? 'Obrolan' : 'Chat'}
          </button>
          <button onClick={() => { onOpenView('chat'); onSelectPrefix('work'); }} aria-current={view === 'chat' && selectedPrefix === 'work' ? 'page' : undefined} className={'nf-nav-item nf-work-nav flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ' + (view === 'chat' && selectedPrefix === 'work' ? 'is-active' : '')}>
            <Icon name='briefcase' className='size-[18px]' />Work
            <span className='nf-work-badge'>MODE</span>
          </button>
          <Link href='/projects' className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm'>
            <Icon name='folder' className='size-[18px]' />{isId ? 'Proyek' : 'Projects'}
          </Link>
          <Link href='/artifacts' className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm'>
            <Icon name='layers' className='size-[18px]' />{isId ? 'Pustaka' : 'Library'}
          </Link>
          <div className='nf-nav-caption'>{isId ? 'Alat AI' : 'AI tools'}</div>
          {nav.map((item) => (
            item.id === view ? (
              <span key={item.id} aria-current='page' className='nf-nav-item is-active flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm'>
                <Icon name={item.icon} className='size-[18px]' />
                {item.id === 'models' ? (isId ? 'API key & model' : 'API keys & models') : t(item.key)}
              </span>
            ) : (
              <button key={item.id} onClick={() => onOpenView(item.id)} className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition'>
                <Icon name={item.icon} className='size-[18px]' />
                {item.id === 'models' ? (isId ? 'API key & model' : 'API keys & models') : t(item.key)}
              </button>
            )
          ))}
          <Link href='/memory' className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm'>
            <Icon name='brain' className='size-[18px]' />{isId ? 'Memori' : 'Memory'}
          </Link>
          <Link href='/settings' className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm'>
            <Icon name='settings' className='size-[18px]' />{isId ? 'Pengaturan' : 'Settings'}
          </Link>
          <Link href='/profile' className='nf-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm'>
            <Icon name='user' className='size-[18px]' />{isId ? 'Profil' : 'Profile'}
          </Link>
        </nav>
        {projects.length > 0 && <div className='px-1'><Dropdown value={activeProjectId} options={projectOptions} onChange={onProjectChange} label={isId ? 'Proyek aktif' : 'Active project'} icon='folder' searchLabel={isId ? 'Cari proyek…' : 'Search projects…'} fullWidth /></div>}
        <div className='nf-history-heading nf-history-head flex items-center justify-between px-2 pt-1'>
          <span className='text-xs font-semibold text-[var(--mute)]'>{isId ? 'Riwayat chat' : 'Chat history'}</span>
          <span className='text-xs tabular-nums text-[var(--mute)]'>{shown.length}</span>
        </div>
        <div className='relative px-1'>
          <Icon name='search' className='pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[var(--mute)]' />
          <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={t('search')} aria-label={t('search')} className={field + ' py-2! pl-9! text-sm'} />
        </div>
        <div className='nf-history-list -mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1'>
          {groups.map((group) => (
            <div key={group.key} className='nf-history-bucket flex flex-col gap-0.5'>
              <div className='nf-history-group'>{labels[group.key]}</div>
              {group.items.map((chat) => {
                const delay = Math.min(runningIndex++, 8) * 35 + 'ms';
                return (
                  <div key={chat.id} style={{ animationDelay: delay }} className={'nf-rise group flex items-center rounded-xl transition ' + (chat.id === activeId && view === 'chat' ? 'bg-[var(--panel2)]' : 'hover:bg-[var(--panel2)]/70')}>
                    <button onClick={() => onSelectChat(chat.id)} className='flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm text-[var(--fg)]!'>
                      <Icon name='chat' className='size-4 shrink-0 text-[var(--mute)]' />
                      <span className='truncate'>{chat.title}</span>
                    </button>
                    <button aria-label={t('remove')} data-tip={t('remove')} onClick={() => onDeleteChat(chat.id)} className='nf-row-remove mr-1.5 rounded-full p-1.5 text-[var(--mute)]! opacity-0 transition hover:bg-[var(--panel2)] hover:text-[var(--acc3)]! focus-visible:opacity-100 group-hover:opacity-100'>
                      <Icon name='trash' className='size-4' />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
          {ready && shown.length === 0 && (
            <p className='nf-history-empty'>{search.trim() ? (isId ? 'Tidak ada chat yang cocok.' : 'No matching chats.') : t('noChats')}</p>
          )}
        </div>
      </aside>
      {menu && <div className='nf-sidebar-scrim absolute inset-0 z-10 bg-black/35' onClick={onCloseMenu} />}
    </>
  );
}
