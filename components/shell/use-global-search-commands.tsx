'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { CONNECTOR_CATALOG } from '@/lib/connectors/catalog';
import { BUILTIN_PLUGINS } from '@/lib/plugins/catalog';
import { listMemory, listProjects, listSkills } from '@/lib/workspace/storage';
import type { CommandItem } from './command-palette';

type SearchOptions = {
  onOpenChat?: (id: string) => void;
  onOpenProject?: (id: string) => void;
};

type SavedChat = { id: string; title: string; keywords: string };

type RemoteSearchData = {
  providers: Array<{ id: string; label: string; models: number; baseUrl: string }>;
  connectors: Array<{ id: string; name: string; url: string; tools: Array<{ name: string; description: string }> }>;
  memories: Array<{ id: string; title: string; content: string; tags: string[] }>;
  admin: boolean;
};

const EMPTY_REMOTE: RemoteSearchData = { providers: [], connectors: [], memories: [], admin: false };

function readSavedChats(): SavedChat[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem('nf-chats') || '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    const out: SavedChat[] = [];
    for (const value of raw) {
      if (!value || typeof value !== 'object') continue;
      const chat = value as { id?: unknown; title?: unknown; messages?: unknown; projectId?: unknown };
      if (typeof chat.id !== 'string' || !chat.id) continue;
      const title = typeof chat.title === 'string' && chat.title.trim() ? chat.title.trim() : 'Untitled chat';
      let keywords = '';
      if (Array.isArray(chat.messages)) {
        keywords = chat.messages
          .slice(-40)
          .map((message) => {
            if (!message || typeof message !== 'object') return '';
            const content = (message as { content?: unknown }).content;
            return typeof content === 'string' ? content.slice(0, 1200) : '';
          })
          .filter(Boolean)
          .join(' ');
      }
      out.push({ id: chat.id, title, keywords: keywords.slice(0, 6000) });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  try {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', signal });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

/** Page directory, saved chats, connectors/tools, plugins, skills, memories, projects and providers. */
export function useGlobalSearchCommands(open: boolean, options: SearchOptions = {}): CommandItem[] {
  const router = useRouter();
  const { locale } = useLocale();
  const langId = locale === 'id';
  const [remote, setRemote] = useState<RemoteSearchData>(EMPTY_REMOTE);
  const [snapshot, setSnapshot] = useState<{ chats: SavedChat[]; memories: ReturnType<typeof listMemory>; skills: ReturnType<typeof listSkills>; projects: ReturnType<typeof listProjects> }>({
    chats: [], memories: [], skills: [], projects: [],
  });

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const { signal } = controller;
    const localTimer = window.setTimeout(() => {
      if (!signal.aborted) {
        setSnapshot({ chats: readSavedChats(), memories: listMemory(), skills: listSkills(), projects: listProjects() });
      }
    }, 0);
    void Promise.all([
      fetchJson<{ connections?: Array<{ id: string; label?: string; name?: string; baseUrl?: string; models?: unknown[] }> }>('/api/verify', signal),
      fetchJson<{ connections?: Array<{ id: string; name?: string; url?: string; tools?: Array<{ name?: string; description?: string }> }> }>('/api/mcp', signal),
      fetchJson<{ items?: Array<{ id: string; title?: string; content?: string; tags?: string[] }> }>('/api/workspace/memory', signal),
      fetchJson<{ admin?: boolean }>('/api/admin/me', signal),
    ]).then(([verify, mcp, memory, admin]) => {
      if (signal.aborted) return;
      const providers = (verify?.connections ?? [])
        .filter((connection) => typeof connection.id === 'string')
        .map((connection) => {
          let host = '';
          try { host = new URL(connection.baseUrl || '').hostname; } catch { /* host is optional */ }
          return {
            id: connection.id,
            label: connection.label || connection.name || host || 'AI provider',
            models: Array.isArray(connection.models) ? connection.models.length : 0,
            baseUrl: connection.baseUrl || '',
          };
        });
      const connectors = (mcp?.connections ?? [])
        .filter((connection) => typeof connection.id === 'string')
        .map((connection) => {
          let host = '';
          try { host = new URL(connection.url || '').hostname; } catch { /* host is optional */ }
          return {
            id: connection.id,
            name: connection.name || host || 'MCP connector',
            url: connection.url || '',
            tools: (Array.isArray(connection.tools) ? connection.tools : [])
              .filter((tool) => typeof tool.name === 'string' && tool.name)
              .map((tool) => ({ name: tool.name!, description: tool.description || '' })),
          };
        });
      const memories = (memory?.items ?? [])
        .filter((item) => typeof item.id === 'string')
        .map((item) => ({
          id: item.id,
          title: item.title || 'Untitled memory',
          content: item.content || '',
          tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === 'string') : [],
        }));
      setRemote({ providers, connectors, memories, admin: admin?.admin === true });
    });
    return () => { window.clearTimeout(localTimer); controller.abort(); };
  }, [open]);

  return useMemo(() => {
    const g = {
      actions: langId ? 'Aksi' : 'Actions',
      pages: langId ? 'Halaman' : 'Pages',
      chats: 'Chat',
      projects: langId ? 'Proyek' : 'Projects',
      connectors: langId ? 'Konektor' : 'Connectors',
      tools: langId ? 'Alat konektor' : 'Connector tools',
      plugins: 'Plugins',
      skills: 'Skills',
      memories: langId ? 'Memori' : 'Memory',
      providers: langId ? 'Provider AI' : 'AI providers',
      admin: 'Admin',
    };
    const pages: Array<{ href: string; id: string; idLabel: string; enLabel: string; keywords: string }> = [
      { href: '/ai', id: 'ai', idLabel: 'Chat AI', enLabel: 'AI chat', keywords: 'chat tanya asisten workspace generate gambar video dokumen' },
      { href: '/dashboard', id: 'dashboard', idLabel: 'Dashboard', enLabel: 'Dashboard', keywords: 'beranda overview ringkasan workspace' },
      { href: '/activity', id: 'activity', idLabel: 'Aktivitas', enLabel: 'Activity', keywords: 'activity log riwayatJob jobs' },
      { href: '/projects', id: 'projects', idLabel: 'Proyek', enLabel: 'Projects', keywords: 'project proyek instruksi files' },
      { href: '/artifacts', id: 'artifacts', idLabel: 'Pustaka karya', enLabel: 'Library', keywords: 'artifacts library pustaka file hasil generate' },
      { href: '/models', id: 'models', idLabel: 'Pustaka model', enLabel: 'Model library', keywords: 'models model katalog kapabilitas vision image video audio' },
      { href: '/providers', id: 'providers', idLabel: 'API key & provider', enLabel: 'API keys & providers', keywords: 'provider api key byok base url koneksi ai models' },
      { href: '/connectors', id: 'connectors', idLabel: 'Konektor', enLabel: 'Connectors', keywords: 'connectors mcp oauth konektor layanan' },
      { href: '/skills', id: 'skills', idLabel: 'Skill', enLabel: 'Skills', keywords: 'skills templates workflow instruksi impor github' },
      { href: '/plugins', id: 'plugins', idLabel: 'Plugin', enLabel: 'Plugins', keywords: 'plugins alat tools builtin mcp' },
      { href: '/personality', id: 'personality', idLabel: 'Personality', enLabel: 'Personality', keywords: 'personality persona gaya bahasa suara system prompt' },
      { href: '/memory', id: 'memory', idLabel: 'Memori', enLabel: 'Memory', keywords: 'memory memori catatan preferensi' },
      { href: '/profile', id: 'profile', idLabel: 'Profil', enLabel: 'Profile', keywords: 'profile akun account avatar' },
      { href: '/settings', id: 'settings', idLabel: 'Pengaturan', enLabel: 'Settings', keywords: 'settings pengaturan tema bahasa tampilan privasi' },
    ];
    const items: CommandItem[] = [
      { id: 'action-new-chat', label: langId ? 'Chat baru' : 'New chat', hint: 'N', group: g.actions, keywords: 'new chat obrolan percakapan', action: () => router.push('/ai') },
      ...pages.map((page) => ({
        id: 'page-' + page.id,
        label: langId ? page.idLabel : page.enLabel,
        hint: page.href,
        group: g.pages,
        keywords: page.keywords,
        action: () => router.push(page.href),
      })),
      ...(remote.admin ? [{ id: 'page-admin', label: 'Admin', hint: '/admin', group: g.admin, keywords: 'admin panel pengguna announcement pengumuman', action: () => router.push('/admin') }] : []),
      ...BUILTIN_PLUGINS.map((plugin) => ({
        id: 'plugin-' + plugin.id,
        label: plugin.name,
        hint: plugin.category,
        group: g.plugins,
        keywords: `${plugin.id} ${plugin.detail} tool alat`,
        idle: true,
        action: () => router.push('/plugins'),
      })),
      ...snapshot.skills.map((skill) => ({
        id: 'skill-' + skill.id,
        label: skill.name || 'Untitled skill',
        hint: langId ? 'Skill' : 'Skill',
        group: g.skills,
        keywords: skill.text,
        idle: true,
        action: () => router.push('/skills'),
      })),
      ...snapshot.chats.map((chat) => ({
        id: 'chat-' + chat.id,
        label: chat.title,
        hint: langId ? 'Chat' : 'Chat',
        group: g.chats,
        keywords: chat.keywords,
        idle: true,
        action: () => {
          if (options.onOpenChat) options.onOpenChat(chat.id);
          else router.push('/ai?chat=' + encodeURIComponent(chat.id));
        },
      })),
      ...snapshot.projects.map((project) => ({
        id: 'project-' + project.id,
        label: project.name,
        hint: langId ? 'Proyek' : 'Project',
        group: g.projects,
        keywords: `${project.description} ${project.instructions}`,
        idle: true,
        action: () => {
          if (options.onOpenProject) options.onOpenProject(project.id);
          else router.push('/ai?project=' + encodeURIComponent(project.id));
        },
      })),
      ...CONNECTOR_CATALOG.map((connector) => ({
        id: 'catalog-' + connector.id,
        label: connector.name,
        hint: connector.category,
        group: g.connectors,
        keywords: `${connector.id} ${connector.description} ${connector.category} konektor connector`,
        idle: true,
        action: () => router.push('/connectors/' + encodeURIComponent(connector.id)),
      })),
      ...remote.connectors.flatMap((connection) => [
        {
          id: 'mcp-' + connection.id,
          label: connection.name,
          hint: langId ? 'Terhubung' : 'Connected',
          group: g.tools,
          keywords: connection.url + ' ' + connection.tools.map((tool) => tool.name).join(' '),
          idle: true,
          action: () => router.push('/connectors'),
        },
        ...connection.tools.map((tool) => ({
          id: 'mcp-tool-' + connection.id + '-' + tool.name,
          label: tool.name,
          hint: connection.name,
          group: g.tools,
          keywords: tool.description,
          idle: true,
          action: () => router.push('/plugins'),
        })),
      ]),
      ...snapshot.memories.map((memory) => ({
        id: 'local-memory-' + memory.id,
        label: memory.title || 'Untitled memory',
        hint: langId ? 'Lokal' : 'Local',
        group: g.memories,
        keywords: `${memory.content} ${memory.tags.join(' ')}`,
        idle: true,
        action: () => router.push('/memory'),
      })),
      ...remote.memories.map((memory) => ({
        id: 'memory-' + memory.id,
        label: memory.title,
        hint: langId ? 'Tersimpan' : 'Saved',
        group: g.memories,
        keywords: `${memory.content} ${memory.tags.join(' ')}`,
        idle: true,
        action: () => router.push('/memory'),
      })),
      ...remote.providers.map((provider) => ({
        id: 'provider-' + provider.id,
        label: provider.label,
        hint: provider.models + (langId ? ' model' : ' models'),
        group: g.providers,
        keywords: provider.baseUrl,
        idle: true,
        action: () => router.push('/providers'),
      })),
    ];
    const seen = new Set<string>();
    return items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [langId, options, remote, router, snapshot]);
}
