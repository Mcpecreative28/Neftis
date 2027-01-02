import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../lib/auth/require-user';
import { listUserAiConnections, resolveAiConnectionForGeneration, type StoredModel } from '../../../lib/ai/credential-vault';
import { classifyModel, RouteError, type ModelCapability, type ModelKind } from '../../../lib/ai/engine';
import { createVideo, generateImage, generateSpeech, pollVideo, runStudioText, SAFE_MODEL, StudioError } from '../../../lib/ai/generate';
import { isSameOriginMutation } from '../../../lib/security/request-origin';
import { consumeIpRateLimit, consumeRateLimit } from '../../../lib/security/rate-limit';
import type { SpeechFormat } from '../../../lib/studio/formats';

export const runtime = 'nodejs';
export const maxDuration = 60;

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const AUX_KINDS = new Set<string>(['embedding', 'reranking', 'moderation', 'unknown']);

function modelCapabilities(model: StoredModel): { kind: ModelKind; capabilities: ModelCapability[] } {
  const detected = classifyModel(model.id);
  const kind = (model.kind && ['chat', 'image-generation', 'video-generation', 'audio'].includes(model.kind) ? model.kind : detected.kind) as ModelKind;
  const capabilities = Array.isArray(model.capabilities) && model.capabilities.length ? model.capabilities as ModelCapability[] : detected.capabilities;
  return { kind, capabilities };
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return fail('Authentication required', 401);
  try {
    const saved = await listUserAiConnections(user.id);
    const connections = saved.filter((connection) => connection.on).map((connection) => ({ id: connection.id, label: connection.label, baseUrl: connection.baseUrl }));
    const models = saved.filter((connection) => connection.on).flatMap((connection) => connection.models.flatMap((model) => {
      if (model.ok === false) return [];
      const { kind, capabilities } = modelCapabilities(model);
      if (AUX_KINDS.has(kind)) return [];
      if (kind === 'chat' && model.ok !== true) return [];
      if (kind === 'audio' && !capabilities.includes('audio-output') && !capabilities.includes('audio-input')) return [];
      return [{
        id: model.id, connectionId: connection.id, provider: connection.label, baseUrl: connection.baseUrl,
        kind, capabilities, verified: model.ok === true,
      }];
    }));
    return NextResponse.json({ ok: true, connections, models }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return fail('Tidak bisa memuat katalog model dari koneksi tersimpan.', 500);
  }
}

export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return fail('Autentikasi diperlukan.', 401);
  if (!isSameOriginMutation(req)) return fail('Permintaan lintas origin ditolak.', 403);

  const raw = await req.text();
  if (new TextEncoder().encode(raw).byteLength > 64_000) return fail('Permintaan terlalu besar.', 413);
  const body = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } })();
  if (!body) return fail('Permintaan tidak valid.');

  const mode = clip(body.mode, 30);
  const allowedModes = ['document', 'music', 'image', 'speech', 'video-create', 'video-status'];
  if (!allowedModes.includes(mode)) return fail('Mode generate tidak dikenal.');

  const scope = mode === 'video-status' ? 'studio-video' : 'studio';
  const windowLimit = mode === 'video-status' ? 180 : 30;
  try {
    const rate = await consumeRateLimit(user.id, scope, windowLimit, 3600);
    if (!rate.allowed) {
      return NextResponse.json({ ok: false, error: 'Terlalu banyak permintaan Studio. Coba lagi nanti.' }, {
        status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' },
      });
    }
    const ipRate = await consumeIpRateLimit(req.headers, scope, mode === 'video-status' ? 360 : 60, 3600);
    if (ipRate && !ipRate.allowed) {
      return NextResponse.json({ ok: false, error: 'Terlalu banyak permintaan Studio dari jaringan ini. Coba lagi nanti.' }, {
        status: 429, headers: { 'Retry-After': String(ipRate.retryAfter), 'Cache-Control': 'no-store' },
      });
    }
  } catch {
    return fail('Layanan Studio sedang tidak siap. Coba lagi nanti.', 503);
  }

  const connectionId = clip(body.connectionId, 80);
  const modelId = clip(body.model, 120);
  if (!connectionId) return fail('Pilih koneksi provider terlebih dahulu.');
  if (!SAFE_MODEL.test(modelId)) return fail('Model ID hanya boleh berisi huruf, angka, titik, garis bawah, titik dua, garis miring, @, +, atau -.');

  const prompt = clip(body.prompt, 8000);
  const title = clip(body.title, 80);
  const format = clip(body.format, 20);
  const aspect = clip(body.aspect, 10);
  const voice = clip(body.voice, 60);
  const seconds = Math.max(0, Math.min(30, Math.floor(Number(body.seconds) || 0)));
  const jobId = clip(body.jobId, 500);
  const engine = clip(body.engine, 10);

  if (mode === 'video-status') {
    if (!jobId || !/^[A-Za-z0-9._:/=-]{1,500}$/.test(jobId)) return fail('ID job video tidak valid.');
    if (engine !== 'openai' && engine !== 'gemini') return fail('Engine video tidak valid.');
  } else {
    if (prompt.length < 2) return fail(mode === 'speech' ? 'Tulis teks yang akan diubah menjadi suara.' : 'Tulis permintaan minimal 2 karakter.');
    if (mode === 'speech' && prompt.length > 4000) return fail('Teks TTS maksimal 4000 karakter per permintaan.');
    if (mode === 'video-create' && !['openai', 'gemini'].includes(clip(body.engine, 10))) {
      // Engine is inferred from the connection unless explicitly supplied; no error here.
    }
  }

  let connection;
  try {
    connection = await resolveAiConnectionForGeneration(user.id, connectionId);
  } catch {
    return fail('Kredensial provider tidak bisa dibuka. Periksa pengaturan API key atau hubungi ulang koneksi.', 500);
  }
  if (!connection) return fail('Koneksi provider tidak ditemukan atau sedang nonaktif.', 404);

  // Only models actually stored on this connection may be called. This prevents a
  // connection (for example a gifted key with one verified model) from being used
  // to invoke arbitrary models on the provider.
  const storedModel = connection.models.find((model) => model.id === modelId);
  if (!storedModel || storedModel.ok === false) {
    return fail('Model tidak tersedia pada koneksi provider ini.', 400);
  }
  const detectedModel = modelCapabilities(storedModel);
  const supportsMode = mode === 'document' || mode === 'music'
    ? detectedModel.kind === 'chat' && detectedModel.capabilities.includes('text')
    : mode === 'image'
      ? detectedModel.kind === 'image-generation' || detectedModel.capabilities.includes('image-generation')
      : mode === 'speech'
        ? detectedModel.capabilities.includes('audio-output')
        : detectedModel.kind === 'video-generation' || detectedModel.capabilities.includes('video-generation');
  if (!supportsMode) return fail('Model ini tidak mendukung jenis hasil yang diminta.', 400);

  const route = { id: connection.id, label: connection.label, baseUrl: connection.baseUrl, key: connection.key, model: modelId };

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 55_000);
  const forwardAbort = () => controller.abort();
  req.signal.addEventListener('abort', forwardAbort, { once: true });
  const meta = { via: `${connection.label} / ${modelId}`, provider: connection.label, model: modelId };
  try {
    if (mode === 'document' || mode === 'music') {
      if (mode === 'document' && !format) return fail('Pilih format dokumen.');
      const result = await runStudioText(route, { mode, prompt, format, title, signal: controller.signal });
      return NextResponse.json({
        ok: true, mode, content: result.content, format: result.format, ...meta,
        ms: Date.now() - started, tokens: { in: result.inTok, out: result.outTok },
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (mode === 'image') {
      const media = await generateImage(route, { prompt, aspect, signal: controller.signal });
      return NextResponse.json({ ok: true, mode: 'image', media, ...meta, ms: Date.now() - started }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (mode === 'speech') {
      const speechFormat: SpeechFormat = (['mp3', 'wav', 'opus'].includes(format) ? format : 'mp3') as SpeechFormat;
      const media = await generateSpeech(route, { text: prompt, voice, format: speechFormat, signal: controller.signal });
      return NextResponse.json({ ok: true, mode: 'speech', media, ...meta, ms: Date.now() - started }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (mode === 'video-create') {
      const job = await createVideo(route, { prompt, aspect, seconds: seconds || undefined, signal: controller.signal });
      return NextResponse.json({ ok: true, mode: 'video', ...job, ...meta, ms: Date.now() - started }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const job = await pollVideo(route, { jobId, engine: engine as 'openai' | 'gemini', signal: controller.signal });
    return NextResponse.json({ ok: true, mode: 'video', ...job, ...meta, ms: Date.now() - started }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof StudioError) {
      return fail(error.message, error.status >= 400 && error.status < 600 ? error.status : 502);
    }
    if (error instanceof RouteError) return fail(error.message, error.status >= 400 && error.status < 600 ? error.status : 502);
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan saat membuat hasil.';
    if (/abort|cancel/i.test(message)) return fail('Permintaan dibatalkan atau melewati batas waktu 55 detik.', 504);
    return fail(message || 'Terjadi kesalahan saat membuat hasil.', 502);
  } finally {
    clearTimeout(timer);
    req.signal.removeEventListener('abort', forwardAbort);
  }
}
