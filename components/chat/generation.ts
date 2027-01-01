'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { Chat, Msg } from './types';
import type { View } from './ChatSidebar';
import type { GenerationKind, GenerationRequest } from './generation-intent';

export type GenMedia = { dataUrl: string; mime: string; ext: string; bytes: number };
export type GenConnection = { id: string; label: string; baseUrl: string };
export type GenCatalogModel = {
  id: string; connectionId: string; provider: string; baseUrl: string;
  kind: string; capabilities: string[]; verified: boolean;
};
export type GenCatalog = { connections: GenConnection[]; models: GenCatalogModel[] };
export type GenJob = { jobId: string; engine: 'openai' | 'gemini'; connectionId: string; modelId: string; status: string };
export type GenErrorCode = 'auth' | 'catalog' | 'no-model' | 'interrupted' | 'canceled' | 'network' | 'video-timeout' | 'failed';

export type GenerationResult = {
  kind: GenerationKind;
  prompt: string;
  state: 'running' | 'done' | 'error' | 'canceled';
  stage?: 'preparing' | 'thinking' | 'rendering' | 'starting' | 'waiting' | 'finalizing' | 'done';
  startedAt: number;
  finishedAt?: number;
  format?: string;
  title?: string;
  filename?: string;
  content?: string;
  media?: GenMedia;
  model?: string;
  provider?: string;
  via?: string;
  tokens?: { in?: number; out?: number };
  ms?: number;
  error?: string;
  errorCode?: GenErrorCode;
  job?: GenJob;
  mediaExpired?: boolean;
};

type Deps = {
  signedIn: boolean;
  router: { push: (path: string) => void };
  setChats: Dispatch<SetStateAction<Chat[]>>;
  setActiveId: Dispatch<SetStateAction<string | null>>;
  setView: (view: View) => void;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setEditing: Dispatch<SetStateAction<{ i: number; text: string } | null>>;
  setRunStartedAt: Dispatch<SetStateAction<number>>;
  setNow: Dispatch<SetStateAction<number>>;
  abortRef: MutableRefObject<AbortController | null>;
  currentTime: () => number;
  ensureCatalog: () => Promise<GenCatalog | null>;
  lang: string;
};

type ApiJson = {
  ok?: boolean; error?: string; content?: string; format?: string;
  media?: GenMedia; pending?: boolean; jobId?: string; engine?: string; status?: string;
  via?: string; model?: string; provider?: string; ms?: number; tokens?: { in?: number; out?: number };
};

const POLL_MS = 5000;
const MAX_POLL_MS = 10 * 60 * 1000;
const POLL_ATTEMPTS = Math.ceil(MAX_POLL_MS / POLL_MS);

