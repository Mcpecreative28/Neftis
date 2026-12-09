import { safeFetch } from '../security/safe-fetch';
import { hostOf, type Kind } from './meta';

export type Level = 'auto' | 'off' | 'low' | 'medium' | 'high' | 'max';
export type F = { kind: 'image' | 'pdf' | 'text'; name: string; mime: string; data: string };
export type Msg = { role: 'user' | 'assistant'; content: string; files: F[] };
export type Tool = { name: string; description: string; schema: Record<string, unknown> };
export type Call = { id: string; name: string; args: string };
export type Round = { text: string; calls: Call[]; blocks: Record<string, unknown>[]; inTok?: number; outTok?: number };
export type Emit = (e: Record<string, unknown>) => void;
export type Route = { id: string; label: string; baseUrl: string; key: string; model: string };

export class RouteError extends Error {
  status: number;
  started: boolean;
  constructor(message: string, status: number, started: boolean) {
    super(message);
    this.status = status;
    this.started = started;
  }
}

export const LEVELS: readonly string[] = ['auto', 'off', 'low', 'medium', 'high', 'max'];
const ANTH: Record<Level, number> = { auto: 0, off: 0, low: 1024, medium: 4096, high: 10000, max: 24000 };
const GEM: Record<Level, number> = { auto: -1, off: 0, low: 1024, medium: 4096, high: 12288, max: 24576 };
const NUDGE: Record<Level, string> = {
  auto: 'Choose reasoning depth based on the complexity of the task. Keep the final response focused.',
  off: '',
  low: '',
  medium: 'Think the problem through step by step before you answer.',
  high: 'Reason carefully, check your work and consider edge cases before you answer.',
  max: 'Reason as deeply as you can: explore alternatives, verify each step and double-check the final answer before you reply.',
};
const trim = (s: string) => s.replace(/\/+$/, '');
function apiUrl(base: string, path: string, query: Record<string, string> = {}): string {
  const url = new URL(base);
  url.pathname = url.pathname.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return url.toString();
}

export function authHeaders(kind: Kind, key: string): Record<string, string> {
  // Accept either a raw API key or a pasted "Bearer <key>" value.
  const token = key.trim().replace(/^Bearer\s+/i, '');
  if (kind === 'anthropic') return { 'x-api-key': token, 'anthropic-version': '2023-06-01' };
  if (kind === 'gemini') return { 'x-goog-api-key': token };
  return { Authorization: 'Bearer ' + token };
}

const fileText = (f: F) => 'File ' + f.name + ':\n' + f.data;

function anthropicContent(m: Msg) {
  if (!m.files.length) return m.content;
  const blocks = m.files.map((f) =>
    f.kind === 'image' ? { type: 'image', source: { type: 'base64', media_type: f.mime, data: f.data } }
    : f.kind === 'pdf' ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.data } }
    : { type: 'text', text: fileText(f) });
  return [...blocks, { type: 'text', text: m.content }];
}

function geminiParts(m: Msg) {
  const parts = m.files.map((f) => (f.kind === 'text' ? { text: fileText(f) } : { inlineData: { mimeType: f.mime, data: f.data } }));
  return [...parts, { text: m.content }];
}

function openaiMessage(m: Msg) {
  if (!m.files.length) return { role: m.role, content: m.content };
  const text = [...m.files.filter((f) => f.kind === 'text').map(fileText), m.content].join('\n\n');
  const images = m.files.filter((f) => f.kind === 'image').map((f) => ({ type: 'image_url', image_url: { url: 'data:' + f.mime + ';base64,' + f.data } }));
  return { role: m.role, content: images.length ? [{ type: 'text', text }, ...images] : text };
}

export function buildHistory(kind: Kind, msgs: Msg[]): unknown[] {
  if (kind === 'anthropic') return msgs.map((m) => ({ role: m.role, content: anthropicContent(m) }));
  if (kind === 'gemini') return msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: geminiParts(m) }));
  return msgs.map(openaiMessage);
}

