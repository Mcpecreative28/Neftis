'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { T } from './i18n';
import type { Chat } from './types';
import type { View } from './ChatSidebar';
import type { Toast } from './ui';

const VIEW_ROUTES: Record<Exclude<View, 'chat'>, string> = {
  models: '/providers',
  connectors: '/connectors',
  skills: '/skills',
  plugins: '/plugins',
  personality: '/personality',
};

export function syncChatUrl(chatId?: string | null, view: View = 'chat') {
  if (typeof window === 'undefined') return;
  const query = chatId ? `?chat=${encodeURIComponent(chatId)}` : '';
  const target = view === 'chat' ? `/ai${query}` : VIEW_ROUTES[view];
  const current = window.location.pathname + window.location.search;
  if (current !== target) window.history.replaceState(null, '', target);
}

type Dependencies = {
  chats: Chat[];
  activeId: string | null;
  setActiveId: Dispatch<SetStateAction<string | null>>;
  setChats: Dispatch<SetStateAction<Chat[]>>;
  setView: Dispatch<SetStateAction<View>>;
  setMenu: Dispatch<SetStateAction<boolean>>;
  setEditing: Dispatch<SetStateAction<{ i: number; text: string } | null>>;
  setPausedJobId: Dispatch<SetStateAction<string | null>>;
  toast: (message: string, action?: Toast['action']) => void;
  t: T;
};

export function useChatNavigationActions(deps: Dependencies) {
  const {
    chats, activeId, setActiveId, setChats, setView, setMenu,
    setEditing, setPausedJobId, toast, t,
  } = deps;

  const newChat = () => {
    setActiveId(null);
    setView('chat');
    setMenu(false);
    setEditing(null);
    setPausedJobId(null);
    syncChatUrl(null);
  };

  const openView = (view: View) => {
    setView(view);
    setMenu(false);
    syncChatUrl(activeId, view);
  };

  const deleteChat = (id: string) => {
    const index = chats.findIndex((item) => item.id === id);
    const deleted = chats[index];
    setChats((current) => current.filter((item) => item.id !== id));
    if (id === activeId) newChat();
    if (deleted) {
      toast(t('chatGone'), {
        label: t('undo'),
        run: () => setChats((current) => {
          const restored = [...current];
          restored.splice(Math.min(index, restored.length), 0, deleted);
          return restored;
        }),
      });
    }
  };

  return { newChat, openView, deleteChat };
}
