import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../lib/auth/require-user';
import { getUnifiedUsage } from '../../../lib/usage/query';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const rawDays = Number(new URL(request.url).searchParams.get('days') ?? 7);
  const days = [1, 7, 14, 30, 365].includes(rawDays) ? rawDays : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  try {
    const usage = await getUnifiedUsage(user.id, since);
    return NextResponse.json({ usage, days, now: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[Neftis usage] Read failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Usage analytics are temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
