'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { T } from './i18n';
import type { Chat } from './types';
import type { View } from './ChatSidebar';
import type { Toast } from './ui';

const CHAT_APP_VIEW_ROUTES = new Set(['/providers', '/personality', '/plugins']);

export function syncChatUrl(chatId?: string | null) {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname;
  const isViewRoute = path === '/connectors' || path.startsWith('/connectors/') || CHAT_APP_VIEW_ROUTES.has(path);
  if (!isViewRoute) return;
  const query = chatId ? `?chat=${encodeURIComponent(chatId)}` : '';
  window.history.replaceState(null, '', `/${query}`);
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
    if (view === 'chat') syncChatUrl(activeId);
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
