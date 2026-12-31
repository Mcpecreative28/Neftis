import type { Dispatch, SetStateAction } from 'react';
import type { Skill } from './types';

type SetSkills = Dispatch<SetStateAction<Skill[]>>;

export async function importSkillRepo(
  url: string,
  setSkills: SetSkills,
  toast: (message: string) => void,
) {
  const response = await fetch('/api/skills/import', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const result = await response.json() as { ok?: boolean; error?: string; skills?: Skill[]; count?: number };
  if (!response.ok || !result.ok || !result.skills?.length) {
    throw new Error(result.error || 'Impor skill gagal.');
  }

  const incoming = result.skills;
  setSkills((current) => {
    const keys = new Set(current.map((skill) => skill.name.toLowerCase()));
    return [...current, ...incoming.filter((skill) => !keys.has(skill.name.toLowerCase()))];
  });
  toast((result.count ?? incoming.length) + ' skill ditemukan dari GitHub.');
}
