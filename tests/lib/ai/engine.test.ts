import { describe, expect, it } from 'vitest';
import { authHeaders, buildHistory, buildRequest, classifyModel, classifyModelRecord, type Msg, type Route } from '@/lib/ai/engine';
import { sanitizeApiKey } from '@/lib/ai/api-key';

const route = (baseUrl: string, model = 'test-model'): Route => ({ id: 'r1', label: 'r1', baseUrl, key: 'sk-test', model });
const opts = { system: 'sys', history: [] as unknown[], tools: [], level: 'off' as const, maxOut: 100 };
const msgs: Msg[] = [{ role: 'user', content: 'hi', files: [] }];

describe('authHeaders', () => {
  it('accepts raw keys and Bearer-prefixed values', () => {
    expect(authHeaders('anthropic', 'Bearer sk-x')).toEqual({ 'x-api-key': 'sk-x', 'anthropic-version': '2023-06-01' });
    expect(authHeaders('gemini', 'sk-x')).toEqual({ 'x-goog-api-key': 'sk-x' });
    expect(authHeaders('openai', 'sk-x')).toEqual({ Authorization: 'Bearer sk-x' });
  });

  it('normalizes pasted bearer prefixes and stray whitespace', () => {
    expect(sanitizeApiKey('  Bearer Bearer sk-abc 123\n')).toBe('sk-abc123');
    expect(sanitizeApiKey('\tBearer\tsk-abc\r\n')).toBe('sk-abc');
    expect(authHeaders('openai', ' Bearer sk-abc123\n')).toEqual({ Authorization: 'Bearer sk-abc123' });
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

describe('provider-declared model metadata', () => {
  it('uses modality metadata for vision chat models and marks provider confidence', () => {
    const model = classifyModelRecord({
      id: 'corp/assistant-x',
      architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
    });
    expect(model.kind).toBe('chat');
    expect(model.capabilities).toEqual(['text', 'vision']);
    expect(model.confidence).toBe('provider');
  });

  it('detects image, video, audio, embedding, and rerank models from metadata', () => {
    expect(classifyModelRecord({
      id: 'corp/painter-x',
      architecture: { input_modalities: ['text'], output_modalities: ['image'] },
    })).toMatchObject({ kind: 'image-generation', capabilities: ['image-generation'], confidence: 'provider' });
    expect(classifyModelRecord({
      id: 'corp/motion-x',
      architecture: { input_modalities: ['text', 'image'], output_modalities: ['video'] },
    })).toMatchObject({ kind: 'video-generation', capabilities: ['vision', 'video-generation'], confidence: 'provider' });
    expect(classifyModelRecord({
      id: 'corp/voice-x',
      endpoints: ['/v1/audio/speech'],
    })).toMatchObject({ kind: 'audio', capabilities: ['audio-output'], confidence: 'provider' });
    expect(classifyModelRecord({
      id: 'corp/vector-x',
      type: 'embedding',
    })).toMatchObject({ kind: 'embedding', capabilities: ['embeddings'], confidence: 'provider' });
    expect(classifyModelRecord({
      id: 'corp/ranker-x',
      supported_endpoints: ['/rerank'],
    })).toMatchObject({ kind: 'reranking', capabilities: ['reranking'], confidence: 'provider' });
  });

  it('removes name-based vision when provider metadata declares text-only input', () => {
    const model = classifyModelRecord({
      id: 'gpt-4o-mini',
      architecture: { input_modalities: ['text'], output_modalities: ['text'] },
    });
    expect(model).toEqual({ kind: 'chat', capabilities: ['text'], confidence: 'provider' });
  });

  it('keeps audio chat models as chat when both text and audio are declared', () => {
    const model = classifyModelRecord({
      id: 'corp/voice-chat-x',
      architecture: { input_modalities: ['text', 'audio'], output_modalities: ['text', 'audio'] },
    });
    expect(model.kind).toBe('chat');
    expect(model.capabilities).toEqual(['text', 'audio-input', 'audio-output']);
    expect(model.confidence).toBe('provider');
  });

  it('falls back to name detection when payload has no capability metadata', () => {
    expect(classifyModelRecord({ id: 'dall-e-3', object: 'model' })).toEqual(classifyModel('dall-e-3'));
  });
});
