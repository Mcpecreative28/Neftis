import { safeFetch } from '../security/safe-fetch';
import { sanitizeApiKey } from './api-key';
import { compatibleBaseCandidates, hostOf, portOf, type Kind } from './meta';

export type Level = 'auto' | 'off' | 'low' | 'medium' | 'high' | 'max' | 'extended';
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

export const LEVELS: readonly string[] = ['auto', 'off', 'low', 'medium', 'high', 'max', 'extended'];
export const EXTENDED_TIME_BUDGET_SECONDS = 3600;
const ANTH: Record<Level, number> = { auto: 0, off: 0, low: 1024, medium: 4096, high: 10000, max: 24000, extended: 24000 };
const GEM: Record<Level, number> = { auto: -1, off: 0, low: 1024, medium: 4096, high: 12288, max: 24576, extended: 24576 };
const NUDGE: Record<Level, string> = {
  auto: 'Choose reasoning depth based on the complexity of the task. Keep the final response focused.',
  off: '',
  low: '',
  medium: 'Think the problem through step by step before you answer.',
  high: 'Reason carefully, check your work and consider edge cases before you answer.',
  max: 'Reason as deeply as you can: explore alternatives, verify each step and double-check the final answer before you reply.',
  extended: 'This is an extended reasoning session with a ceiling of up to one hour across staged model calls. Work through the task carefully, verify each step, and double-check the final answer before you reply.',
};
const trim = (s: string) => s.replace(/\/+$/, '');
function apiUrl(base: string, path: string, query: Record<string, string> = {}): string {
  const url = new URL(base);
  url.hash = '';
  url.pathname = url.pathname.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return url.toString();
}

