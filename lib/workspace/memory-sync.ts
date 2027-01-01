'use client';

import { listMemory, saveMemory } from './storage';
import type { MemoryItem } from './types';

export const MEMORY_MIGRATION_KEY = 'nf-memory-cloud-migrated-v1';

async function parseItems(response: Response, fallback: string): Promise<MemoryItem[]> {
  if (!response.ok) throw new Error(fallback);
  const data = await response.json() as { items?: MemoryItem[] };
  if (!Array.isArray(data.items)) throw new Error(fallback);
  return data.items;
}

export async function fetchCloudMemory(): Promise<MemoryItem[]> {
  const response = await fetch('/api/workspace/memory', {
    credentials: 'same-origin', cache: 'no-store',
  });
  return parseItems(response, 'Memory request failed');
}

export async function pushCloudMemory(items: MemoryItem[]): Promise<MemoryItem[]> {
  const response = await fetch('/api/workspace/memory', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  return parseItems(response, 'Memory sync failed');
}

/**
 * Cloud is the source of truth once the one-time local migration is done.
 * Fresh browsers pull the cloud copy into local storage so chat context uses
 * the same memories on every device. If cloud is unavailable, local notes are
 * left untouched and chat keeps working with the last synced copy.
 */
export async function syncCloudMemory(): Promise<MemoryItem[]> {
  const localItems = listMemory();
  let cloudItems = await fetchCloudMemory();
  let migrated = false;
  try { migrated = window.localStorage.getItem(MEMORY_MIGRATION_KEY) === '1'; } catch { /* storage unavailable */ }
  if (!migrated) {
    if (localItems.length) cloudItems = await pushCloudMemory(localItems);
    try { window.localStorage.setItem(MEMORY_MIGRATION_KEY, '1'); } catch { /* storage unavailable */ }
  }
  saveMemory(cloudItems);
  return cloudItems;
}