class GenerationError extends Error {
  code?: GenErrorCode;
  status: number;
  constructor(message: string, status = 502, code?: GenErrorCode) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const titleOf = (history: Msg[]) => (history.find((message) => message.role === 'user')?.content ?? 'Chat').slice(0, 40);

export function safeName(value: string, fallback: string) {
  const cleaned = value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').slice(0, 70).trim();
  return cleaned || fallback;
}

export function defaultFileName(kind: GenerationKind, ext: string, lang: string, title?: string) {
  const id = lang.toLowerCase().startsWith('id');
  const fallback = kind === 'document'
    ? (id ? 'dokumen' : 'document')
    : kind === 'image' ? (id ? 'gambar' : 'image')
      : kind === 'video' ? (id ? 'video' : 'video')
        : kind === 'speech' ? (id ? 'suara' : 'speech')
          : (id ? 'musik' : 'music');
  return `${safeName(title || '', fallback)}.${ext}`;
}

export function modelSupportsKind(model: GenCatalogModel, kind: GenerationKind): boolean {
  const caps = Array.isArray(model.capabilities) ? model.capabilities : [];
  if (kind === 'document' || kind === 'music') return model.kind === 'chat' || caps.includes('text');
  if (kind === 'image') return model.kind === 'image-generation' || caps.includes('image-generation');
  if (kind === 'video') return model.kind === 'video-generation' || caps.includes('video-generation');
  return caps.includes('audio-output');
}

function modelScore(model: GenCatalogModel, kind: GenerationKind): number {
  const name = model.id.toLowerCase();
  let score = model.verified ? 12 : 0;
  if (kind === 'image' && /gpt-image|dall-e|imagen|flux|image/.test(name)) score += 6;
  if (kind === 'video' && /veo|sora|video|wan|kling/.test(name)) score += 6;
  if (kind === 'speech' && /tts|speech|audio/.test(name)) score += 5;
  if ((kind === 'document' || kind === 'music') && /instruct|chat|gpt|gemini|claude|qwen|llama/.test(name)) score += 3;
  if (kind === 'document' && /embed|rerank|moderation/.test(name)) score -= 20;
  return score;
}

export function pickGenerationModel(catalog: GenCatalog | null | undefined, kind: GenerationKind): GenCatalogModel | null {
  if (!catalog || !Array.isArray(catalog.models)) return null;
  const activeConnections = new Set(catalog.connections.map((connection) => connection.id));
  const compatible = catalog.models.filter((model) => activeConnections.has(model.connectionId) && modelSupportsKind(model, kind));
  if (!compatible.length) return null;
  return [...compatible].sort((a, b) => modelScore(b, kind) - modelScore(a, kind))[0] ?? null;
}

function isAbort(error: unknown, signal: AbortSignal) {
  return signal.aborted || (error instanceof DOMException && error.name === 'AbortError');
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export async function runChatGeneration(
  id: string,
  history: Msg[],
  request: GenerationRequest,
  deps: Deps,
): Promise<void> {
  const {
    signedIn, router, setChats, setActiveId, setView, setBusy, setEditing,
    setRunStartedAt, setNow, abortRef, currentTime, ensureCatalog, lang,
  } = deps;

  if (!signedIn) {
    router.push('/login?next=%2Fdashboard');
    return;
  }

  const t0 = currentTime();
  const stamp = Date.now();
  let generation: GenerationResult = {
    kind: request.kind,
    prompt: request.prompt,
    state: 'running',
    stage: 'preparing',
    startedAt: t0,
    ...(request.format ? { format: request.format } : {}),
    ...(request.title ? { title: request.title } : {}),
  };

  const currentMessage = (): Msg => ({
    role: 'assistant',
    content: '',
    generation: { ...generation, ...(generation.job ? { job: { ...generation.job } } : {}) },
  });

  const install = () => {
    setChats((cs) => (cs.some((chat) => chat.id === id)
      ? cs.map((chat) => (chat.id === id
        ? { ...chat, updatedAt: Date.now(), messages: [...history, currentMessage()], err: undefined, jobId: undefined, jobStatus: undefined }
        : chat))
      : [{ id, title: titleOf(history), messages: [...history, currentMessage()], updatedAt: stamp }, ...cs]));
  };

  const patch = (next: Partial<GenerationResult>) => {
    generation = { ...generation, ...next };
    setChats((cs) => cs.map((chat) => (chat.id === id
      ? { ...chat, updatedAt: Date.now(), messages: [...history, currentMessage()] }
      : chat)));
  };

  setActiveId(id);
  setView('chat');
  setBusy(true);
  setEditing(null);
  setRunStartedAt(t0);
  setNow(t0);
  install();

  const ctl = new AbortController();
  abortRef.current = ctl;
  let failed = false;

  const callGenerate = async (payload: Record<string, unknown>): Promise<ApiJson> => {
    let res: Response;
    try {
      res = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: ctl.signal,
      });
    } catch (error) {
      if (isAbort(error, ctl.signal)) throw error;
      throw new GenerationError('', 0, 'network');
    }
    const json = await res.json().catch(() => ({})) as ApiJson;
    if (!res.ok || !json.ok) {
      throw new GenerationError(json.error || `HTTP ${res.status}`, res.status || 502, res.status === 401 ? 'auth' : undefined);
    }
    return json;
  };

