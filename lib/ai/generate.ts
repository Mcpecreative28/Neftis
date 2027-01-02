import { safeFetch } from '../security/safe-fetch';
import { compatibleBaseCandidates, hostKind } from './meta';
import { authHeaders, errorOf, RouteError, type Route } from './engine';
import { runRoute } from './runner';
import { documentFormat, type SpeechFormat } from '../studio/formats';

export const MAX_INLINE_BYTES = 3_000_000;
export const SAFE_MODEL = /^(?!.*\.\.)[A-Za-z0-9._:\/@+-]{1,120}$/;

export class StudioError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export type StudioMedia = { dataUrl: string; mime: string; ext: string; bytes: number };

function cleanBase(baseUrl: string): string {
  return baseUrl.split('#')[0].replace(/\/+$/, '');
}

function limitMessage(): StudioError {
  return new StudioError('Hasil media melebihi batas 3 MB yang bisa dikirim server Neftis. Coba resolusi, durasi, atau format yang lebih kecil.', 413);
}

function sniffMime(bytes: Buffer): { mime: string; ext: string } | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { mime: 'image/png', ext: 'png' };
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF') {
    const kind = bytes.subarray(8, 12).toString('ascii');
    if (kind === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
    if (kind === 'WAVE') return { mime: 'audio/wav', ext: 'wav' };
  }
  if (bytes.length >= 6 && bytes.subarray(0, 4).toString('ascii') === 'GIF8') return { mime: 'image/gif', ext: 'gif' };
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString('ascii') === 'ftyp') return { mime: 'video/mp4', ext: 'mp4' };
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return { mime: 'video/webm', ext: 'webm' };
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString('ascii') === 'OggS') return { mime: 'audio/ogg', ext: 'ogg' };
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString('ascii') === 'fLaC') return { mime: 'audio/flac', ext: 'flac' };
  if (bytes.length >= 3 && (bytes.subarray(0, 3).toString('ascii') === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0))) return { mime: 'audio/mpeg', ext: 'mp3' };
  return null;
}

function extForMime(mime: string, fallbackExt = 'bin'): string {
  const map: Record<string, string> = {
    'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg',
    'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
    'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav',
    'audio/ogg': 'ogg', 'audio/opus': 'ogg', 'audio/flac': 'flac', 'audio/aac': 'aac', 'audio/mp4': 'm4a',
  };
  return map[mime.toLowerCase()] ?? fallbackExt;
}

function baseMime(mime: string): string {
  return mime.split(';')[0].trim().toLowerCase();
}

function mediaFromBuffer(bytes: Buffer, mimeHint: string, fallbackMime: string): StudioMedia {
  if (bytes.length > MAX_INLINE_BYTES) throw limitMessage();
  if (!bytes.length) throw new StudioError('Provider mengembalikan file kosong.', 502);
  const sniffed = sniffMime(bytes);
  let mime = sniffed?.mime || baseMime(mimeHint || '');
  if (!/^(image|video|audio)\//.test(mime)) mime = fallbackMime;
  const ext = sniffed && sniffed.mime === mime ? sniffed.ext : extForMime(mime, extForMime(fallbackMime, 'bin'));
  return { dataUrl: `data:${mime};base64,${bytes.toString('base64')}`, mime, ext, bytes: bytes.length };
}

function mediaFromBase64(raw: string, mimeHint: string, fallbackMime: string): StudioMedia {
  let value = raw.trim();
  const dataUrl = value.match(/^data:([^;,]+)?;base64,([\s\S]*)$/);
  if (dataUrl) {
    mimeHint = mimeHint || dataUrl[1] || '';
    value = dataUrl[2];
  }
  value = value.replace(/\s+/g, '');
  if (!value || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) throw new StudioError('Provider mengembalikan data media yang tidak valid.', 502);
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length > MAX_INLINE_BYTES) throw limitMessage();
  return mediaFromBuffer(bytes, mimeHint, fallbackMime);
}

