import { describe, expect, it } from 'vitest';
import { isSameOriginMutation, isSameOriginNavigation } from '../../../lib/security/request-origin';

const request = (url: string, headers: Record<string, string> = {}) => new Request(url, { method: 'POST', headers });

describe('isSameOriginMutation', () => {
  it('accepts a matching origin and host', () => {
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat', {
      origin: 'https://neftis.vercel.app',
      'sec-fetch-site': 'same-origin',
    }))).toBe(true);
  });

  it('accepts a matching forwarded host and protocol', () => {
    expect(isSameOriginMutation(request('http://internal/api/chat', {
      origin: 'https://neftis.vercel.app',
      'x-forwarded-host': 'neftis.vercel.app',
      'x-forwarded-proto': 'https',
    }))).toBe(true);
  });

  it('rejects cross-site requests even without Origin', () => {
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat', { 'sec-fetch-site': 'cross-site' }))).toBe(false);
  });

  it('rejects a mismatched host, scheme, or referer fallback', () => {
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat', { origin: 'https://evil.example' }))).toBe(false);
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat', { origin: 'http://neftis.vercel.app' }))).toBe(false);
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat', { referer: 'https://evil.example/page' }))).toBe(false);
  });

  it('uses the referer when Origin is absent and keeps headerless server calls usable', () => {
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat', { referer: 'https://neftis.vercel.app/ai' }))).toBe(true);
    expect(isSameOriginMutation(request('https://neftis.vercel.app/api/chat'))).toBe(true);
  });
});

describe('isSameOriginNavigation', () => {
  const get = (headers: Record<string, string> = {}) => new Request('https://neftis.vercel.app/api/mcp/oauth/start', { headers });
  it('accepts same-origin GET navigation', () => {
    expect(isSameOriginNavigation(get({ 'sec-fetch-site': 'same-origin' }))).toBe(true);
    expect(isSameOriginNavigation(get({ referer: 'https://neftis.vercel.app/connectors' }))).toBe(true);
  });
  it('rejects cross-site, same-site and headerless GET requests', () => {
    expect(isSameOriginNavigation(get({ 'sec-fetch-site': 'cross-site' }))).toBe(false);
    expect(isSameOriginNavigation(get({ 'sec-fetch-site': 'same-site' }))).toBe(false);
    expect(isSameOriginNavigation(get({ referer: 'https://evil.example/' }))).toBe(false);
    expect(isSameOriginNavigation(get())).toBe(false);
  });
});
