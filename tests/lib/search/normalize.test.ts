import { describe, expect, it } from 'vitest';
import { matchesSearch, normalizeSearchText, scoreSearch, searchTokens } from '../../../lib/search/normalize';

describe('workspace search normalization', () => {
  it('ignores accents, case and punctuation', () => {
    expect(normalizeSearchText('  Konektor: OAuth — Café  ')).toBe('konektor oauth cafe');
    expect(searchTokens('API-Key & Model')).toEqual(['api', 'key', 'model']);
  });

  it('requires every token to match anywhere in the haystack', () => {
    expect(matchesSearch('OAuth connector for Notion workspace', 'notion oauth')).toBe(true);
    expect(matchesSearch('OAuth connector for Notion workspace', 'notion github')).toBe(false);
    expect(matchesSearch('anything', '   ')).toBe(true);
  });

  it('ranks exact, prefix, label and metadata matches in order', () => {
    const query = 'skills';
    expect(scoreSearch('Skills', 'skills workspace', query)).toBe(4);
    expect(scoreSearch('Skills manager', 'skills workspace', query)).toBe(3);
    expect(scoreSearch('Manage skills', 'skills workspace', query)).toBe(2);
    expect(scoreSearch('Workspace', 'manage skills', query)).toBe(1);
    expect(scoreSearch('Workspace', 'billing', query)).toBe(0);
  });
});
