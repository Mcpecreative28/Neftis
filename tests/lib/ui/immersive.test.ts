import { describe, expect, it } from 'vitest';
import { resolveImmersive } from '@/lib/ui/immersive';

describe('resolveImmersive', () => {
  it('stays visible near the top and when movement is tiny', () => {
    expect(resolveImmersive(false, 20, 80)).toBe(false);
    expect(resolveImmersive(false, 90, 85)).toBe(false);
    expect(resolveImmersive(true, 50, 90)).toBe(false);
  });

  it('hides after a clear downward scroll past the threshold', () => {
    expect(resolveImmersive(false, 120, 100)).toBe(true);
    expect(resolveImmersive(false, 72, 50)).toBe(false);
  });

  it('returns after a clear upward scroll and keeps state otherwise', () => {
    expect(resolveImmersive(true, 150, 160)).toBe(false);
    expect(resolveImmersive(true, 150, 154)).toBe(true);
    expect(resolveImmersive(true, 150, 150)).toBe(true);
  });

  it('ignores invalid measurements', () => {
    expect(resolveImmersive(true, Number.NaN, 100)).toBe(true);
    expect(resolveImmersive(false, 100, Number.POSITIVE_INFINITY)).toBe(false);
  });
});
