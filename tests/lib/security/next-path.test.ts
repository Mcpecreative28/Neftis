import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../../../lib/auth/next-path';

describe('safeNextPath', () => {
  it('keeps normal same-origin paths', () => {
    expect(safeNextPath('/ai')).toBe('/ai');
    expect(safeNextPath('%2Fsettings%3Ftab%3Dkeys')).toBe('/settings?tab=keys');
  });

  it('rejects external, protocol-relative, backslash, control, and auth-loop paths', () => {
    for (const value of ['https://evil.example', '//evil.example', '/\\evil.example', '/%5Cevil.example', '/%2F%2Fevil.example', '/%09/evil', '/login', '/api/auth', '/register?next=/ai']) {
      expect(safeNextPath(value)).toBe('/dashboard');
    }
  });
});
