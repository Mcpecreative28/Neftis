import { NextResponse } from 'next/server';
import { auth } from '../../../../../lib/auth/server';
import { getJobForUser } from '../../../../../lib/jobs/store';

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
