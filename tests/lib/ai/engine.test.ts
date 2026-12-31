import { describe, expect, it } from 'vitest';
import { authHeaders, buildHistory, buildRequest, classifyModel, type Msg, type Route } from '@/lib/ai/engine';

const route = (baseUrl: string, model = 'test-model'): Route => ({ id: 'r1', label: 'r1', baseUrl, key: 'sk-test', model });
const opts = { system: 'sys', history: [] as unknown[], tools: [], level: 'off' as const, maxOut: 100 };
const msgs: Msg[] = [{ role: 'user', content: 'hi', files: [] }];

describe('authHeaders', () => {
  it('accepts raw keys and Bearer-prefixed values', () => {
    expect(authHeaders('anthropic', 'Bearer sk-x')).toEqual({ 'x-api-key': 'sk-x', 'anthropic-version': '2023-06-01' });
    expect(authHeaders('gemini', 'sk-x')).toEqual({ 'x-goog-api-key': 'sk-x' });
    expect(authHeaders('openai', 'sk-x')).toEqual({ Authorization: 'Bearer sk-x' });
  });
});

describe('buildHistory', () => {
  it('maps roles per provider', () => {
    expect(buildHistory('anthropic', msgs)).toEqual([{ role: 'user', content: 'hi' }]);
    expect(buildHistory('gemini', msgs)).toEqual([{ role: 'user', parts: [{ text: 'hi' }] }]);
    expect(buildHistory('openai', msgs)).toEqual([{ role: 'user', content: 'hi' }]);
  });
});

describe('buildRequest', () => {
  it('targets the Anthropic messages endpoint with extended thinking when asked', () => {
    const req = buildRequest('anthropic', route('https://api.anthropic.com/v1'), { ...opts, level: 'medium' });
    expect(req.url).toBe('https://api.anthropic.com/v1/messages');
    const body = JSON.parse(req.body) as { max_tokens: number; thinking: { budget_tokens: number } };
    expect(body.max_tokens).toBe(4096 + 1024);
    expect(body.thinking.budget_tokens).toBe(4096);
  });

  it('targets the Gemini streaming endpoint', () => {
    const req = buildRequest('gemini', route('https://generativelanguage.googleapis.com/v1beta', 'gemini-2.0-flash'), opts);
    // Google uses a colon in the path (model:streamGenerateContent); only the model id is URI-encoded.
    expect(req.url).toContain(':streamGenerateContent');
    expect(req.url).toContain('alt=sse');
  });

  it('uses max_tokens on OpenAI-compatible gateways and includes usage when known', () => {
    const req = buildRequest('openai', route('https://openrouter.ai/api/v1'), opts);
    expect(req.url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(req.body) as { stream: boolean; stream_options?: unknown; max_tokens: number };
    expect(body.stream).toBe(true);
    expect(body.max_tokens).toBe(100);
    expect(body.stream_options).toBeDefined();
  });
});

describe('classifyModel', () => {
  it('separates non-chat models by name', () => {
    expect(classifyModel('dall-e-3').kind).toBe('image-generation');
    expect(classifyModel('sora-2').kind).toBe('video-generation');
    expect(classifyModel('text-embedding-3-small').kind).toBe('embedding');
  });

  it('marks vision-capable chat models from the name', () => {
    const result = classifyModel('gpt-4o');
    expect(result.kind).toBe('chat');
    expect(result.capabilities).toContain('vision');
  });
});
