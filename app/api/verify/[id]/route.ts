import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../lib/auth/require-user';
import { deleteUserAiConnection, updateUserAiConnection } from '../../../../lib/ai/credential-vault';
import { isSameOriginMutation } from '../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../lib/security/rate-limit';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'ai-connection-update', 120, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many connection changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  const raw = await req.text();
  if (new TextEncoder().encode(raw).byteLength > 8_192) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } })();
  if (!body) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  if ('model' in body && (typeof body.model !== 'string' || !/^[A-Za-z0-9._:\/@+-]{1,120}$/.test(body.model))) {
    return NextResponse.json({ error: 'Invalid model ID.' }, { status: 400 });
  }
  let label: string | undefined;
  if ('label' in body) {
    if (typeof body.label !== 'string' || !body.label.trim()) {
      return NextResponse.json({ error: 'Connection name cannot be empty.' }, { status: 400 });
    }
    label = body.label.trim().replace(/\s+/g, ' ').slice(0, 80);
  }
  const connection = await updateUserAiConnection(user.id, id, {
    ...(label !== undefined ? { label } : {}),
    ...(typeof body.model === 'string' ? { model: body.model } : {}),
    ...(typeof body.enabled === 'boolean' ? { enabled: body.enabled } : {}),
  });
  if (!connection) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  return NextResponse.json({ connection }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(req: Request, context: Context) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'ai-connection-delete', 60, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many connection changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  const deleted = await deleteUserAiConnection(user.id, id);
  if (!deleted) return NextResponse.json({ error: 'Connection not found.' }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