/** Finds inline base64 or URL media in common provider response shapes. */
export function extractInlineMedia(payload: unknown): { b64?: string; url?: string; mimeHint?: string } | null {
  const mediaKeys = ['b64_json', 'b64', 'base64', 'image_base64', 'video_base64', 'bytesBase64Encoded', 'encoded_image', 'audio_base64'];
  const urlKeys = ['url', 'video_url', 'image_url', 'uri', 'download_url'];
  const childKeys = ['data', 'images', 'videos', 'output', 'outputs', 'results', 'result', 'predictions', 'candidates', 'content', 'parts', 'inlineData', 'inline_data', 'video', 'generatedSamples', 'generatedVideos', 'generateVideoResponse', 'response', 'sample', 'samples', 'file', 'files', 'artifact', 'assets', 'item', 'items', 'candidate'];
  const queue: unknown[] = [payload];
  let steps = 0;
  while (queue.length && steps++ < 400) {
    const current = queue.shift();
    if (Array.isArray(current)) {
      for (const item of current.slice(0, 12)) queue.push(item);
      continue;
    }
    if (!current || typeof current !== 'object') continue;
    const obj = current as Record<string, unknown>;
    const mimeHint = typeof obj.mimeType === 'string' ? obj.mimeType : typeof obj.mime_type === 'string' ? obj.mime_type : typeof obj.content_type === 'string' ? obj.content_type : '';
    for (const key of mediaKeys) {
      const value = obj[key];
      if (typeof value === 'string' && value.length > 16) return { b64: value, ...(mimeHint ? { mimeHint } : {}) };
    }
    if (mimeHint && typeof obj.data === 'string' && obj.data.length > 16) return { b64: obj.data, mimeHint };
    for (const key of urlKeys) {
      const value = obj[key];
      if (typeof value === 'string' && /^https?:\/\//i.test(value)) return { url: value, ...(mimeHint ? { mimeHint } : {}) };
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const nested = value as Record<string, unknown>;
        const inner = nested.url ?? nested.uri;
        if (typeof inner === 'string' && /^https?:\/\//i.test(inner)) return { url: inner, ...(mimeHint ? { mimeHint } : {}) };
      }
    }
    for (const key of childKeys) {
      if (key in obj) queue.push(obj[key]);
    }
  }
  return null;
}

function sameHost(a: string, b: string): boolean {
  try { return new URL(a).hostname.toLowerCase() === new URL(b).hostname.toLowerCase(); } catch { return false; }
}

async function downloadMedia(seed: { b64?: string; url?: string; mimeHint?: string }, route: Route, fallbackMime: string, signal: AbortSignal): Promise<StudioMedia> {
  if (seed.b64 && !seed.url) return mediaFromBase64(seed.b64, seed.mimeHint || '', fallbackMime);
  if (seed.url) {
    const headers: Record<string, string> = { Accept: '*/*' };
    if (sameHost(seed.url, route.baseUrl)) Object.assign(headers, authHeaders(hostKind(route.baseUrl), route.key));
    let res: Response;
    try {
      res = await safeFetch(seed.url, { method: 'GET', headers, timeoutMs: 120000, maxResponseBytes: MAX_INLINE_BYTES + 1, signal });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/exceeded the allowed size/i.test(message)) throw limitMessage();
      throw new StudioError(`Gagal mengunduh hasil media dari provider: ${message || 'jaringan tidak tersedia'}`, 502);
    }
    if (!res.ok) {
      const reason = await errorOf(res);
      throw new StudioError(`Gagal mengunduh hasil media (HTTP ${res.status}${reason ? ': ' + reason : ''}).`, res.status === 403 ? 400 : 502);
    }
    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > MAX_INLINE_BYTES) {
      await res.body?.cancel().catch(() => {});
      throw limitMessage();
    }
    let bytes: Buffer;
    try { bytes = Buffer.from(await res.arrayBuffer()); }
    catch (error) {
      const message = error instanceof Error ? error.message : '';
      throw /exceeded the allowed size/i.test(message) ? limitMessage() : new StudioError('Gagal membaca hasil media dari provider.', 502);
    }
    return mediaFromBuffer(bytes, res.headers.get('content-type') || seed.mimeHint || '', fallbackMime);
  }
  if (seed.b64) return mediaFromBase64(seed.b64, seed.mimeHint || '', fallbackMime);
  throw new StudioError('Provider tidak mengembalikan media.', 502);
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  let text = '';
  try { text = await res.text(); }
  catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/exceeded the allowed size/i.test(message)) throw limitMessage();
    throw new StudioError('Gagal membaca respons provider.', 502);
  }
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : { data: parsed };
  } catch {
    throw new StudioError('Provider mengembalikan respons yang bukan JSON.', 502);
  }
}

