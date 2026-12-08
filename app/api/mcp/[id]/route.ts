import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../lib/auth/require-user';
import { deleteUserMcpConnection, updateUserMcpConnection } from '../../../../lib/mcp/vault';

export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || (typeof body.enabled !== 'boolean' && !Array.isArray(body.enabledTools))) {
    return NextResponse.json({ error: 'No valid connection changes supplied.' }, { status: 400 });
  }
  const enabledTools = Array.isArray(body.enabledTools)
    ? body.enabledTools.filter((value): value is string => typeof value === 'string').slice(0, 80)
    : undefined;
  const connection = await updateUserMcpConnection(user.id, id, {
    ...(typeof body.enabled === 'boolean' ? { enabled: body.enabled } : {}),
    ...(enabledTools ? { enabledTools } : {}),
  });
  if (!connection) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  return NextResponse.json({ connection }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(_req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { id } = await context.params;
  const deleted = await deleteUserMcpConnection(user.id, id);
  if (!deleted) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