export function authHeaders(kind: Kind, key: string): Record<string, string> {
  // Accept either a raw API key or a pasted "Bearer <key>" value.
  const token = sanitizeApiKey(key);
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
      ...(gb >= 0
        ? { thinkingConfig: { thinkingBudget: gb, ...(gb > 0 ? { includeThoughts: true } : {}) } }
        : { thinkingConfig: { includeThoughts: true } }),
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
  const known = /(openai\.com|deepseek\.com|groq\.com|openrouter\.ai|mistral\.ai|together\.xyz|fireworks\.ai|cerebras\.ai|x\.ai|nvidia\.com)$/.test(host);
  return {
    url: apiUrl(base, 'chat/completions'),
    headers,
    body: JSON.stringify({
      model: r.model,
      stream: true,
      ...(known ? { stream_options: { include_usage: true } } : {}),
      ...(o.maxOut ? (official ? { max_completion_tokens: o.maxOut } : { max_tokens: o.maxOut }) : {}),
      ...(native && o.level !== 'off' && o.level !== 'auto' ? { reasoning_effort: o.level === 'max' || o.level === 'extended' ? 'high' : o.level } : {}),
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
          emit({ t: 'think', d: d.thinking });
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
        if (p.thought) emit({ t: 'think', d: p.text });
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
    const rawReason = d.reasoning_content ?? d.reasoning;
    const reason = typeof rawReason === 'string'
      ? rawReason
      : rawReason && typeof rawReason === 'object'
        ? String((rawReason as { text?: unknown; content?: unknown }).text ?? (rawReason as { content?: unknown }).content ?? '')
        : '';
    if (reason) emit({ t: 'think', d: reason });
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

export type ModelKind = 'chat' | 'image-generation' | 'video-generation' | 'audio' | 'embedding' | 'reranking' | 'moderation' | 'unknown';
export type ModelCapability = 'text' | 'vision' | 'image-generation' | 'video-generation' | 'audio-input' | 'audio-output' | 'embeddings' | 'reranking' | 'moderation';
export type ModelConfidence = 'provider' | 'name-based' | 'inferred';
export type ModelDetection = { kind: ModelKind; capabilities: ModelCapability[]; confidence: ModelConfidence };
export type DiscoveredModel = ModelDetection & { id: string };

const CAPABILITY_ORDER: ModelCapability[] = ['text', 'vision', 'image-generation', 'video-generation', 'audio-input', 'audio-output', 'embeddings', 'reranking', 'moderation'];

function orderedCapabilities(values: Iterable<ModelCapability>): ModelCapability[] {
  const set = new Set(values);
  return CAPABILITY_ORDER.filter((value) => set.has(value));
}

export function classifyModel(id: string): ModelDetection {
  const name = id.toLowerCase();
  if (/dall[-_ ]?e|gpt[-_]?image|imagen|stable[-_ ]?diffusion|sdxl|flux[-_./]|recraft|ideogram|imagegen|image[-_ ]?generation|seedream|midjourney/.test(name)) {
    return { kind: 'image-generation', capabilities: ['image-generation'], confidence: 'name-based' };
  }
  if (/sora|veo[-_./]|runway|kling|pika|luma[-_./]|wan[-_./].*video|seedance|hailuo|video[-_ ]?generation/.test(name)) {
    return { kind: 'video-generation', capabilities: ['video-generation'], confidence: 'name-based' };
  }
  if (/embed(ding)?|text[-_ ]?embedding|^bge[-_]|voyage[-_]|nomic[-_]embed|mxbai[-_]embed/.test(name)) return { kind: 'embedding', capabilities: ['embeddings'], confidence: 'name-based' };
  if (/rerank|re[-_ ]?rank/.test(name)) return { kind: 'reranking', capabilities: ['reranking'], confidence: 'name-based' };
  if (/moderation|llama[-_ ]?guard|omni[-_ ]?moderation/.test(name)) return { kind: 'moderation', capabilities: ['moderation'], confidence: 'name-based' };
  if (/whisper|transcri|asr|speech[-_ ]?to[-_ ]?text|realtime[-_ ]?audio/.test(name)) return { kind: 'audio', capabilities: ['audio-input'], confidence: 'name-based' };
  if (/tts|text[-_ ]?to[-_ ]?speech|speech[-_ ]?generation|audio[-_ ]?generation|musicgen|eleven[-_ ]?labs|lyria|kokoro/.test(name)) return { kind: 'audio', capabilities: ['audio-output'], confidence: 'name-based' };
  const vision = /(^|[/_.:-])(gpt-4o|gpt-4\.1|gpt-4\.5|gpt-5|o1|o3|o4|gemini|gemma-?3|claude|llava|pixtral|internvl|minicpm-v|phi-\d+.*vision|vision|vl)([/_.:-]|$)/.test(name)
    || /qwen.*(?:vl|vision)|llama.*vision|grok.*vision|mistral.*pixtral/.test(name);
  const audio = /audio|voice|speech/.test(name);
  const capabilities: ModelCapability[] = [
    'text',
    ...(vision ? ['vision' as const] : []),
    ...(audio ? ['audio-input' as const, 'audio-output' as const] : []),
  ];
  return { kind: 'chat', capabilities, confidence: vision || audio ? 'name-based' : 'inferred' };
}

function flattenMeta(value: unknown, depth = 0): string[] {
  if (depth > 3 || value === null || value === undefined) return [];
  if (typeof value === 'string') return [value.toLowerCase()];
  if (typeof value === 'number' || typeof value === 'boolean') return [];
  if (Array.isArray(value)) return value.flatMap((item) => flattenMeta(item, depth + 1));
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, item]) => {
      if (item === false || item === null || item === undefined) return [];
      if (item === true) return [key.toLowerCase()];
      return [...flattenMeta(key, depth + 1), ...flattenMeta(item, depth + 1)];
    });
  }
  return [];
}