export function buildRequest(kind: Kind, r: Route, o: { system: string; history: unknown[]; tools: Tool[]; level: Level; maxOut: number }) {
  const rawBase = trim(r.baseUrl);
  const providerHost = hostOf(rawBase);
  const canonicalBase = providerHost === 'api.aimlapi.com' ? rawBase.replace(/\/models$/i, '') : rawBase;
  const base = providerHost === 'api.aimlapi.com' && !/\/v\d+$/i.test(canonicalBase) ? canonicalBase + '/v1' : canonicalBase;
  const headers = authHeaders(kind, r.key);
  if (kind === 'anthropic') {
    const budget = ANTH[o.level];
    const max = Math.max(o.maxOut || 16000, budget ? budget + 1024 : 0);
    return {
      url: apiUrl(base, 'messages'),
      headers,
      body: JSON.stringify({
        model: r.model,
        max_tokens: max,
        stream: true,
        ...(budget ? { thinking: { type: 'enabled', budget_tokens: budget } } : {}),
        ...(o.system ? { system: o.system } : {}),
        ...(o.tools.length ? { tools: o.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema })) } : {}),
        messages: o.history,
      }),
    };
  }
  if (kind === 'gemini') {
    const gb = o.level === 'off' ? (/flash/i.test(r.model) ? 0 : -1) : GEM[o.level];
    const gen = {
      ...(o.maxOut ? { maxOutputTokens: o.maxOut } : {}),
      ...(gb >= 0 ? { thinkingConfig: { thinkingBudget: gb, ...(gb > 0 ? { includeThoughts: true } : {}) } } : {}),
    };
    return {
      url: apiUrl(base, 'models/' + encodeURIComponent(r.model) + ':streamGenerateContent', { alt: 'sse' }),
      headers,
      body: JSON.stringify({
        ...(o.system ? { systemInstruction: { parts: [{ text: o.system }] } } : {}),
        ...(Object.keys(gen).length ? { generationConfig: gen } : {}),
        ...(o.tools.length ? { tools: [{ functionDeclarations: o.tools.map((tool) => ({ name: tool.name, description: tool.description, parameters: tool.schema })) }], toolConfig: { functionCallingConfig: { mode: 'AUTO' } } } : {}),
        contents: o.history,
      }),
    };
  }
  const host = providerHost;
  const official = host === 'api.openai.com';
  const native = official && /^(o\d|gpt-5)/.test(r.model);
  const sys = [o.system, native ? '' : NUDGE[o.level]].filter(Boolean).join('\n\n');
  const known = /(openai\.com|deepseek\.com|groq\.com|openrouter\.ai)$/.test(host);
  return {
    url: apiUrl(base, 'chat/completions'),
    headers,
    body: JSON.stringify({
      model: r.model,
      stream: true,
      ...(known ? { stream_options: { include_usage: true } } : {}),
      ...(o.maxOut ? (official ? { max_completion_tokens: o.maxOut } : { max_tokens: o.maxOut }) : {}),
      ...(native && o.level !== 'off' && o.level !== 'auto' ? { reasoning_effort: o.level === 'max' ? 'high' : o.level } : {}),
      ...(o.tools.length ? { tools: o.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.schema } })) } : {}),
      messages: [...(sys ? [{ role: 'system', content: sys }] : []), ...o.history],
    }),
  };
}

