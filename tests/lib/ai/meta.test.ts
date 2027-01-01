import { describe, expect, it } from 'vitest';
import { compatibleBaseCandidates, hostKind, normalizeBaseUrl, resolveBaseUrl, withApiFormat } from '@/lib/ai/meta';

describe('normalizeBaseUrl', () => {
  it('strips known endpoint paths and trims slashes', () => {
    expect(normalizeBaseUrl('https://x.com/v1/chat/completions')).toBe('https://x.com/v1');
    expect(normalizeBaseUrl('https://x.com/v1/')).toBe('https://x.com/v1');
  });

  it('defaults official hosts to their versioned root', () => {
    expect(normalizeBaseUrl('https://api.openai.com')).toBe('https://api.openai.com/v1');
    expect(normalizeBaseUrl('https://generativelanguage.googleapis.com')).toBe('https://generativelanguage.googleapis.com/v1beta');
  });

  it('rejects credentials in the URL', () => {
    expect(() => normalizeBaseUrl('https://user:pass@x.com/v1')).toThrow();
  });

  it('rejects API keys passed as query parameters', () => {
    expect(() => normalizeBaseUrl('https://x.com/v1?api_key=abc')).toThrow();
  });

  it('keeps an explicit protocol marker and strips endpoint suffixes', () => {
    const marked = withApiFormat('https://gateway.example.com/v1/chat/completions', 'gemini');
    expect(marked).toBe('https://gateway.example.com/v1#format=gemini');
    expect(normalizeBaseUrl(marked)).toBe(marked);
    expect(hostKind(marked)).toBe('gemini');
  });

  it('keeps the Anthropic root versioned for the free local proxy', () => {
    expect(normalizeBaseUrl('http://127.0.0.1:8082')).toBe('http://127.0.0.1:8082/v1');
    expect(normalizeBaseUrl('http://127.0.0.1:8082#format=anthropic')).toBe('http://127.0.0.1:8082/v1#format=anthropic');
  });
});

describe('hostKind', () => {
  it('detects the API style from the host', () => {
    expect(hostKind('https://api.anthropic.com/v1')).toBe('anthropic');
    expect(hostKind('https://generativelanguage.googleapis.com/v1beta')).toBe('gemini');
    expect(hostKind('https://generativelanguage.googleapis.com/v1beta/openai')).toBe('openai');
    expect(hostKind('https://openrouter.ai/api/v1')).toBe('openai');
    expect(hostKind('https://my-own-host.example.com/v1')).toBe('openai');
    expect(hostKind('https://gateway.example.com/v1#format=anthropic')).toBe('anthropic');
    expect(hostKind('https://generativelanguage.googleapis.com/v1beta/openai')).toBe('openai');
  });
});

describe('resolveBaseUrl', () => {
  it('keeps an explicit base URL', () => {
    expect(resolveBaseUrl('https://x.com/v1', 'sk-ant-abc')).toBe('https://x.com/v1');
  });

  it('resolves official endpoints from well-known key formats', () => {
    expect(resolveBaseUrl('', 'sk-ant-abc123')).toBe('https://api.anthropic.com/v1');
    expect(resolveBaseUrl('', 'AIzaSyABC')).toBe('https://generativelanguage.googleapis.com/v1beta');
    expect(resolveBaseUrl('', 'sk-or-v1-abc')).toBe('https://openrouter.ai/api/v1');
    expect(resolveBaseUrl('', 'gsk_abc')).toBe('https://api.groq.com/openai/v1');
  });

  it('refuses unknown key formats without a base URL', () => {
    expect(() => resolveBaseUrl('', 'not-a-known-format')).toThrow();
  });
});

describe('compatibleBaseCandidates', () => {
  it('stays on the same origin and lists the configured path first', () => {
    const candidates = compatibleBaseCandidates('https://api.groq.com/openai/v1');
    expect(candidates[0]).toBe('https://api.groq.com/openai/v1');
    expect(candidates.length).toBeLessThanOrEqual(6);
    for (const candidate of candidates) expect(candidate.startsWith('https://api.groq.com')).toBe(true);
  });
});
