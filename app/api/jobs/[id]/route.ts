import { NextResponse } from 'next/server';
import { getRun } from 'workflow/api';
import { auth } from '../../../../lib/auth/server';
import { cancelJobForUser, getJobForUser } from '../../../../lib/jobs/store';
import { isSameOriginMutation } from '../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../lib/security/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });

  try {
    const job = await getJobForUser(id, userId);
    if (!job) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    return NextResponse.json({
      id: job.id,
      status: job.status,
      events: Array.isArray(job.events) ? job.events : [],
      text: String(job.response_text ?? ''),
      thinking: String(job.thinking_text ?? ''),
      error: job.error ?? null,
      stats: job.stats ?? null,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
      completedAt: job.completed_at,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[Neftis jobs] Status lookup failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to read job status.' }, { status: 503 });
  }
}


export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { data: session } = await auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(userId, 'job-delete', 120, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many job changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });

  try {
    const job = await getJobForUser(id, userId);
    if (!job) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    if (['completed', 'failed', 'canceled'].includes(String(job.status))) {
      return NextResponse.json({ ok: true, status: job.status }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (job.workflow_run_id) {
      const run = getRun(String(job.workflow_run_id));
      await run.cancel();
    }

    await cancelJobForUser(id, userId);
    return NextResponse.json({ ok: true, status: 'canceled' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[Neftis jobs] Cancellation failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to cancel this Work session. It may still be running.' }, { status: 503 });
  }
}