export async function readRound(kind: Kind, body: ReadableStream<Uint8Array>, emit: Emit): Promise<Round> {
  const dec = new TextDecoder();
  const reader = body.getReader();
  const r: Round = { text: '', calls: [], blocks: [] };
  const blocks: Record<number, Record<string, unknown>> = {};
  const oa: Record<number, Call> = {};

  const handle = (j: Record<string, unknown>) => {
    if (kind === 'anthropic') {
      const type = j.type;
      if (type === 'message_start') {
        const u = (j.message as { usage?: { input_tokens?: number } } | undefined)?.usage;
        if (u?.input_tokens) r.inTok = u.input_tokens;
      } else if (type === 'content_block_start') {
        const cb = (j.content_block ?? {}) as Record<string, unknown>;
        blocks[Number(j.index)] = { ...cb, _json: '' };
        if (cb.type === 'tool_use') emit({ t: 'toolprep', name: String(cb.name ?? '') });
      } else if (type === 'content_block_delta') {
        const b = blocks[Number(j.index)];
        const d = (j.delta ?? {}) as Record<string, string>;
        if (!b) return;
        if (d.type === 'text_delta') {
          b.text = String(b.text ?? '') + d.text;
          r.text += d.text;
          emit({ t: 'text', d: d.text });
        } else if (d.type === 'thinking_delta') {
          b.thinking = String(b.thinking ?? '') + d.thinking;
          emit({ t: 'think' });
        } else if (d.type === 'signature_delta') {
          b.signature = d.signature;
        } else if (d.type === 'input_json_delta') {
          b._json = String(b._json) + d.partial_json;
        }
      } else if (type === 'message_delta') {
        const u = j.usage as { output_tokens?: number } | undefined;
        if (u?.output_tokens) r.outTok = u.output_tokens;
      } else if (type === 'error') {
        throw new Error(String((j.error as { message?: string } | undefined)?.message ?? 'Provider error'));
      }
      return;
    }
    if (kind === 'gemini') {
      if (j.error) throw new Error(String((j.error as { message?: string }).message ?? 'Provider error'));
      const cand = (j.candidates as { content?: { parts?: { text?: string; thought?: boolean; functionCall?: { name?: string; args?: Record<string, unknown> } }[] } }[] | undefined)?.[0];
      for (const p of cand?.content?.parts ?? []) {
        if (p.functionCall && typeof p.functionCall.name === 'string') {
          r.calls.push({ id: 'gemini_' + r.calls.length, name: p.functionCall.name, args: JSON.stringify(p.functionCall.args ?? {}) });
          continue;
        }
        if (!p.text) continue;
        if (p.thought) emit({ t: 'think' });
        else { r.text += p.text; emit({ t: 'text', d: p.text }); }
      }
      const um = j.usageMetadata as { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } | undefined;
      if (um) {
        r.inTok = um.promptTokenCount;
        r.outTok = (um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0);
      }
      return;
    }
    if (j.error) {
      const e = j.error as { message?: string } | string;
      throw new Error(typeof e === 'string' ? e : e.message ?? 'Provider error');
    }
    const u = j.usage as { prompt_tokens?: number; completion_tokens?: number } | undefined;
    if (u) {
      r.inTok = u.prompt_tokens;
      r.outTok = u.completion_tokens;
    }
    const ch = (j.choices as { delta?: Record<string, unknown> }[] | undefined)?.[0];
    const d = ch?.delta;
    if (!d) return;
    const reason = d.reasoning_content ?? d.reasoning;
    if (typeof reason === 'string' && reason) emit({ t: 'think' });
    if (typeof d.content === 'string' && d.content) {
      r.text += d.content;
      emit({ t: 'text', d: d.content });
    }
    const tcs = d.tool_calls as { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] | undefined;
    if (tcs) {
      for (const tc of tcs) {
        const i = tc.index ?? 0;
        const c = oa[i] ?? (oa[i] = { id: '', name: '', args: '' });
        if (tc.id) c.id = tc.id;
        if (tc.function?.name) c.name += tc.function.name;
        if (tc.function?.arguments) c.args += tc.function.arguments;
        if (c.name && !c.args) emit({ t: 'toolprep', name: c.name });
      }
    }
  };

  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      let j: Record<string, unknown> | null = null;
      try {
        j = JSON.parse(data) as Record<string, unknown>;
      } catch {
        /* partial line */
      }
      if (j) handle(j);
    }
  }

  for (const i of Object.keys(blocks).map(Number).sort((a, b) => a - b)) {
    const b = { ...blocks[i] };
    const js = String(b._json ?? '');
    delete b._json;
    if (b.type === 'tool_use') {
      let input: Record<string, unknown> = {};
      try {
        input = js ? (JSON.parse(js) as Record<string, unknown>) : {};
      } catch {
        /* keep empty */
      }
      b.input = input;
      r.calls.push({ id: String(b.id), name: String(b.name), args: JSON.stringify(input) });
      r.blocks.push(b);
    } else if (b.type === 'text') {
      if (b.text) r.blocks.push(b);
    } else {
      r.blocks.push(b);
    }
  }
  for (const k of Object.keys(oa).map(Number).sort((a, b) => a - b)) {
    const c = oa[k];
    r.calls.push({ id: c.id || 'call_' + k, name: c.name, args: c.args });
  }
  return r;
}

export function appendTurn(kind: Kind, history: unknown[], rd: Round, results: { id: string; name: string; text: string; error: boolean }[]) {
  if (kind === 'gemini') {
    history.push({ role: 'model', parts: rd.calls.map((call) => ({ functionCall: { name: call.name, args: JSON.parse(call.args || '{}') as Record<string, unknown> } })) });
    history.push({ role: 'user', parts: results.map((result) => ({ functionResponse: { name: result.name, response: { content: result.text, error: result.error } } })) });
    return;
  }
  if (kind === 'anthropic') {
    history.push({ role: 'assistant', content: rd.blocks });
    history.push({ role: 'user', content: results.map((x) => ({ type: 'tool_result', tool_use_id: x.id, content: x.text, ...(x.error ? { is_error: true } : {}) })) });
    return;
  }
  history.push({ role: 'assistant', content: rd.text || null, tool_calls: rd.calls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.args || '{}' } })) });
  for (const x of results) history.push({ role: 'tool', tool_call_id: x.id, content: x.text });
}

