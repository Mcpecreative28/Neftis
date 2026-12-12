import { NextResponse } from 'next/server';
import { start } from 'workflow/api';
import { auth } from '../../../lib/auth/server';
import { encryptJobPayload } from '../../../lib/jobs/crypto';
import { createJob, markJobStartFailed, setWorkflowRun } from '../../../lib/jobs/store';
import { processChatJob } from '../../../workflows/chat';
import { resolveAiConnectionsForChat } from '../../../lib/ai/credential-vault';
import { getFreeLlmRoute } from '../../../lib/ai/free-route';
import { consumeRateLimit } from '../../../lib/security/rate-limit';
import { isSameOriginMutation } from '../../../lib/security/request-origin';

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

  if (!Array.isArray(payload.routes) || payload.routes.length === 0 || !Array.isArray(payload.messages) || payload.messages.length === 0) {
    return NextResponse.json({ error: 'A message and an active AI connection are required.' }, { status: 400 });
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
