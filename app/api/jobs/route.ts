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
import { consumeRateLimit } from '../../../lib/security/rate-limit';
import { isSameOriginMutation } from '../../../lib/security/request-origin';
import type { Route } from '../../../lib/ai/engine';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const requestLimit = await consumeRateLimit(userId, 'work-jobs', 10, 60);
  if (!requestLimit.allowed) {
    return NextResponse.json({ error: 'Terlalu banyak tugas Work. Coba lagi sebentar.' }, { status: 429, headers: { 'Retry-After': String(requestLimit.retryAfter), 'Cache-Control': 'no-store' } });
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
      routes = [freeRoute];
      payload.maxOut = Math.min(4096, Math.max(512, Math.floor(Number(payload.maxOut) || 4096)));
      payload.messages = payload.messages.slice(-40);
      payload.routes = routes;
    } catch {
      return NextResponse.json({ error: 'Layanan AI gratis sedang tidak siap. Coba lagi nanti atau hubungkan API key milikmu.' }, { status: 503 });
    }
  } else {
    payload.routes = routes;
  }

  let jobId = '';
  try {
    const encrypted = encryptJobPayload(payload);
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