/** Remaining quota, as far as the provider exposes it in response headers. */
export function limitInfo(h: Headers): string {
  const pick = (...ks: string[]) => {
    for (const k of ks) {
      const v = h.get(k);
      if (v) return v;
    }
    return '';
  };
  const tok = pick('anthropic-ratelimit-tokens-remaining', 'x-ratelimit-remaining-tokens');
  const req = pick('anthropic-ratelimit-requests-remaining', 'x-ratelimit-remaining-requests');
  return [tok && tok + ' tokens', req && req + ' requests'].filter(Boolean).join(' / ');
}

export async function errorOf(resp: Response): Promise<string> {
  const txt = await resp.text().catch(() => '');
  try {
    const j = JSON.parse(txt) as { error?: { message?: string } | string; message?: string };
    const e = j.error;
    const m = typeof e === 'string' ? e : e?.message ?? j.message;
    if (m) return String(m).slice(0, 400);
  } catch {
    /* not json */
  }
  return txt.slice(0, 200) || 'HTTP ' + resp.status;
}

type ModelRecord = {
  id?: unknown;
  model?: unknown;
  model_id?: unknown;
  slug?: unknown;
  name?: unknown;
  type?: unknown;
  endpoints?: unknown;
  features?: unknown;
  capabilities?: unknown;
  supported_endpoints?: unknown;
  endpoint?: unknown;
  api_endpoint?: unknown;
  supported_endpoint?: unknown;
  capability?: unknown;
  is_chat_model?: unknown;
  task?: unknown;
  modelId?: unknown;
  model_name?: unknown;
  supportedGenerationMethods?: unknown;
  [key: string]: unknown;
};

function modelRows(payload: unknown, depth = 0): ModelRecord[] {
  if (Array.isArray(payload)) return payload.flatMap((x): ModelRecord[] =>
    typeof x === 'string' && x.trim() ? [{ id: x.trim() }] :
      x && typeof x === 'object' ? [x as ModelRecord] : []
  );
  if (!payload || typeof payload !== 'object' || depth > 3) return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ['data', 'models', 'items', 'results', 'result']) {
    const value = obj[key];
    if (Array.isArray(value)) return modelRows(value, depth + 1);
    if (value && typeof value === 'object') {
      const nested = modelRows(value, depth + 1);
      if (nested.length) return nested;
    }
  }
  return [];
}

function modelStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value.toLowerCase()];
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === 'string') return [item.toLowerCase()];
    if (!item || typeof item !== 'object') return [];
    const obj = item as Record<string, unknown>;
    return [obj.path, obj.url, obj.id, obj.name, obj.type]
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.toLowerCase());
  });
}

function isAimlChatModel(model: ModelRecord): boolean {
  const type = typeof model.type === 'string' ? model.type.toLowerCase().replace(/_/g, '-') : '';
  const endpoints = modelStrings(model.endpoints);
  const features = [
    ...modelStrings(model.features),
    ...modelStrings(model.capabilities),
    ...modelStrings(model.supported_endpoints),
    ...modelStrings(model.endpoint),
    ...modelStrings(model.api_endpoint),
    ...modelStrings(model.supported_endpoint),
    ...modelStrings(model.capability),
    ...modelStrings(model.task),
  ];
  const hasChatEndpoint = [...endpoints, ...features].some((x) =>
    /chat[-/]completions?|openai\/chat-completion/.test(x)
  );
  const explicitChatType = model.is_chat_model === true || type === 'chat' ||
    /(^|[/.-])chat[-/]?completion(s)?($|[/.-])/.test(type) ||
    /^chatcompletion(s)?$/.test(type) ||
    type === 'openai/chat-completion' || type === 'openai/chat-completions';
  const explicitlyNonChat = /embedding|image|audio|speech|transcri|moderation|rerank|response-api/.test(type);
  if (explicitlyNonChat && !hasChatEndpoint) return false;
  // The catalog's chat-completion type is itself sufficient. Some catalog
  // revisions omit endpoint/features, while others expose either capability.
  return explicitChatType || hasChatEndpoint;
}

