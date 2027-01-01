import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../lib/auth/require-user';
import { assertSafeUrl, isLoopbackHost, localProvidersAllowed } from '../../../lib/security/safe-fetch';
import { isSameOriginMutation } from '../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../lib/security/rate-limit';
import { balanceOf, classifyModel, discoverModels, probe, type ModelDetection } from '../../../lib/ai/engine';
import { hostKind, normalizeBaseUrl, resolveBaseUrl, withApiFormat, type Kind } from '../../../lib/ai/meta';
import { sanitizeApiKey } from '../../../lib/ai/api-key';
import {
  assertCredentialVaultConfigured, createUserAiConnection, getUserAiConnection,
  listUserAiConnections, updateUserAiConnection,
  type StoredModel,
} from '../../../lib/ai/credential-vault';

export const runtime = 'nodejs';
export const maxDuration = 60;

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: { 'Cache-Control': 'no-store' } });
function verificationError(error: unknown): { message: string; status: number } {
  const message = error instanceof Error ? error.message : 'Could not verify this API key.';
  if (/vault is not configured|encryption key/i.test(message)) return { message, status: 503 };
  if (/42P01|relation .*ai_connections.* does not exist/i.test(message)) {
    return { message: 'AI credential storage is not ready. Apply the production vault migration before saving API keys.', status: 503 };
  }
  if (/permission denied.*ai_connections|insufficient_privilege/i.test(message)) {
    return { message: 'The application database role cannot access AI credential storage. Check the ai_connections table grants.', status: 503 };
  }
  if (/connection limit reached/i.test(message)) return { message, status: 429 };
  return { message, status: 400 };
}
const MODEL = /^[A-Za-z0-9._:\/@+-]{1,120}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function kindOrder(baseUrl: string): Kind[] {
  const primary = hostKind(baseUrl);
  // Explicit #format=... markers are authoritative; otherwise custom hosts can
  // probe the other wire protocols when the default OpenAI-compatible route fails.
  if (/#format=/i.test(baseUrl)) return [primary];
  return [primary, ...(['openai', 'anthropic', 'gemini'] as Kind[]).filter((kind) => kind !== primary)];
}
function baseWithKind(baseUrl: string, kind: Kind): string {
  if (hostKind(baseUrl) === kind && !/#format=/i.test(baseUrl)) return baseUrl;
  try {
    const parsed = new URL(baseUrl.replace(/#.*$/, ''));
    if (parsed.hostname === 'generativelanguage.googleapis.com') {
      let path = parsed.pathname.replace(/\/+$/, '');
      if (kind === 'openai') {
        if (!/\/openai$/i.test(path)) path = (path.replace(/\/openai$/i, '').replace(/\/v1beta$/i, '') || '') + '/v1beta/openai';
      } else if (kind === 'gemini') {
        path = path.replace(/\/openai$/i, '');
      }
      parsed.pathname = path || '/v1beta';
      parsed.hash = 'format=' + kind;
      return normalizeBaseUrl(parsed.toString());
    }
    return normalizeBaseUrl(withApiFormat(baseUrl, kind));
  } catch { return baseUrl; }
}

const KIND_LABEL: Record<string, string> = {
  chat: 'chat', 'image-generation': 'pembuat gambar', 'video-generation': 'pembuat video',
  audio: 'audio', embedding: 'embedding', reranking: 'reranking', moderation: 'moderasi', unknown: 'tidak dikenal',
};

async function verify(baseUrl: string, key: string, manual: string, test: unknown, previous: StoredModel[] = []) {
  let kind = hostKind(baseUrl);
  let resolvedBase = baseUrl;
  let ids: string[] = [];
  const details = new Map<string, ModelDetection>();
  let listErr = '';
  let discovered = false;
  const kinds = kindOrder(baseUrl);
  for (const candidateKind of kinds) {
    const candidateBase = candidateKind === kind ? baseUrl : baseWithKind(baseUrl, candidateKind);
    try {
      const found = await discoverModels(candidateKind, candidateBase, key);
      if (found.length) {
        ids = found.map((model) => model.id);
        for (const model of found) details.set(model.id, { kind: model.kind, capabilities: model.capabilities, confidence: model.confidence });
        kind = candidateKind;
        resolvedBase = candidateBase;
        discovered = true;
        listErr = '';
        break;
      }
    } catch (error) {
      listErr = error instanceof Error ? error.message : 'Could not list models';
    }
  }
  if (!discovered && manual) {
    for (const candidateKind of kinds) {
      const candidateBase = candidateKind === kind ? baseUrl : baseWithKind(baseUrl, candidateKind);
      const result = await probe(candidateKind, candidateBase, key, manual);
      if (result.ok === true) {
        kind = candidateKind;
        resolvedBase = candidateBase;
        ids = [manual];
        details.set(manual, classifyModel(manual));
        listErr = '';
        discovered = true;
        break;
      }
    }
    if (!discovered && !listErr) listErr = 'Could not list models';
  }
  if (!discovered && !manual) throw new Error(listErr || 'Could not list models');
  if (manual && !ids.includes(manual)) ids = [manual, ...ids];
  const detectedOf = (id: string): ModelDetection => details.get(id) ?? classifyModel(id);
  const asked = Array.isArray(test)
    ? test.filter((value): value is string => typeof value === 'string')
    : ids.filter((id) => detectedOf(id).kind === 'chat').slice(0, 4);
  const want = [...(manual && detectedOf(manual).kind === 'chat' ? [manual] : []), ...asked]
    .filter((id, index, all) => MODEL.test(id) && detectedOf(id).kind === 'chat' && all.indexOf(id) === index)
    .slice(0, 4);
  // Keep manually requested model IDs even when the provider's public catalog
  // omits them, so a successful probe can be saved and selected afterwards.
  ids = [...new Set([...want, ...ids])].slice(0, 200);
  const results = new Map<string, StoredModel>();
  for (const id of ids.slice(0, 200)) {
    const detected = detectedOf(id);
    if (detected.kind !== 'chat') {
      results.set(id, {
        id, ok: null,
        note: 'Detected ' + detected.kind + '; chat endpoint verification is not applicable.',
        kind: detected.kind, capabilities: detected.capabilities, confidence: detected.confidence,
      });
    }
  }
  for (let i = 0; i < want.length; i += 4) {
    await Promise.all(want.slice(i, i + 4).map(async (id) => {
      const result = await probe(kind, resolvedBase, key, id);
      const old = previous.find((model) => model.id === id);
      const detected = detectedOf(id);
      results.set(id, {
        id, ok: result.ok === null && old?.ok === true ? true : result.ok,
        note: result.note || old?.note || '',
        kind: detected.kind, capabilities: detected.capabilities, confidence: detected.confidence,
      });
    }));
  }
  if (manual && detectedOf(manual).kind !== 'chat') {
    const detectedKind = detectedOf(manual).kind;
    throw new Error('Model terdeteksi sebagai ' + (KIND_LABEL[detectedKind] ?? detectedKind) + ', bukan model chat. Model ini tetap tersimpan di katalog kapabilitas, tetapi belum bisa dipilih untuk percakapan.');
  }
  if (listErr && manual && !want.some((id) => results.get(id)?.ok === true)) throw new Error(results.get(manual)?.note || listErr);
  const models = ids.slice(0, 200).map((id) => {
    const detected = detectedOf(id);
    const saved = previous.find((model) => model.id === id);
    return results.get(id) ?? {
      id, ok: saved?.ok ?? null, note: saved?.note ?? 'Not tested yet.',
      kind: detected.kind, capabilities: detected.capabilities, confidence: detected.confidence,
    };
  });
  const balance = await balanceOf(resolvedBase, key);
  const detectedBase = discovered ? resolvedBase : baseWithKind(baseUrl, kind);
  return { kind, baseUrl: detectedBase, models, balance: balance?.text ?? '', empty: balance?.empty ?? false };
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return bad('Authentication required', 401);
  try {
    const saved = await listUserAiConnections(user.id);
    const connections = saved.map((connection) => ({
      ...connection,
      models: connection.models.map((model) => {
        const detected = classifyModel(model.id);
        return {
          ...model,
          kind: model.kind ?? detected.kind,
          capabilities: model.capabilities ?? detected.capabilities,
          confidence: model.confidence ?? detected.confidence,
        };
      }),
    }));
    return NextResponse.json({ connections }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return bad('Could not load saved AI connections.', 500);
  }
}

export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return bad('Authentication required', 401);
  if (!isSameOriginMutation(req)) return bad('Cross-origin request rejected.', 403);
  const raw = await req.text();
  if (new TextEncoder().encode(raw).byteLength > 16_384) return bad('Request is too large.', 413);
  const body = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } })();
  if (!body) return bad('Invalid request.');
  const scope = typeof body.id === 'string' ? 'ai-retest' : 'ai-connect';
  const rate = await consumeRateLimit(user.id, scope, scope === 'ai-connect' ? 10 : 20, scope === 'ai-connect' ? 3600 : 60);
  if (!rate.allowed) return NextResponse.json({ ok: false, error: 'Too many verification requests. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });

  if (Array.isArray(body.test) && body.test.some((value) => typeof value !== 'string' || !MODEL.test(value))) {
    return bad('Model ID hanya boleh berisi huruf, angka, titik, garis bawah, titik dua, garis miring, @, +, atau -.');
  }

  if (typeof body.id === 'string') {
    if (!UUID.test(body.id)) return bad('Connection not found.', 404);
    try {
      const saved = await getUserAiConnection(user.id, body.id);
      if (!saved) return bad('Connection not found.', 404);
      const verified = await verify(saved.connection.baseUrl, saved.key, saved.connection.model, body.test, saved.connection.models);
      const unlocked = verified.models.filter((model) => model.ok === true);
      const selected = unlocked.some((model) => model.id === saved.connection.model) ? saved.connection.model : unlocked[0]?.id ?? saved.connection.model;
      const connection = await updateUserAiConnection(user.id, body.id, {
        models: verified.models, model: selected, state: unlocked.length ? 'ok' : 'bad',
        note: unlocked.length ? '' : 'No models could be verified.',
        balance: verified.balance, empty: verified.empty,
        baseUrl: verified.baseUrl,
      });
      return NextResponse.json({ ok: true, connection }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      const failure = verificationError(error);
      return bad(failure.message, failure.status);
    }
  }

  const rawBaseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim().slice(0, 300) : '';
  let key = sanitizeApiKey(body.key);
  if (rawBaseUrl && !key && localProvidersAllowed()) {
    try {
      const probeUrl = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(rawBaseUrl) ? rawBaseUrl : 'https://' + rawBaseUrl);
      if (isLoopbackHost(probeUrl.hostname)) key = 'local-no-key';
    } catch { /* invalid URL is reported below */ }
  }
  if (key.length < 8) return bad('Missing API key.');
  let baseUrl = '';
  try { baseUrl = resolveBaseUrl(rawBaseUrl, key); }
  catch (error) {
    const message = error instanceof Error ? error.message : 'Enter a valid HTTPS API URL.';
    return bad(message);
  }
  const manual = typeof body.model === 'string' ? body.model.trim().slice(0, 120) : '';
  if (manual && !MODEL.test(manual)) return bad('Model ID contains unsupported characters.');
  try { assertSafeUrl(baseUrl); }
  catch (error) { return bad(error instanceof Error ? error.message : 'Invalid base URL.'); }
  let providerVerified = false;
  try {
    const verified = await verify(baseUrl, key, manual, undefined);
    const unlocked = verified.models.filter((model) => model.ok === true);
    if (!unlocked.length) {
      const reason = verified.models.find((model) => model.note)?.note;
      const detail = !verified.models.length
        ? 'Provider tidak mengembalikan katalog model yang dikenali. Coba isi Model ID secara manual dan pastikan Base URL menunjuk ke endpoint chat yang kompatibel.'
        : reason || 'Tidak ada model yang menerima permintaan verifikasi.';
      return bad('API key belum dapat dipakai: ' + detail);
    }
    try { assertCredentialVaultConfigured(); }
    catch (error) {
      const failure = verificationError(error);
      return bad('API key valid, tetapi belum bisa disimpan: ' + failure.message, failure.status);
    }
    providerVerified = true;
    const selectedModel = unlocked.some((model) => model.id === manual) ? manual : unlocked[0].id;
    const savedBaseUrl = verified.baseUrl || baseUrl;
    const connection = await createUserAiConnection({
      userId: user.id, label: new URL(savedBaseUrl).hostname, baseUrl: savedBaseUrl, key,
      model: selectedModel, models: verified.models, state: 'ok', note: '',
      balance: verified.balance, empty: verified.empty,
    });
    return NextResponse.json({ ok: true, kind: verified.kind, connection }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const failure = verificationError(error);
    return bad(providerVerified ? 'API key valid, tetapi gagal disimpan: ' + failure.message : failure.message, failure.status);
  }
}
