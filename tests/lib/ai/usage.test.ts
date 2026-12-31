import { describe, expect, it } from 'vitest';
import { estimateTokensFromText } from '@/lib/ai/usage';

describe('estimateTokensFromText', () => {
  it('returns zero for empty or whitespace-only input', () => {
    expect(estimateTokensFromText('')).toBe(0);
    expect(estimateTokensFromText('   ')).toBe(0);
  });

  it('returns a positive estimate for ordinary text', () => {
    expect(estimateTokensFromText('hello world')).toBe(3);
  });

  it('counts Unicode code points instead of UTF-16 code units', () => {
    expect(estimateTokensFromText('😀😀😀😀')).toBe(1);
  });
});
