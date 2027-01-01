'use client';

import { useEffect, useState } from 'react';
import type { Chat, Level, Prefs, Skill } from './types';

export type ProjectContext = {
  id: string;
  name: string;
  description?: string;
  instructions?: string;
  chatIds?: string[];
};

export const DEFAULT_PREFS: Prefs = {
  preset: 'default',
  about: '',
  custom: '',
  plugins: { time: true, lang: true, brief: false },
  builtinPlugins: ['calculator', 'datetime', 'json', 'text'],
  maxOut: '',
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeChatStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable or full.
  }
}

export function useChatPersistence(busy: boolean) {
  const [ready, setReady] = useState(false);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [level, setLevel] = useState<Level>('auto');
  const [chats, setChats] = useState<Chat[]>([]);
  const [projects, setProjects] = useState<ProjectContext[]>([]);
  const [activeProjectId, setActiveProjectId] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedChats = read<Chat[]>('nf-chats', []);
      const savedProjects = read<ProjectContext[]>('nf-projects', []);
      setSkills(read('nf-skills', []));
      setPrefs({ ...DEFAULT_PREFS, ...read<Partial<Prefs>>('nf-prefs', {}) });
      setLevel(read<Level>('nf-think', 'auto'));
      setProjects(savedProjects);

      const params = new URLSearchParams(window.location.search);
      const requestedProject = params.get('project') ?? '';
      if (savedProjects.some((project) => project.id === requestedProject)) {
        setActiveProjectId(requestedProject);
      }

      setChats(savedChats);
      const requestedChat = params.get('chat');
      if (requestedChat && savedChats.some((chat) => chat.id === requestedChat)) {
        setActiveId(requestedChat);
      }
      setReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) writeChatStorage('nf-skills', skills);
  }, [skills, ready]);

  useEffect(() => {
    if (ready) writeChatStorage('nf-prefs', prefs);
  }, [prefs, ready]);

  useEffect(() => {
    if (ready) writeChatStorage('nf-think', level);
  }, [level, ready]);

  useEffect(() => {
    if (!ready) return;
    const slim = chats.slice(0, 50).map((chat) => ({
      ...chat,
      messages: chat.messages.map((message) => {
        const next = { ...message };
        if (next.files) {
          next.files = next.files.map(({ id, kind, name, mime, size }) => ({ id, kind, name, mime, size }));
        }
        if (next.generation) {
          const { media, job, ...generation } = next.generation;
          if (generation.state === 'running') {
            next.generation = {
              ...generation, state: 'error', errorCode: 'interrupted',
              finishedAt: generation.finishedAt ?? Date.now(), job: undefined,
            };
          } else if (media) {
            // Inline media is kept in memory only; localStorage would exceed its quota fast.
            next.generation = {
              ...generation, media: undefined,
              ...(generation.state === 'done' ? { mediaExpired: true } : {}),
            } as typeof next.generation;
          } else if (job) {
            next.generation = { ...generation, job: undefined };
          }
        }
        return next;
      }),
    }));
    writeChatStorage('nf-chats', slim);
  }, [chats, ready, busy]);

  return {
    ready,
    skills,
    setSkills,
    prefs,
    setPrefs,
    level,
    setLevel,
    chats,
    setChats,
    projects,
    setProjects,
    activeProjectId,
    setActiveProjectId,
    activeId,
    setActiveId,
  };
}