function jsonHeaders(kind: ReturnType<typeof hostKind>, key: string): Record<string, string> {
  return { ...authHeaders(kind, key), Accept: 'application/json' };
}

function providerMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Calls an OpenAI-compatible sub-endpoint, walking base path candidates on 404/405/501. */
async function openAiEndpoint(route: Route, path: string, init: { method?: 'GET' | 'POST'; body?: unknown; signal: AbortSignal; maxResponseBytes?: number; accept?: string }) {
  const candidates = compatibleBaseCandidates(cleanBase(route.baseUrl));
  let lastReason = '';
  for (const base of candidates) {
    const url = base + '/' + path.replace(/^\/+/, '');
    const headers: Record<string, string> = { ...authHeaders('openai', route.key), Accept: init.accept || 'application/json' };
    const res = await safeFetch(url, {
      method: init.method || 'GET', headers,
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      timeoutMs: 150000, maxResponseBytes: init.maxResponseBytes ?? 16_000_000, signal: init.signal,
    });
    if (res.ok) return { res, base };
    const reason = await errorOf(res);
    if ([404, 405, 501].includes(res.status)) { lastReason = reason; continue; }
    throw new StudioError(reason || `Provider menolak permintaan (HTTP ${res.status}).`, res.status === 401 || res.status === 403 ? 400 : res.status);
  }
  throw new StudioError(`Endpoint /${path.split('?')[0]} tidak tersedia untuk provider/model ini${lastReason ? ` (${lastReason})` : ''}.`, 400);
}

/* -------------------------------------------------------------------------- */
/* Text tasks: documents and music scores                                      */
/* -------------------------------------------------------------------------- */

export type ChatTask = {
  mode: 'document' | 'music';
  prompt: string;
  format?: string;
  title?: string;
  signal: AbortSignal;
};

export async function runStudioText(route: Route, task: ChatTask): Promise<{ content: string; format: string; inTok: number; outTok: number }> {
  const format = task.mode === 'document' ? documentFormat(task.format || 'pdf') : undefined;
  if (task.mode === 'document' && !format) throw new StudioError('Format dokumen tidak dikenal.', 400);
  const system = task.mode === 'document'
    ? [
        'You are the Neftis Document Studio. Produce one complete, polished, original document for the user request.',
        `Target format: ${format!.label} (.${format!.ext}).`,
        format!.instruction,
        'Write in the same language as the user request unless explicitly asked otherwise.',
        'Do not wrap the entire output in a code fence. Do not add commentary before or after the document.',
        'Never invent citations, statistics, sources, or quotes. If a fact is uncertain, state the assumption plainly.',
      ].join('\n')
    : [
        'You are the Neftis Music Studio. Compose a short original instrumental piece as strict JSON only, with no prose and no code fences.',
        'Schema: {"tempo": number (60-180), "waveform": "sine" | "triangle" | "square" | "sawtooth", "volume": number (0.05-0.35), "notes": [{"pitch": "C4", "beats": number (0.125-4), "velocity": number (0.2-1)}]}.',
        'Use scientific pitch names between C3 and B6. Produce 8-40 total beats and at most 160 notes. Subtle chords or arpeggios are welcome. Return JSON only.',
      ].join('\n');
  const user = task.mode === 'document'
    ? `Write the ${format!.label} document titled ${task.title ? `"${task.title.slice(0, 80)}"` : '(choose an apt title)'}.\n\nRequest:\n${task.prompt}`
    : `Compose a piece for this request:\n${task.prompt}`;
  let text = '';
  const emit = (event: Record<string, unknown>) => {
    if (event.t === 'text' && typeof event.d === 'string' && text.length < 600_000) text += event.d;
  };
  try {
    const usage = await runRoute(route, {
      messages: [{ role: 'user', content: user, files: [] }],
      system, level: 'off', maxOut: task.mode === 'document' ? 8192 : 2048,
      mcp: [], tools: [], toolMap: new Map(), builtinMap: new Map(),
    }, emit, task.signal);
    let content = stripFence(text);
    if (!content) throw new StudioError('Model tidak mengembalikan teks. Coba model lain.', 502);
    if (task.mode === 'music') {
      let parsed: unknown;
      try { parsed = JSON.parse(content); } catch { throw new StudioError('Model tidak menghasilkan skor musik JSON yang valid. Coba lagi atau pilih model lain.', 502); }
      const score = parsed as { notes?: unknown };
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(score.notes) || score.notes.length === 0) {
        throw new StudioError('Skor musik dari model tidak berisi notes. Coba lagi atau pilih model lain.', 502);
      }
      content = JSON.stringify(parsed);
    }
    return { content, format: format?.ext || 'wav', inTok: usage.inTok, outTok: usage.outTok };
  } catch (error) {
    if (error instanceof StudioError) throw error;
    if (error instanceof RouteError) throw new StudioError(error.message, error.status || 502);
    throw new StudioError(providerMessage(error, 'Gagal membuat teks dari model.'), 502);
  }
}

