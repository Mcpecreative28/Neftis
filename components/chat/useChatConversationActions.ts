'use client';

import type { Dispatch, SetStateAction } from 'react';
import { AI_PREFIXES } from './ai-prefixes';
import type { T } from './i18n';
import type { Chat, Msg, Skill } from './types';
import type { ProjectContext } from './useChatPersistence';
import { writeChatStorage } from './useChatPersistence';

type Editing = { i: number; text: string } | null;
type Run = (id: string, history: Msg[]) => Promise<void>;

type Dependencies = {
  input: string;
  attachments: import('./files').Att[];
  reading: boolean;
  busy: boolean;
  selectedPrefix: string;
  activeId: string | null;
  activeProjectId: string;
  projects: ProjectContext[];
  chats: Chat[];
  chat: Chat | undefined;
  editing: Editing;
  setInput: Dispatch<SetStateAction<string>>;
  setSelectedPrefix: Dispatch<SetStateAction<string>>;
  setProjects: Dispatch<SetStateAction<ProjectContext[]>>;
  setSkills: Dispatch<SetStateAction<Skill[]>>;
  setChats: Dispatch<SetStateAction<Chat[]>>;
  setEditing: Dispatch<SetStateAction<Editing>>;
  clearAttachments: () => void;
  run: Run;
  importSkillRepo: (url: string) => Promise<void>;
  toast: (message: string) => void;
  t: T;
};

export function useChatConversationActions(deps: Dependencies) {
  const {
    input, attachments, reading, busy, selectedPrefix, activeId, activeProjectId,
    projects, chats, chat, editing, setInput, setSelectedPrefix, setProjects,
    setSkills, setChats, setEditing, clearAttachments, run, importSkillRepo, toast, t,
  } = deps;

  const addSkill = (name: string, text: string) => {
    if (!name || !text) return;
    setSkills((current) => [...current, { id: crypto.randomUUID(), name, text, on: true }]);
    toast(t('skillSaved'));
  };

  const submit = () => {
    const text = input.trim();
    if ((!text && attachments.length === 0) || busy || reading) return;

    const repoCmd = /^(?:\/skills?\s+install|(?:install|import|tambahkan|pasang)\s+(?:skills?|skill pack)(?:\s+(?:from|dari|repo|repository|github|ini|this))*)\s+(https:\/\/github\.com\/\S+)$/i.exec(text);
    if (repoCmd) {
      setInput('');
      void importSkillRepo(repoCmd[1]).catch((error) => toast(error instanceof Error ? error.message : 'Impor skill gagal.'));
      return;
    }

    const cmd = /^\/skill\s+([^:]{1,40}):\s*([\s\S]+)$/.exec(text);
    if (cmd) {
      addSkill(cmd[1].trim(), cmd[2].trim());
      setInput('');
      return;
    }

    const prefixMatch = /^\/([a-z-]+)(?:\s+|$)([\s\S]*)$/i.exec(text);
    const commandPrefix = prefixMatch && AI_PREFIXES[prefixMatch[1].toLowerCase()] ? prefixMatch[1].toLowerCase() : '';
    const prefix = commandPrefix || selectedPrefix;
    const content = commandPrefix ? prefixMatch?.[2]?.trim() ?? '' : text;

    if (commandPrefix && !content && attachments.length === 0) {
      setSelectedPrefix(commandPrefix);
      setInput('');
      toast('AI mode: ' + AI_PREFIXES[commandPrefix].label);
      return;
    }

    const id = activeId ?? crypto.randomUUID();
    if (activeProjectId) {
      const nextProjects = projects.map((project) => project.id !== activeProjectId || (project.chatIds ?? []).includes(id)
        ? project
        : { ...project, chatIds: [...(project.chatIds ?? []), id] });
      setProjects(nextProjects);
      writeChatStorage('nf-projects', nextProjects);
    }

    const prior = chats.find((item) => item.id === id)?.messages ?? [];
    const userMsg: Msg = {
      role: 'user',
      content: content || '...',
      ...(prefix ? { prefix } : {}),
      ...(attachments.length ? { files: attachments } : {}),
    };

    setInput('');
    setSelectedPrefix('');
    clearAttachments();
    void run(id, [...prior, userMsg]);
  };

  const retry = () => {
    if (!chat || busy) return;
    const history = chat.messages;
    void run(chat.id, history[history.length - 1]?.role === 'assistant' ? history.slice(0, -1) : history);
  };

  const regen = (index: number) => {
    if (chat && !busy) void run(chat.id, chat.messages.slice(0, index));
  };

  const saveEdit = () => {
    if (!chat || !editing || busy) return;
    const original = chat.messages[editing.i];
    void run(chat.id, [...chat.messages.slice(0, editing.i), {
      ...original,
      content: editing.text.trim() || original.content,
    }]);
  };

  return { submit, retry, regen, saveEdit, addSkill };
}
