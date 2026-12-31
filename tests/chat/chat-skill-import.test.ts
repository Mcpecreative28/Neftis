import { afterEach, describe, expect, it, vi } from 'vitest';
import { importSkillRepo } from '../../components/chat/chat-skill-import';
import type { Skill } from '../../components/chat/types';
import type { SetStateAction } from 'react';

const skill = (id: string, name: string): Skill => ({ id, name, text: name, on: true });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('importSkillRepo', () => {
  it('imports repository skills and skips case-insensitive duplicates', async () => {
    const updates: SetStateAction<Skill[]>[] = [];
    const setSkills = (update: SetStateAction<Skill[]>) => updates.push(update);
    const toast = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, count: 3, skills: [skill('one', 'Existing'), skill('two', 'New'), skill('three', 'Another')] }),
    }));

    await importSkillRepo('https://github.com/example/skills', setSkills, toast);

    expect(fetch).toHaveBeenCalledWith('/api/skills/import', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://github.com/example/skills' }),
    });
    expect(updates).toHaveLength(1);
    const update = updates[0];
    const next = typeof update === 'function' ? update([skill('old', 'existing')]) : update;
    expect(next.map((item) => item.name)).toEqual(['existing', 'New', 'Another']);
    expect(toast).toHaveBeenCalledWith('3 skill ditemukan dari GitHub.');
  });

  it('rejects unsuccessful imports without changing skills', async () => {
    const setSkills = vi.fn();
    const toast = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ ok: false, error: 'Repository tidak valid.' }),
    }));

    await expect(importSkillRepo('invalid-url', setSkills, toast)).rejects.toThrow('Repository tidak valid.');
    expect(setSkills).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
  });
});