export function stripFence(raw: string): string {
  const text = raw.trim();
  const fenced = text.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)\n```\s*$/);
  return (fenced ? fenced[1] : text).trim();
}

/* -------------------------------------------------------------------------- */
/* Image generation                                                            */
/* -------------------------------------------------------------------------- */

export async function generateImage(route: Route, input: { prompt: string; aspect?: string; signal: AbortSignal }): Promise<StudioMedia> {
  const kind = hostKind(route.baseUrl);
  const aspect = ['1:1', '16:9', '9:16', '4:3', '3:2'].includes(input.aspect || '') ? input.aspect! : '';
  if (kind === 'anthropic') {
    throw new StudioError('Anthropic Messages tidak menyediakan endpoint pembuatan gambar. Pilih provider OpenAI-compatible atau Gemini untuk model gambar.', 400);
  }
  if (kind === 'gemini') {
    const base = cleanBase(route.baseUrl);
    const model = route.model.replace(/^models\//, '');
    const isImagen = /^imagen/i.test(model);
    const path = isImagen ? `models/${encodeURIComponent(model)}:predict` : `models/${encodeURIComponent(model)}:generateContent`;
    const body = isImagen
      ? { instances: [{ prompt: input.prompt }], parameters: { sampleCount: 1, ...(aspect ? { aspectRatio: aspect } : {}) } }
      : {
          contents: [{ role: 'user', parts: [{ text: input.prompt }] }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'], ...(aspect ? { imageConfig: { aspectRatio: aspect } } : {}) },
        };
    const res = await safeFetch(`${base}/${path}`, {
      method: 'POST', headers: { ...jsonHeaders('gemini', route.key), 'Content-Type': 'application/json' },
      body: JSON.stringify(body), timeoutMs: 150000, maxResponseBytes: 16_000_000, signal: input.signal,
    });
    if (!res.ok) {
      const reason = await errorOf(res);
      throw new StudioError(`Gagal membuat gambar dengan Gemini${reason ? ': ' + reason : ''}`, res.status === 404 ? 400 : res.status);
    }
    const json = await readJson(res);
    const seed = extractInlineMedia(json);
    if (!seed) {
      const textParts = findText(json).slice(0, 240);
      throw new StudioError('Model tidak mengembalikan gambar' + (textParts ? `: ${textParts}` : '. Pastikan model yang dipilih memang model gambar.'), 400);
    }
    return downloadMedia(seed, route, 'image/png', input.signal);
  }

  const body: Record<string, unknown> = { model: route.model, prompt: input.prompt, n: 1 };
  if (aspect) {
    const sizeMap: Record<string, string> = { '1:1': '1024x1024', '16:9': '1536x1024', '9:16': '1024x1536', '4:3': '1408x1056', '3:2': '1536x1024' };
    body.size = sizeMap[aspect];
  }
  const { res } = await openAiEndpoint(route, 'images/generations', { method: 'POST', body, signal: input.signal });
  const json = await readJson(res);
  const seed = extractInlineMedia(json);
  if (!seed) throw new StudioError('Provider tidak mengembalikan gambar. Pastikan model yang dipilih mendukung endpoint /images/generations.', 400);
  return downloadMedia(seed, route, 'image/png', input.signal);
}

function findText(payload: unknown): string {
  const queue: unknown[] = [payload];
  let steps = 0;
  while (queue.length && steps++ < 200) {
    const current = queue.shift();
    if (Array.isArray(current)) { for (const item of current.slice(0, 8)) queue.push(item); continue; }
    if (!current || typeof current !== 'object') continue;
    const obj = current as Record<string, unknown>;
    if (typeof obj.text === 'string' && obj.text.trim()) return obj.text.trim();
    for (const key of ['candidates', 'content', 'parts', 'data', 'output', 'result']) if (key in obj) queue.push(obj[key]);
  }
  return '';
}

/* -------------------------------------------------------------------------- */
/* Speech (TTS) and PCM → WAV                                                  */
/* -------------------------------------------------------------------------- */

export function pcmToWav(pcm: Buffer, sampleRate = 24000, channels = 1, bits = 16): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * (bits / 8);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(channels * (bits / 8), 32);
  header.writeUInt16LE(bits, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export async function generateSpeech(route: Route, input: { text: string; voice?: string; format?: SpeechFormat; signal: AbortSignal }): Promise<StudioMedia> {
  const kind = hostKind(route.baseUrl);
  const format: SpeechFormat = ['mp3', 'wav', 'opus'].includes(input.format || '') ? input.format! : 'mp3';
  const voice = (input.voice || '').trim().slice(0, 60);
  if (kind === 'anthropic') {
    throw new StudioError('Anthropic Messages tidak menyediakan endpoint text-to-speech. Pilih provider OpenAI-compatible atau Gemini TTS.', 400);
  }
  if (kind === 'gemini') {
    const base = cleanBase(route.baseUrl);
    const model = route.model.replace(/^models\//, '');
    const body = {
      contents: [{ parts: [{ text: input.text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || 'Kore' } } },
      },
    };
    const res = await safeFetch(`${base}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { ...jsonHeaders('gemini', route.key), 'Content-Type': 'application/json' },
      body: JSON.stringify(body), timeoutMs: 150000, maxResponseBytes: 16_000_000, signal: input.signal,
    });
    if (!res.ok) {
      const reason = await errorOf(res);
      throw new StudioError(`Gagal membuat suara dengan Gemini${reason ? ': ' + reason : ''}`, res.status === 404 ? 400 : res.status);
    }
    const json = await readJson(res);
    const seed = extractInlineMedia(json);
    if (!seed?.b64) throw new StudioError('Model tidak mengembalikan audio. Pastikan model yang dipilih adalah model TTS yang mendukung respons AUDIO.', 400);
    const mime = seed.mimeHint || '';
    const base64 = seed.b64.includes(',') ? seed.b64.split(',').pop() || '' : seed.b64;
    if (/pcm|L16/i.test(mime)) {
      const rateMatch = mime.match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? Math.max(8000, Math.min(96000, Number(rateMatch[1]))) : 24000;
      const pcm = Buffer.from(base64.replace(/\s+/g, ''), 'base64');
      return mediaFromBuffer(pcmToWav(pcm, sampleRate, 1, 16), 'audio/wav', 'audio/wav');
    }
    return mediaFromBase64(seed.b64, mime, 'audio/mpeg');
  }

  const { res } = await openAiEndpoint(route, 'audio/speech', {
    method: 'POST', body: { model: route.model, input: input.text, voice: voice || 'alloy', response_format: format },
    signal: input.signal, accept: 'audio/*', maxResponseBytes: 16_000_000,
  });
  const contentType = baseMime(res.headers.get('content-type') || '');
  if (contentType.includes('json')) {
    const json = await readJson(res);
    const error = typeof json.error === 'string' ? json.error : (json.error as { message?: string } | undefined)?.message;
    throw new StudioError(error ? `Provider menolak TTS: ${error}` : 'Provider mengembalikan JSON alih-alih audio.', 502);
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  return mediaFromBuffer(bytes, contentType, format === 'wav' ? 'audio/wav' : format === 'opus' ? 'audio/ogg' : 'audio/mpeg');
}

