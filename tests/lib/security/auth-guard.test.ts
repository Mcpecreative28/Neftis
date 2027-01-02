import { describe, expect, it } from 'vitest';
import { authClientIp, authRateRule, extractAuthEmail, hashIdentifier } from '../../../lib/security/auth-guard';

describe('authRateRule', () => {
  it('classifies credential endpoints and ignores reads', () => {
    expect(authRateRule('/api/auth/sign-in/email', 'POST')).toMatchObject({ scope: 'auth-signin', ipLimit: 40, accountLimit: 15 });
    expect(authRateRule('/api/auth/sign-up/email', 'POST')).toMatchObject({ scope: 'auth-signup' });
    expect(authRateRule('/api/auth/email-otp/verify-email', 'POST')).toMatchObject({ scope: 'auth-otp' });
    expect(authRateRule('/api/auth/forget-password', 'POST')).toMatchObject({ scope: 'auth-reset' });
    expect(authRateRule('/api/auth/sign-in/email', 'GET')).toBeNull();
    expect(authRateRule('/api/chat', 'POST')).toBeNull();
  });

  it('keeps a conservative fallback for unknown auth mutations', () => {
    expect(authRateRule('/api/auth/unknown-action', 'DELETE')).toMatchObject({ scope: 'auth-general' });
  });
});

describe('auth identifiers', () => {
  it('normalizes email and rejects oversized input', () => {
    expect(extractAuthEmail({ email: '  User@Example.COM ' })).toBe('user@example.com');
    expect(extractAuthEmail({ email: 'x'.repeat(300) + '@example.com' })).toBeNull();
    expect(extractAuthEmail({ email: { nested: true } })).toBeNull();
    expect(extractAuthEmail(null)).toBeNull();
  });

  it('hashes identifiers and never returns the raw value', () => {
    const hashed = hashIdentifier('203.0.113.9');
    expect(hashed).toHaveLength(40);
    expect(hashed).not.toContain('203.0.113.9');
    expect(hashIdentifier('203.0.113.9')).toBe(hashed);
  });

  it('extracts only plausible IP header values', () => {
    expect(authClientIp(new Headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))).toBe('203.0.113.9');
    expect(authClientIp(new Headers({ 'x-real-ip': '2001:db8::1' }))).toBe('2001:db8::1');
    expect(authClientIp(new Headers({ 'x-forwarded-for': 'evil<script>' }))).toBe('unknown');
  });
});