export type ModelKind = 'chat' | 'image-generation' | 'video-generation' | 'audio' | 'embedding' | 'reranking' | 'moderation' | 'unknown';
export type ModelCapability = 'text' | 'vision' | 'image-generation' | 'video-generation' | 'audio-input' | 'audio-output' | 'embeddings' | 'reranking' | 'moderation';

export function classifyModel(id: string): { kind: ModelKind; capabilities: ModelCapability[]; confidence: 'name-based' | 'inferred' } {
  const name = id.toLowerCase();
  if (/dall[-_ ]?e|gpt[-_]?image|imagen|stable[-_ ]?diffusion|flux[-_./]|recraft|ideogram|imagegen|image[-_ ]?generation/.test(name)) {
    return { kind: 'image-generation', capabilities: ['image-generation'], confidence: 'name-based' };
  }
  if (/sora|veo[-_./]|runway|kling|pika|luma[-_./]|wan[-_./].*video|video[-_ ]?generation/.test(name)) {
    return { kind: 'video-generation', capabilities: ['video-generation'], confidence: 'name-based' };
  }
  if (/embed(ding)?|text[-_ ]?embedding/.test(name)) return { kind: 'embedding', capabilities: ['embeddings'], confidence: 'name-based' };
  if (/rerank|re[-_ ]?rank/.test(name)) return { kind: 'reranking', capabilities: ['reranking'], confidence: 'name-based' };
  if (/moderation|omni[-_ ]?moderation/.test(name)) return { kind: 'moderation', capabilities: ['moderation'], confidence: 'name-based' };
  if (/whisper|transcri|asr|speech[-_ ]?to[-_ ]?text/.test(name)) return { kind: 'audio', capabilities: ['audio-input'], confidence: 'name-based' };
  if (/tts|text[-_ ]?to[-_ ]?speech|speech[-_ ]?generation|audio[-_ ]?generation|musicgen|eleven[-_ ]?labs/.test(name)) return { kind: 'audio', capabilities: ['audio-output'], confidence: 'name-based' };
  const vision = /gpt-4o|gpt-4\.1|gemini|claude-3|claude-sonnet|claude-opus|llava|pixtral|qwen.*vl|internvl|vision/.test(name);
  return { kind: 'chat', capabilities: vision ? ['text', 'vision'] : ['text'], confidence: vision ? 'name-based' : 'inferred' };
}