function metaTokens(values: string[]): string[] {
  return values.flatMap((value) => [value, ...value.split(/[\s,;|+]+/)])
    .map((part) => part.replace(/_/g, '-').replace(/\//g, '-').replace(/^-+|-+$/g, '').trim())
    .filter(Boolean);
}

function hasToken(tokens: string[], pattern: RegExp): boolean {
  return tokens.some((token) => pattern.test(token));
}

/** Uses provider-declared metadata when the /models payload includes it, then falls back to name patterns. */
export function classifyModelRecord(record: Record<string, unknown>): ModelDetection {
  const idValue = record.id ?? record.modelId ?? record.model_id ?? record.model ?? record.slug ?? record.name ?? record.model_name;
  const id = typeof idValue === 'string' ? idValue.replace(/^models\//, '').trim() : '';
  const base = classifyModel(id || 'unknown');

  const arch = record.architecture && typeof record.architecture === 'object' ? record.architecture as Record<string, unknown> : {};
  const mods = record.modalities && typeof record.modalities === 'object' && !Array.isArray(record.modalities) ? record.modalities as Record<string, unknown> : {};
  const inputRaw = flattenMeta([
    arch.input_modalities, arch.inputModalities, arch.input_modality,
    mods.input, mods.input_modalities, record.input_modalities, record.inputModalities, record.input_modality,
  ]);
  const outputRaw = flattenMeta([
    arch.output_modalities, arch.outputModalities, arch.output_modality,
    mods.output, mods.output_modalities, record.output_modalities, record.outputModalities, record.output_modality,
  ]);
  const modalitySource = [
    arch.modality, arch.modalities, mods.modality, record.modality,
    Array.isArray(record.modalities) ? record.modalities : null,
  ];
  for (const raw of flattenMeta(modalitySource)) {
    if (!raw.includes('->')) continue;
    const [left, right] = raw.split('->', 2);
    inputRaw.push(left);
    outputRaw.push(right);
  }
  const inputTokens = metaTokens(inputRaw);
  const outputTokens = metaTokens(outputRaw);
  const allTokens = metaTokens(flattenMeta([
    record.type, record.task, record.pipeline_tag, record.category,
    record.capability, record.capabilities, record.features,
    record.endpoints, record.endpoint, record.api_endpoint, record.supported_endpoint, record.supported_endpoints,
    record.supportedGenerationMethods, record.supported_generation_methods, record.supported_parameters,
    arch.modality, arch.input_modalities, arch.output_modalities,
  ]));

  const metaSignals = inputTokens.length + outputTokens.length + allTokens.length > 0;
  if (!metaSignals) return base;

  const imageInput = hasToken(inputTokens, /^(image|images|image-input|vision|multimodal)$/) || hasToken(allTokens, /^(vision|image-input|image-understanding)$/);
  const audioInput = hasToken(inputTokens, /^(audio|speech|voice|audio-input)$/) || hasToken(allTokens, /^(audio-input|speech-to-text|automatic-speech-recognition|transcription|transcribe|asr)$/);
  const imageOutput = hasToken(outputTokens, /^(image|images|image-output|image-generation|text-to-image|image-synthesis|t2i)$/) || hasToken(allTokens, /^(image-generation|text-to-image|image-synthesis|imagegen|image-output|t2i|images?-generations?|image-generations?)$/);
  const videoOutput = hasToken(outputTokens, /^(video|videos|video-output|video-generation|text-to-video|t2v)$/) || hasToken(allTokens, /^(video-generation|text-to-video|video-output|t2v|videos?-generations?|video-generations?)$/);
  const audioOutput = hasToken(outputTokens, /^(audio|speech|voice|audio-output|audio-generation|text-to-speech|tts|speech-generation)$/) || hasToken(allTokens, /(^|-)(audio-output|audio-generation|text-to-speech|tts|speech-generation)$|audio-speech$/);
  const textOutput = hasToken(outputTokens, /^(text|chat)$/) || hasToken(allTokens, /(^|-)(chat|llm|text-generation|chat-completions|generatecontent|generate-content)$/);
  const embedding = hasToken(allTokens, /(^|[/-])(embed|embeddings?|feature-extraction|embedcontent|embeddings?[/-]generation)([/-]|$)/);
  const rerank = hasToken(allTokens, /(^|[/-])(rerank|reranking|re-rank)([/-]|$)/);
  const moderation = hasToken(allTokens, /(^|[/-])(moderation|moderations|content-safety|guardrail)([/-]|$)/);
  const speechInput = hasToken(allTokens, /(speech-to-text|automatic-speech-recognition|transcription|transcribe|audio[/-]transcriptions|\basr\b)/);
  const speechOutput = hasToken(allTokens, /(text-to-speech|speech-generation|audio[/-]speech|\btts\b)/);

  const caps = new Set<ModelCapability>(base.capabilities);
  const addText = () => { if (base.kind === 'chat' || textOutput) caps.add('text'); };
  if (imageInput) caps.add('vision');
  if (audioInput || speechInput) caps.add('audio-input');
  if (audioOutput || speechOutput) caps.add('audio-output');
  if (imageOutput) caps.add('image-generation');
  if (videoOutput) caps.add('video-generation');
  if (embedding) caps.add('embeddings');
  if (rerank) caps.add('reranking');
  if (moderation) caps.add('moderation');

  const modalityDeclared = [...inputTokens, ...outputTokens].some((token) => /^(text|image|images|audio|video|speech|voice)$/.test(token));
  if (modalityDeclared && base.kind === 'chat') {
    if (!imageInput) caps.delete('vision');
    if (!audioInput) caps.delete('audio-input');
    if (!audioOutput) caps.delete('audio-output');
  }

  let kind: ModelKind = base.kind;
  if (imageOutput) kind = 'image-generation';
  else if (videoOutput) kind = 'video-generation';
  else if (embedding) kind = 'embedding';
  else if (rerank) kind = 'reranking';
  else if (moderation) kind = 'moderation';
  else if (audioInput || audioOutput || speechInput || speechOutput) {
    const chatWithAudio = (base.kind === 'chat' && (textOutput || audioOutput || audioInput)) && !speechInput && !speechOutput;
    kind = chatWithAudio ? 'chat' : 'audio';
    if (kind === 'audio') {
      caps.delete('text');
      if (speechInput || (audioInput && !audioOutput && !speechOutput)) caps.delete('audio-output');
      if (speechOutput || (audioOutput && !audioInput && !speechInput)) caps.delete('audio-input');
    }
  } else if (textOutput && (base.kind === 'chat' || base.kind === 'unknown')) {
    kind = 'chat';
  }
  if (kind === 'chat') addText();
  else if (kind === 'image-generation') caps.delete('text');
  else if (kind === 'video-generation') caps.delete('text');
  else if (kind === 'embedding' || kind === 'reranking' || kind === 'moderation') caps.delete('text');

  return { kind, capabilities: orderedCapabilities(caps), confidence: 'provider' };
}

function modelRecordId(model: ModelRecord): string {
  const value = model.id ?? model.modelId ?? model.model_id ?? model.model ?? model.slug ?? model.name ?? model.model_name;
  return typeof value === 'string' ? value.replace(/^models\//, '').trim() : '';
}

function modelRecords(payload: unknown, depth = 0): ModelRecord[] {
  return modelRows(payload, depth).filter((model) => Boolean(modelRecordId(model)));
}

function detectRecords(payload: unknown): DiscoveredModel[] {
  const seen = new Set<string>();
  const models: DiscoveredModel[] = [];
  for (const record of modelRecords(payload)) {
    const id = modelRecordId(record);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    models.push({ id, ...classifyModelRecord(record) });
  }
  return models;
}

export async function discoverModels(kind: Kind, base: string, key: string): Promise<DiscoveredModel[]> {
  const b = trim(base);
  const aimlApi = kind === 'openai' && hostOf(b) === 'api.aimlapi.com';

  if (!aimlApi) {
    const bases = kind === 'openai' ? compatibleBaseCandidates(b).slice(0, 6) : [b];
    const errors: string[] = [];
    for (const candidate of bases) {
      const fccLocal = portOf(candidate) === '8082';
      const url = kind === 'gemini'
        ? apiUrl(candidate, 'models', { pageSize: '1000' })
        : kind === 'anthropic'
          ? apiUrl(candidate, 'models', { limit: '1000' })
          : apiUrl(candidate, 'models', fccLocal ? { view: 'messages' } : {});
      try {
        const res = await safeFetch(url, {
          method: 'GET', headers: authHeaders(kind, key), timeoutMs: 5000, maxResponseBytes: 1_000_000,
        });
        if (res.ok) {
          const models = detectRecords(await res.json().catch(() => ({})));
          if (models.length) return models;
          errors.push('HTTP 200 returned no recognizable model IDs at ' + new URL(url).pathname);
          continue;
        }
        const message = await errorOf(res);
        if (res.status === 401) throw new RouteError('The key was rejected (401)', 401, false);
        errors.push(new URL(url).pathname + ' HTTP ' + res.status + ': ' + message.slice(0, 90));
      } catch (error) {
        if (error instanceof RouteError && error.status === 401) throw error;
        errors.push(error instanceof Error ? error.message.slice(0, 100) : 'Request failed');
      }
    }
    throw new RouteError(
      'Could not discover models from this endpoint. ' + errors.join('; ').slice(0, 280) +
      '. You can still connect by entering a Model ID manually if the provider supports chat completions.',
      502,
      false,
    );
  }

  // AI/ML API exposes a public catalog. Never send the user's secret to it.
  const catalogErrors: string[] = [];
  try {
    const catalog = await safeFetch('https://api.aimlapi.com/models', {
      method: 'GET', headers: { Accept: 'application/json' }, timeoutMs: 12000, maxResponseBytes: 2_000_000,
    });
    if (catalog.ok) {
      const models = detectRecords(await catalog.json().catch(() => null));
      if (models.length) return models;
      catalogErrors.push('Public catalog returned no recognizable model IDs');
    } else {
      catalogErrors.push('Public catalog HTTP ' + catalog.status);
      await catalog.body?.cancel().catch(() => {});
    }
  } catch (error) {
    catalogErrors.push(error instanceof Error ? error.message : 'Public catalog unavailable');
  }

  const origin = 'https://api.aimlapi.com';
  const candidates = [...new Set([apiUrl(b, 'models'), origin + '/v1/models', origin + '/models'])];
  const fallbackErrors: string[] = [];
  for (const url of candidates) {
    try {
      const res = await safeFetch(url, {
        method: 'GET', headers: { ...authHeaders('openai', key), Accept: 'application/json' },
        timeoutMs: 7000, maxResponseBytes: 1_000_000,
      });
      if (!res.ok) {
        fallbackErrors.push(url.replace(origin, '') + ' HTTP ' + res.status);
        await res.body?.cancel().catch(() => {});
        continue;
      }
      const models = detectRecords(await res.json().catch(() => null));
      if (models.length) return models;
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

export async function listModels(kind: Kind, base: string, key: string): Promise<string[]> {
  return (await discoverModels(kind, base, key)).map((model) => model.id);
}

/** Sends a tiny real request to find out whether this key may use the model. */
export async function probe(kind: Kind, base: string, key: string, model: string): Promise<{ ok: boolean | null; note: string }> {
  try {
    const headers = { ...authHeaders(kind, key), 'Content-Type': 'application/json' };
    let body: Record<string, unknown> = {
      model,
      messages: [{ role: 'user', content: 'Reply with OK.' }],
    };
    if (kind === 'anthropic') {
      body = { model, max_tokens: 8, messages: [{ role: 'user', content: 'Reply with OK.' }] };
    } else if (kind === 'gemini') {
      body = {
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }],
        generationConfig: { maxOutputTokens: 8 },
      };
    }

    const bases = kind === 'openai' ? compatibleBaseCandidates(base).slice(0, 6) : [base];
    let lastStatus = 0;
    let lastMessage = '';
    for (const candidate of bases) {
      const url = kind === 'anthropic'
        ? apiUrl(candidate, 'messages')
        : kind === 'gemini'
          ? apiUrl(candidate, 'models/' + encodeURIComponent(model) + ':generateContent')
          : apiUrl(candidate, 'chat/completions');
      const res = await safeFetch(url, {
        method: 'POST', headers, body: JSON.stringify(body), timeoutMs: 4500, maxResponseBytes: 100_000,
      });
      if (res.ok) {
        await res.body?.cancel().catch(() => {});
        return { ok: true, note: '' };
      }
      lastStatus = res.status;
      lastMessage = await errorOf(res);
      if (res.status === 401) return { ok: false, note: 'API key ditolak (401). Periksa key dan project akun provider.' };
      if (res.status === 402) return { ok: false, note: 'Kredit atau saldo provider tidak mencukupi.' };
      if (res.status === 403) return { ok: false, note: ('Akses model ditolak: ' + lastMessage).slice(0, 120) };
      if (res.status === 429) return { ok: null, note: 'Provider membatasi permintaan (429). Coba lagi sebentar.' };
      if (![404, 405, 501].includes(res.status)) break;
    }
    if (lastStatus === 404) return { ok: false, note: ('Model atau endpoint tidak ditemukan: ' + lastMessage).slice(0, 120) };
    return { ok: null, note: ('Provider HTTP ' + lastStatus + ': ' + lastMessage).slice(0, 120) };
  } catch (error) {
    return { ok: null, note: error instanceof Error ? error.message.slice(0, 120) : 'Provider tidak dapat dijangkau.' };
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
