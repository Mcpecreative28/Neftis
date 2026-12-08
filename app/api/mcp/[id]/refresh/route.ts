import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../../lib/auth/require-user';
import { refreshUserMcpConnection } from '../../../../../lib/mcp/vault';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Context = { params: Promise<{ id: string }> };

export async function POST(_req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { id } = await context.params;
  try {
    const connection = await refreshUserMcpConnection(user.id, id);
    if (!connection) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
    return NextResponse.json({ connection }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not refresh this MCP connection.' }, { status: 400 });
  }
}