function modelIds(payload: unknown): string[] {
  return [...new Set(modelRows(payload)
    .map((model) => {
      const value = model.id ?? model.modelId ?? model.model_id ?? model.model ?? model.slug ?? model.name ?? model.model_name;
      return typeof value === 'string' ? value.replace(/^models\\//, '').trim() : '';
    })
    .filter(Boolean))];


export async function listModels(kind: Kind, base: string, key: string): Promise<string[]> {
  const b = trim(base);
  const aimlApi = kind === 'openai' && hostOf(b) === 'api.aimlapi.com';

  if (!aimlApi) {
    const url = kind === 'gemini' ? apiUrl(b, 'models', { pageSize: '1000' }) : kind === 'anthropic' ? apiUrl(b, 'models', { limit: '1000' }) : apiUrl(b, 'models');
    const res = await safeFetch(url, { method: 'GET', headers: authHeaders(kind, key), timeoutMs: 20000, maxResponseBytes: 1_000_000 });
    if (!res.ok) throw new RouteError(res.status === 401 ? 'The key was rejected (401)' : await errorOf(res), res.status, false);
    return modelIds(await res.json().catch(() => ({})));
  }

  // AI/ML API exposes a public catalog at /models. Do not send the user's
  // secret to this endpoint. Catalogs can change shape, so parse arrays and
  // common wrapped response forms without depending on a single envelope.
  const catalogErrors: string[] = [];
  try {
    const catalog = await safeFetch('https://api.aimlapi.com/models', {
      method: 'GET', headers: { Accept: 'application/json' }, timeoutMs: 20000, maxResponseBytes: 2_000_000,
    });
    if (catalog.ok) {
      const ids = modelIds(await catalog.json().catch(() => null));
      if (ids.length) return ids;
      catalogErrors.push('Public catalog returned no recognizable chat models');
    } else {
      catalogErrors.push('Public catalog HTTP ' + catalog.status);
      await catalog.body?.cancel().catch(() => {});
    }
  } catch (error) {
    catalogErrors.push(error instanceof Error ? error.message : 'Public catalog unavailable');
  }

  // Fallbacks: some account keys expose a filtered OpenAI-compatible model
  // list even when the public catalog is unavailable or has changed schema.
  const origin = 'https://api.aimlapi.com';
  const candidates = [...new Set([apiUrl(b, 'models'), origin + '/v1/models', origin + '/models'])];
  const fallbackErrors: string[] = [];
  for (const url of candidates) {
    try {
      const res = await safeFetch(url, {
        method: 'GET',
        headers: { ...authHeaders('openai', key), Accept: 'application/json' },
        timeoutMs: 15000,
        maxResponseBytes: 1_000_000,
      });
      if (!res.ok) {
        fallbackErrors.push(url.replace(origin, '') + ' HTTP ' + res.status);
        await res.body?.cancel().catch(() => {});
        continue;
      }
      const ids = modelIds(await res.json().catch(() => null));
      if (ids.length) return ids;
      fallbackErrors.push(url.replace(origin, '') + ' returned no model IDs');
    } catch (error) {
      fallbackErrors.push(error instanceof Error ? error.message : 'Request failed');
    }
  }

  throw new RouteError(
    'Could not discover AI/ML API models. ' + [...catalogErrors, ...fallbackErrors].join('; ').slice(0, 280),
    502,
    false,
  );
}

/** Sends a tiny real request to find out whether this key may use the model. */
export async function probe(kind: Kind, base: string, key: string, model: string): Promise<{ ok: boolean | null; note: string }> {
  try {
    const headers = { ...authHeaders(kind, key), 'Content-Type': 'application/json' };
    let url = apiUrl(base, 'chat/completions');
    let body: Record<string, unknown> = {
      model,
      messages: [{ role: 'user', content: 'Reply with OK.' }],
    };

    if (kind === 'anthropic') {
      url = apiUrl(base, 'messages');
      body = {
        model,
        max_tokens: 8,
        messages: [{ role: 'user', content: 'Reply with OK.' }],
      };
    } else if (kind === 'gemini') {
      url = apiUrl(base, 'models/' + encodeURIComponent(model) + ':generateContent');
      body = {
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }],
        generationConfig: { maxOutputTokens: 8 },
      };
    }

    const res = await safeFetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      timeoutMs: 20000,
      maxResponseBytes: 100_000,
    });
    if (res.ok) {
      await res.body?.cancel().catch(() => {});
      return { ok: true, note: '' };
    }
    const message = await errorOf(res);
    if (res.status === 401) return { ok: false, note: 'API key ditolak (401). Periksa key dan project akun provider.' };
    if (res.status === 402) return { ok: false, note: 'Kredit atau saldo provider tidak mencukupi.' };
    if (res.status === 403) return { ok: false, note: ('Akses model ditolak: ' + message).slice(0, 100) };
    if (res.status === 404) return { ok: false, note: ('Model atau endpoint tidak ditemukan: ' + message).slice(0, 100) };
    if (res.status === 429) return { ok: null, note: 'Provider membatasi permintaan (429). Coba lagi sebentar.' };
    return { ok: null, note: ('Provider HTTP ' + res.status + ': ' + message).slice(0, 100) };
  } catch (error) {
    return { ok: null, note: error instanceof Error ? error.message.slice(0, 100) : 'Provider tidak dapat dijangkau.' };
  }
}

/** Balance endpoints exist for a few providers only. Others report limits through response headers. */
export async function balanceOf(base: string, key: string): Promise<{ text: string; empty: boolean } | null> {
  const h = hostOf(base);
  try {
    if (h.endsWith('deepseek.com')) {
      const res = await safeFetch(apiUrl(base, 'user/balance'), { method: 'GET', headers: authHeaders('openai', key), timeoutMs: 10000, maxResponseBytes: 100_000 });
      if (!res.ok) return null;
      const j = (await res.json()) as { is_available?: boolean; balance_infos?: { currency: string; total_balance: string }[] };
      const b = j.balance_infos?.[0];
      return { text: b ? b.total_balance + ' ' + b.currency : '', empty: j.is_available === false };
    }
    if (h.endsWith('openrouter.ai')) {
      const res = await safeFetch(apiUrl(base, 'key'), { method: 'GET', headers: authHeaders('openai', key), timeoutMs: 10000, maxResponseBytes: 100_000 });
      if (!res.ok) return null;
      const j = (await res.json()) as { data?: { limit_remaining?: number | null } };
      const left = j.data?.limit_remaining;
      if (left === undefined) return null;
      return { text: left === null ? 'no limit' : '$' + left.toFixed(2), empty: left !== null && left <= 0 };
    }
  } catch {
    /* balance is optional */
  }
  return null;
}
