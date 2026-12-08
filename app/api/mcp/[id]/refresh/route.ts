import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../../lib/auth/require-user';
import { refreshUserMcpConnection } from '../../../../../lib/mcp/vault';
import { isSameOriginMutation } from '../../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../../lib/security/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Context = { params: Promise<{ id: string }> };

export async function POST(_req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(_req)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'mcp-refresh', 20, 60);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many refresh attempts. Try again shortly.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  try {
    const connection = await refreshUserMcpConnection(user.id, id);
    if (!connection) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
    return NextResponse.json({ connection }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not refresh this MCP connection.' }, { status: 400 });
  }
}
