'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { T } from './i18n';
import type { Chat } from './types';
import type { View } from './ChatSidebar';
import type { Toast } from './ui';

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
  };

  const openView = (view: View) => {
    setView(view);
    setMenu(false);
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
