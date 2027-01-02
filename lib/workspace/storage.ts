'use client';

import { STORAGE_KEYS, type MemoryItem, type ProjectItem, type SkillItem } from './types';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isMemoryItem(value: unknown): value is MemoryItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string'
    && typeof item.title === 'string'
    && typeof item.content === 'string'
    && typeof item.enabled === 'boolean'
    && Array.isArray(item.tags) && item.tags.every((tag) => typeof tag === 'string')
    && typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
    && typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt);
}

export function listMemory(): MemoryItem[] {
  const raw = read<unknown>(STORAGE_KEYS.memory, []);
  return Array.isArray(raw) ? raw.filter(isMemoryItem) : [];
}

export function saveMemory(items: MemoryItem[]) {
  write(STORAGE_KEYS.memory, items);
}

export function upsertMemory(item: MemoryItem): MemoryItem[] {
  const all = listMemory();
  const i = all.findIndex((x) => x.id === item.id);
  if (i >= 0) all[i] = item;
  else all.unshift(item);
  saveMemory(all);
  return all;
}

export function deleteMemory(id: string): MemoryItem[] {
  const next = listMemory().filter((x) => x.id !== id);
  saveMemory(next);
  return next;
}

export function listProjects(): ProjectItem[] {
  const raw = read<Array<Partial<ProjectItem> & { id: string; name: string }>>(STORAGE_KEYS.projects, []);
  return raw.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? '',
    instructions: p.instructions ?? '',
    chatIds: Array.isArray(p.chatIds) ? p.chatIds : [],
    files: Array.isArray(p.files) ? p.files : [],
    createdAt: p.createdAt ?? Date.now(),
    updatedAt: p.updatedAt ?? Date.now(),
  }));
}

export function saveProjects(items: ProjectItem[]) {
  write(STORAGE_KEYS.projects, items);
}

export function upsertProject(item: ProjectItem): ProjectItem[] {
  const all = listProjects();
  const i = all.findIndex((x) => x.id === item.id);
  if (i >= 0) all[i] = item;
  else all.unshift(item);
  saveProjects(all);
  return all;
}

export function deleteProject(id: string): ProjectItem[] {
  const next = listProjects().filter((x) => x.id !== id);
  saveProjects(next);
  return next;
}

export function listSkills(): SkillItem[] {
  return read<SkillItem[]>(STORAGE_KEYS.skills, []);
}

export function saveSkills(items: SkillItem[]) {
  write(STORAGE_KEYS.skills, items);
}

export function upsertSkill(item: SkillItem): SkillItem[] {
  const all = listSkills();
  const i = all.findIndex((x) => x.id === item.id);
  if (i >= 0) all[i] = item;
  else all.unshift(item);
  saveSkills(all);
  return all;
}

export function deleteSkill(id: string): SkillItem[] {
  const next = listSkills().filter((x) => x.id !== id);
  saveSkills(next);
  return next;
}

/** Enabled memory entries for injection into chat system context. */
export function enabledMemoryText(limit = 8): string {
  return listMemory()
    .filter((m) => m.enabled && m.content.trim())
    .slice(0, limit)
    .map((m) => `### ${m.title}\n${m.content.trim()}`)
    .join('\n\n');
}