/* -------------------------------------------------------------------------- */
/* Video generation jobs                                                       */
/* -------------------------------------------------------------------------- */

export type VideoJob = { pending: true; jobId: string; engine: 'openai' | 'gemini'; status: string } | ({ pending: false } & { media: StudioMedia });

function videoJobId(json: Record<string, unknown>): string {
  for (const key of ['id', 'task_id', 'video_id', 'job_id', 'request_id']) {
    const value = json[key];
    if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 300);
  }
  return '';
}

function operationUrl(base: string, name: string): string {
  if (name.length > 500 || name.includes('\\') || /[\u0000-\u001f]/.test(name)) {
    throw new StudioError('ID operasi video tidak valid.', 400);
  }
  if (/^https:\/\//i.test(name)) {
    const target = new URL(name);
    const baseUrl = new URL(base);
    if (target.origin !== baseUrl.origin || target.username || target.password) {
      throw new StudioError('Provider mengembalikan URL operasi yang tidak aman.', 502);
    }
    return target.toString();
  }
  const segments = name.replace(/^\/+/, '').split('/');
  if (segments.length === 0 || segments.some((segment) => !segment || segment === '.' || segment === '..')) {
    throw new StudioError('ID operasi video tidak valid.', 400);
  }
  return base.replace(/\/+$/, '') + '/' + segments.map((segment) => encodeURIComponent(segment)).join('/');
}

