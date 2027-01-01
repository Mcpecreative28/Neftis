import { describe, expect, it } from 'vitest';
import { AI_PREFIXES } from '../../components/chat/ai-prefixes';
import { CHAT_MODE_GROUPS, groupedModeCount, modeGroupFor, modeIcon, modeLabel } from '../../components/chat/chat-modes';

describe('chat mode groups', () => {
  it('places every prompt mode in exactly one group', () => {
    const grouped = CHAT_MODE_GROUPS.flatMap((group) => group.ids);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual(Object.keys(AI_PREFIXES).sort());
    expect(groupedModeCount()).toBe(Object.keys(AI_PREFIXES).length);
  });

  it('resolves labels and icons with a safe fallback', () => {
    expect(modeLabel('debug')).toBe('Debug');
    expect(modeLabel('')).toBe('General chat');
    expect(modeGroupFor('debug')?.id).toBe('code');
    expect(modeIcon('image-prompt')).toBe('image');
    expect(modeIcon('missing-mode')).toBe('spark');
  });
});
