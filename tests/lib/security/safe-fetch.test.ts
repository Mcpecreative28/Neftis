import { describe, expect, it } from 'vitest';
import { assertSafeUrl, isPublicIp } from '@/lib/security/safe-fetch';

describe('isPublicIp', () => {
  it('accepts public addresses', () => {
    expect(isPublicIp('8.8.8.8')).toBe(true);
    expect(isPublicIp('2606:4700::1111')).toBe(true);
  });

  it('rejects private, loopback, link-local and metadata ranges', () => {
    expect(isPublicIp('10.1.2.3')).toBe(false);
    expect(isPublicIp('172.16.0.9')).toBe(false);
    expect(isPublicIp('192.168.0.1')).toBe(false);
    expect(isPublicIp('127.0.0.1')).toBe(false);
    expect(isPublicIp('169.254.169.254')).toBe(false);
    expect(isPublicIp('100.64.0.1')).toBe(false);
    expect(isPublicIp('::1')).toBe(false);
    expect(isPublicIp('fd00::1')).toBe(false);
    expect(isPublicIp('fe80::1')).toBe(false);
  });
});

describe('assertSafeUrl', () => {
  it('accepts a plain public https URL', () => {
    expect(assertSafeUrl('https://example.com/v1')).toBeInstanceOf(URL);
  });

  it('blocks non-https schemes', () => {
    expect(() => assertSafeUrl('http://example.com')).toThrow('https://');
  });

  it('blocks internal hosts and metadata names', () => {
    expect(() => assertSafeUrl('https://localhost/v1')).toThrow();
    expect(() => assertSafeUrl('https://service.internal/v1')).toThrow();
    expect(() => assertSafeUrl('https://127.0.0.1/v1')).toThrow();
  });

  it('blocks explicit ports other than 443 and embedded credentials', () => {
    expect(() => assertSafeUrl('https://example.com:8443/v1')).toThrow();
    expect(() => assertSafeUrl('https://user:pass@example.com/v1')).toThrow();
  });
});