function cleanVideoStatus(value: unknown): string {
  return typeof value === 'string' ? value.toLowerCase() : '';
}

export async function createVideo(route: Route, input: { prompt: string; aspect?: string; seconds?: number; signal: AbortSignal }): Promise<VideoJob> {
  const kind = hostKind(route.baseUrl);
  if (kind === 'anthropic') throw new StudioError('Anthropic Messages tidak menyediakan endpoint pembuatan video. Pilih provider OpenAI-compatible atau Gemini Veo.', 400);
  if (kind === 'gemini') {
    const base = cleanBase(route.baseUrl);
    const model = route.model.replace(/^models\//, '');
    const aspect = ['16:9', '9:16', '1:1'].includes(input.aspect || '') ? input.aspect : '';
    const body = {
      instances: [{ prompt: input.prompt }],
      parameters: { ...(aspect ? { aspectRatio: aspect } : {}), ...(input.seconds ? { durationSeconds: input.seconds } : {}) },
    };
    const res = await safeFetch(`${base}/models/${encodeURIComponent(model)}:predictLongRunning`, {
      method: 'POST', headers: { ...jsonHeaders('gemini', route.key), 'Content-Type': 'application/json' },
      body: JSON.stringify(body), timeoutMs: 90000, maxResponseBytes: 8_000_000, signal: input.signal,
    });
    if (!res.ok) {
      const reason = await errorOf(res);
      throw new StudioError(`Gagal memulai video Gemini${reason ? ': ' + reason : ''}`, res.status === 404 ? 400 : res.status);
    }
    const json = await readJson(res);
    const seed = extractInlineMedia(json);
    if (seed) {
      if (json.done === false) {
        const name = typeof json.name === 'string' ? json.name : videoJobId(json);
        if (name) return { pending: true, jobId: name, engine: 'gemini', status: 'queued' };
      }
      return { pending: false, media: await downloadMedia(seed, route, 'video/mp4', input.signal) };
    }
    const name = typeof json.name === 'string' ? json.name.trim() : videoJobId(json);
    if (!name) throw new StudioError('Gemini tidak mengembalikan ID operasi video. Pastikan model yang dipilih adalah model Veo yang mendukung predictLongRunning.', 400);
    return { pending: true, jobId: name.slice(0, 300), engine: 'gemini', status: cleanVideoStatus(json.status) || 'queued' };
  }

  const body: Record<string, unknown> = { model: route.model, prompt: input.prompt };
  if (input.seconds) body.seconds = String(input.seconds);
  const aspect = input.aspect && input.aspect !== 'auto' ? input.aspect : '';
  if (aspect && /^\d+:\d+$/.test(aspect)) {
    const sizeMap: Record<string, string> = { '16:9': '1280x720', '9:16': '720x1280', '1:1': '1024x1024' };
    if (sizeMap[aspect]) body.size = sizeMap[aspect];
  }
  const { res } = await openAiEndpoint(route, 'videos', { method: 'POST', body, signal: input.signal });
  const json = await readJson(res);
  const seed = extractInlineMedia(json);
  const status = cleanVideoStatus(json.status);
  if (seed && (!status || ['completed', 'succeeded', 'success', 'done'].includes(status))) {
    return { pending: false, media: await downloadMedia(seed, route, 'video/mp4', input.signal) };
  }
  const id = videoJobId(json);
  if (!id) throw new StudioError('Provider tidak mengembalikan ID job video. Pastikan endpoint /videos kompatibel atau gunakan provider yang mendukung video.', 400);
  return { pending: true, jobId: id, engine: 'openai', status: status || 'queued' };
}

export async function pollVideo(route: Route, input: { jobId: string; engine: 'openai' | 'gemini'; signal: AbortSignal }): Promise<VideoJob> {
  const kind = hostKind(route.baseUrl);
  if (input.engine === 'gemini') {
    if (kind !== 'gemini') throw new StudioError('Koneksi bukan format Gemini, job video tidak bisa dilanjutkan.', 400);
    const base = cleanBase(route.baseUrl);
    const url = operationUrl(base, input.jobId);
    const res = await safeFetch(url, {
      method: 'GET', headers: { ...authHeaders('gemini', route.key), Accept: 'application/json' },
      timeoutMs: 90000, maxResponseBytes: 8_000_000, signal: input.signal,
    });
    if (!res.ok) {
      const reason = await errorOf(res);
      throw new StudioError(`Gagal memeriksa status video Gemini${reason ? ': ' + reason : ''}`, res.status === 404 ? 400 : res.status);
    }
    const json = await readJson(res);
    if (json.error) {
      const err = json.error as { message?: unknown } | string;
      throw new StudioError(typeof err === 'string' ? err : (typeof err?.message === 'string' ? err.message : 'Operasi video Gemini gagal.'), 502);
    }
    const seed = extractInlineMedia(json);
    if (seed && (json.done === true || seed.b64 || seed.url)) {
      return { pending: false, media: await downloadMedia(seed, route, 'video/mp4', input.signal) };
    }
    if (json.done === true) throw new StudioError('Operasi video selesai tetapi tidak berisi file video. Coba prompt atau model lain.', 502);
    return { pending: true, jobId: input.jobId, engine: 'gemini', status: 'running' };
  }

  if (kind !== 'openai') throw new StudioError('Koneksi tidak mendukung endpoint video OpenAI-compatible.', 400);
  const encoded = encodeURIComponent(input.jobId);
  const { res, base } = await openAiEndpoint(route, `videos/${encoded}`, { method: 'GET', signal: input.signal });
  const json = await readJson(res);
  const status = cleanVideoStatus(json.status ?? json.state);
  if (['failed', 'error', 'cancelled', 'canceled'].includes(status)) {
    const err = json.error as { message?: unknown } | string | undefined;
    const message = typeof err === 'string' ? err : typeof err?.message === 'string' ? err.message : 'Job video gagal.';
    throw new StudioError(message, 502);
  }
  const seed = extractInlineMedia(json);
  if (seed && (!status || ['completed', 'succeeded', 'success', 'done'].includes(status))) {
    return { pending: false, media: await downloadMedia(seed, route, 'video/mp4', input.signal) };
  }
  if (['completed', 'succeeded', 'success', 'done'].includes(status)) {
    const contentRes = await safeFetch(`${base}/videos/${encoded}/content`, {
      method: 'GET', headers: { ...authHeaders('openai', route.key), Accept: '*/*' },
      timeoutMs: 150000, maxResponseBytes: MAX_INLINE_BYTES + 1, signal: input.signal,
    });
    if (!contentRes.ok) {
      const reason = await errorOf(contentRes);
      throw new StudioError(`Gagal mengunduh file video${reason ? ': ' + reason : ''}`, contentRes.status === 404 ? 400 : 502);
    }
    const contentType = contentRes.headers.get('content-type') || '';
    const declared = Number(contentRes.headers.get('content-length') || 0);
    if (declared > MAX_INLINE_BYTES) {
      await contentRes.body?.cancel().catch(() => {});
      throw limitMessage();
    }
    if (contentType.includes('json')) {
      const contentJson = await readJson(contentRes);
      const contentSeed = extractInlineMedia(contentJson);
      if (!contentSeed) throw new StudioError('Provider tidak mengembalikan file video.', 502);
      return { pending: false, media: await downloadMedia(contentSeed, route, 'video/mp4', input.signal) };
    }
    let bytes: Buffer;
    try { bytes = Buffer.from(await contentRes.arrayBuffer()); }
    catch (error) {
      const message = error instanceof Error ? error.message : '';
      throw /exceeded the allowed size/i.test(message) ? limitMessage() : new StudioError('Gagal membaca file video dari provider.', 502);
    }
    return { pending: false, media: mediaFromBuffer(bytes, contentType, 'video/mp4') };
  }
  return { pending: true, jobId: input.jobId, engine: 'openai', status: status || 'processing' };
}