  try {
    let catalog: GenCatalog | null = null;
    try {
      catalog = await ensureCatalog();
    } catch {
      throw new GenerationError('', 0, 'catalog');
    }
    const model = pickGenerationModel(catalog, request.kind);
    if (!model) throw new GenerationError('', 404, 'no-model');
    if (!catalog) throw new GenerationError('', 0, 'catalog');

    generation = { ...generation, model: model.id, provider: model.provider, via: `${model.provider} / ${model.id}` };
    patch({ stage: request.kind === 'document' || request.kind === 'music' ? 'thinking' : request.kind === 'video' ? 'starting' : 'rendering' });

    const base = { connectionId: model.connectionId, model: model.id };
    let result: ApiJson;

    if (request.kind === 'document' || request.kind === 'music') {
      result = await callGenerate({
        ...base, mode: request.kind, prompt: request.prompt,
        ...(request.kind === 'document' ? { format: request.format || 'pdf', title: request.title || '' } : { title: request.title || '' }),
      });
      if (typeof result.content !== 'string' || !result.content.trim()) throw new GenerationError('', 502, 'failed');
      const ext = request.kind === 'document' ? (result.format || request.format || 'pdf') : 'wav';
      const filename = defaultFileName(request.kind, ext, lang, request.title);
      patch({
        state: 'done', stage: 'done', finishedAt: Date.now(),
        format: result.format || ext, filename,
        content: result.content,
        tokens: result.tokens, ms: Date.now() - t0,
        model: result.model || model.id, provider: result.provider || model.provider,
        via: result.via || `${result.provider || model.provider} / ${result.model || model.id}`,
      });
    } else if (request.kind === 'image') {
      result = await callGenerate({ ...base, mode: 'image', prompt: request.prompt, ...(request.aspect ? { aspect: request.aspect } : {}) });
      if (!result.media) throw new GenerationError('', 502, 'failed');
      patch({
        state: 'done', stage: 'done', finishedAt: Date.now(),
        filename: defaultFileName('image', result.media.ext, lang),
        media: result.media, ms: Date.now() - t0,
        model: result.model || model.id, provider: result.provider || model.provider,
        via: result.via || `${result.provider || model.provider} / ${result.model || model.id}`,
      });
    } else if (request.kind === 'speech') {
      result = await callGenerate({ ...base, mode: 'speech', prompt: request.prompt, format: request.format || 'mp3' });
      if (!result.media) throw new GenerationError('', 502, 'failed');
      patch({
        state: 'done', stage: 'done', finishedAt: Date.now(),
        filename: defaultFileName('speech', result.media.ext, lang),
        media: result.media, ms: Date.now() - t0,
        model: result.model || model.id, provider: result.provider || model.provider,
        via: result.via || `${result.provider || model.provider} / ${result.model || model.id}`,
      });
    } else {
      result = await callGenerate({
        ...base, mode: 'video-create', prompt: request.prompt,
        ...(request.aspect ? { aspect: request.aspect } : {}),
        ...(request.seconds ? { seconds: request.seconds } : {}),
      });
      if (result.media) {
        patch({
          state: 'done', stage: 'done', finishedAt: Date.now(),
          filename: defaultFileName('video', result.media.ext, lang),
          media: result.media, ms: Date.now() - t0,
          model: result.model || model.id, provider: result.provider || model.provider,
          via: result.via || `${result.provider || model.provider} / ${result.model || model.id}`,
        });
      } else {
        const engine = result.engine === 'gemini' || result.engine === 'openai' ? result.engine : null;
        if (!result.pending || typeof result.jobId !== 'string' || !engine) throw new GenerationError('', 502, 'failed');
        const job: GenJob = {
          jobId: result.jobId, engine, connectionId: model.connectionId, modelId: model.id,
          status: typeof result.status === 'string' && result.status ? result.status : 'queued',
        };
        patch({ stage: 'waiting', job, model: result.model || model.id, provider: result.provider || model.provider });

        for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
          await wait(POLL_MS, ctl.signal);
          const polled = await callGenerate({
            mode: 'video-status', connectionId: model.connectionId, model: model.id,
            engine: job.engine, jobId: job.jobId,
          });
          if (polled.media) {
            patch({
              state: 'done', stage: 'done', finishedAt: Date.now(),
              filename: defaultFileName('video', polled.media.ext, lang),
              media: polled.media, ms: Date.now() - t0, job: undefined,
              model: polled.model || model.id, provider: polled.provider || model.provider,
              via: polled.via || `${polled.provider || model.provider} / ${polled.model || model.id}`,
            });
            result = polled;
            break;
          }
          if (polled.pending === false) throw new GenerationError('', 502, 'failed');
          const nextStatus = typeof polled.status === 'string' && polled.status ? polled.status : job.status;
          if (nextStatus !== job.status) {
            job.status = nextStatus;
            patch({ job: { ...job } });
          }
          if (attempt === POLL_ATTEMPTS - 1) throw new GenerationError('', 504, 'video-timeout');
        }
      }
    }

    if (generation.state !== 'done') {
      // Loop ended without a final media result (defensive; normal paths patch state above).
      if (generation.errorCode === undefined) throw new GenerationError('', 502, 'failed');
    }
  } catch (error) {
    if (isAbort(error, ctl.signal)) {
      patch({ state: 'canceled', errorCode: 'canceled', finishedAt: Date.now(), job: undefined });
    } else if (error instanceof GenerationError) {
      failed = true;
      patch({
        state: 'error', error: error.message || undefined, errorCode: error.code || 'failed',
        finishedAt: Date.now(), job: undefined, ms: Date.now() - t0,
      });
    } else {
      failed = true;
      patch({ state: 'error', errorCode: 'failed', finishedAt: Date.now(), job: undefined, ms: Date.now() - t0 });
    }
  } finally {
    if (abortRef.current === ctl) abortRef.current = null;
    setChats((cs) => cs.map((chat) => (chat.id === id
      ? { ...chat, updatedAt: Date.now(), err: undefined, jobId: undefined, jobStatus: undefined }
      : chat)));
    setBusy(false);
  }
  void failed;
}
