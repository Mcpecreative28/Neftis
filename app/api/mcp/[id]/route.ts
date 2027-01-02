import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../lib/auth/require-user';
import { deleteUserMcpConnection, updateUserMcpConnection } from '../../../../lib/mcp/vault';
import { isSameOriginMutation } from '../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../lib/security/rate-limit';

export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'mcp-update', 120, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many connector changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  const raw = await req.text();
  if (new TextEncoder().encode(raw).byteLength > 8_192) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } })();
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

export async function DELETE(req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'mcp-delete', 60, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many connector changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  const deleted = await deleteUserMcpConnection(user.id, id);
  if (!deleted) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
