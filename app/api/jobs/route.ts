import { NextResponse } from 'next/server';
import { start } from 'workflow/api';
import { auth } from '../../../lib/auth/server';
import { encryptJobPayload } from '../../../lib/jobs/crypto';
import { createJob, markJobStartFailed, setWorkflowRun } from '../../../lib/jobs/store';
import { processChatJob } from '../../../workflows/chat';
import { listUserAiConnections, resolveAiConnectionsForChat } from '../../../lib/ai/credential-vault';
import { getFreeLlmRoute } from '../../../lib/ai/free-route';
import { resolveMcpConnectionsForChat } from '../../../lib/mcp/vault';
import { parseMcpSelections } from '../../../lib/mcp/chat-selection';
import { consumeIpRateLimit, consumeRateLimit } from '../../../lib/security/rate-limit';
import { isSameOriginMutation } from '../../../lib/security/request-origin';
import type { Route } from '../../../lib/ai/engine';

const FREE_MESSAGE_MAX_COUNT = 40;
const FREE_MESSAGE_CHAR_BUDGET = 120_000;
const FREE_MESSAGE_MAX_CHARS = 60_000;

function trimFreeMessages(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  const kept: Record<string, unknown>[] = [];
  let used = 0;
  for (let index = value.length - 1; index >= 0 && kept.length < FREE_MESSAGE_MAX_COUNT; index -= 1) {
    const raw = value[index];
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Record<string, unknown>;
    if (record.role !== 'user' && record.role !== 'assistant' && record.role !== 'system') continue;
    const remaining = Math.max(0, FREE_MESSAGE_CHAR_BUDGET - used);
    const content = typeof record.content === 'string' ? record.content.slice(0, Math.min(FREE_MESSAGE_MAX_CHARS, remaining)) : '';
    const files = Array.isArray(record.files) ? record.files.slice(0, 16) : [];
    if (!content && files.length === 0) continue;
    if (used + content.length > FREE_MESSAGE_CHAR_BUDGET && kept.length > 0) break;
    kept.push({ ...record, content });
    used += content.length;
  }
  return kept.reverse();
}

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  try {
    const requestLimit = await consumeRateLimit(userId, 'work-jobs', 10, 60);
    if (!requestLimit.allowed) {
      return NextResponse.json({ error: 'Terlalu banyak tugas Work. Coba lagi sebentar.' }, { status: 429, headers: { 'Retry-After': String(requestLimit.retryAfter), 'Cache-Control': 'no-store' } });
    }
    const ipLimit = await consumeIpRateLimit(request.headers, 'work-jobs', 30, 60);
    if (ipLimit && !ipLimit.allowed) {
      return NextResponse.json({ error: 'Terlalu banyak tugas Work dari jaringan ini. Coba lagi sebentar.' }, { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfter), 'Cache-Control': 'no-store' } });
    }
  } catch {
    return NextResponse.json({ error: 'Layanan tugas sedang tidak siap. Coba lagi nanti.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }

  const missing = [
    ...(!process.env.NEFTIS_JOBS_DATABASE_URL ? ['NEFTIS_JOBS_DATABASE_URL'] : []),
    ...(!process.env.NEFTIS_JOB_ENCRYPTION_KEY ? ['NEFTIS_JOB_ENCRYPTION_KEY'] : []),
  ];
  if (missing.length) {
    return NextResponse.json({
      code: 'JOBS_CONFIGURATION_MISSING',
      error: 'Background jobs are not configured for this deployment. Missing: ' + missing.join(', '),
    }, { status: 503 });
  }

  const raw = await request.text();
  if (raw.length > 6_000_000) return NextResponse.json({ error: 'Request is too large for a background job.' }, { status: 413 });

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  if (!Array.isArray(payload.messages) || payload.messages.length === 0) {
    return NextResponse.json({ error: 'A message is required.' }, { status: 400 });
  }

  // Browser input contains only MCP IDs and enabled tool names. Resolve URLs,
  // credentials, and tool schemas from this account's encrypted vault.
  try {
    payload.mcp = await resolveMcpConnectionsForChat(userId, parseMcpSelections(payload.mcp));
  } catch {
    return NextResponse.json({ error: 'Could not securely load your MCP connections.' }, { status: 500 });
  }

  // Resolve client route IDs against this account's encrypted vault. Never
  // trust a browser-supplied provider URL, model credential, or API key.
  const requestedRoutes = Array.isArray(payload.routes) ? payload.routes.slice(0, 8).flatMap((value) => {
    const item = value as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.slice(0, 80) : '';
    const model = typeof item.model === 'string' ? item.model.slice(0, 120) : '';
    return id && /^[A-Za-z0-9._:\/@+-]{1,120}$/.test(model) ? [{ id, model }] : [];
  }) : [];

  let savedConnections;
  let routes: Route[] = [];
  try {
    savedConnections = await listUserAiConnections(userId);
    const effectiveRoutes = requestedRoutes.length ? requestedRoutes : savedConnections
      .filter((connection) => connection.on && !connection.empty)
      .flatMap((connection) => {
        const selected = connection.models.find((model) => model.id === connection.model && model.ok === true)
          ?? connection.models.find((model) => model.ok === true);
        return selected ? [{ id: connection.id, model: selected.id }] : [];
      });
    routes = await resolveAiConnectionsForChat(userId, effectiveRoutes);
  } catch {
    return NextResponse.json({ error: 'Could not securely load your AI provider connections.' }, { status: 500 });
  }

  if (routes.length === 0) {
    try {
      if (savedConnections.length > 0) return NextResponse.json({ error: 'API key tersimpan, tetapi belum ada koneksi dan model aktif yang terverifikasi. Periksa pengaturan API key milikmu.' }, { status: 400 });
      const freeRoute = getFreeLlmRoute();
      if (!freeRoute) return NextResponse.json({ error: 'Hubungkan API key milikmu atau layanan AI gratis belum tersedia.' }, { status: 400 });
      if (payload.thinking === 'extended') {
        return NextResponse.json({ error: 'Mode 1 jam membutuhkan koneksi API key sendiri; layanan AI gratis dibatasi per permintaan.' }, { status: 400 });
      }
      const freeLimit = await consumeRateLimit(userId, 'free-ai-24h', 20, 86400);
      if (!freeLimit.allowed) {
        return NextResponse.json({ error: 'Kuota AI gratis 24 jam sudah habis. Coba lagi setelah masa tunggu berakhir atau hubungkan API key milikmu.' }, { status: 429, headers: { 'Retry-After': String(freeLimit.retryAfter), 'Cache-Control': 'no-store' } });
      }
      const ipFreeLimit = await consumeIpRateLimit(request.headers, 'free-ai-24h', 80, 86400);
      if (ipFreeLimit && !ipFreeLimit.allowed) {
        return NextResponse.json({ error: 'Kuota AI gratis untuk jaringan ini sudah habis. Coba lagi nanti atau hubungkan API key milikmu.' }, { status: 429, headers: { 'Retry-After': String(ipFreeLimit.retryAfter), 'Cache-Control': 'no-store' } });
      }
      const trimmed = trimFreeMessages(payload.messages);
      if (trimmed.length === 0) return NextResponse.json({ error: 'Pesan tidak valid untuk layanan AI gratis.' }, { status: 400 });
      routes = [freeRoute];
      payload.maxOut = Math.min(4096, Math.max(512, Math.floor(Number(payload.maxOut) || 4096)));
      payload.messages = trimmed;
      payload.routes = routes;
    } catch {
      return NextResponse.json({ error: 'Layanan AI gratis sedang tidak siap. Coba lagi nanti atau hubungkan API key milikmu.' }, { status: 503 });
    }
  } else {
    payload.routes = routes;
  }

  let jobId = '';
  try {
    const encrypted = encryptJobPayload(payload, userId);
    jobId = await createJob(userId, encrypted);
    const run = await start(processChatJob, [jobId]);
    if (run?.runId) await setWorkflowRun(jobId, run.runId);
    return NextResponse.json({ jobId, status: 'queued' }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to start the background job.';
    if (jobId) await markJobStartFailed(jobId, message).catch(() => {});
    console.error('[Neftis jobs] Enqueue failed', message);
    return NextResponse.json({ code: 'JOBS_START_FAILED', error: 'The background worker could not be started. Check the Vercel Workflow deployment setup.' }, { status: 503 });
  }
}
