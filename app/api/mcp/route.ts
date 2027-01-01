import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../lib/auth/require-user';
import { assertSafeUrl } from '../../../lib/security/safe-fetch';
import { isSameOriginMutation } from '../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../lib/security/rate-limit';
import { createUserMcpConnection, listUserMcpConnections, type McpAuth } from '../../../lib/mcp/vault';
import { sanitizeApiKey } from '../../../lib/ai/api-key';

export const runtime = 'nodejs';
export const maxDuration = 60;

const AUTH = new Set(['bearer', 'x-api-key', 'x-goog-api-key', 'none']);

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  try {
    const connections = await listUserMcpConnections(user.id);
    return NextResponse.json({ connections }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load MCP connections.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'mcp-connect', 10, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many connector attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });
  const raw = await req.text();
  if (new TextEncoder().encode(raw).byteLength > 16_384) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; } })();
  const url = typeof body?.url === 'string' ? body.url.trim().slice(0, 400) : '';
  const token = sanitizeApiKey(body?.token, 800);
  const auth = AUTH.has(String(body?.auth)) ? body?.auth as McpAuth : 'bearer';
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const catalogId = typeof body?.catalogId === 'string' ? body.catalogId.slice(0, 80) : undefined;
  if (!url || (auth !== 'none' && token.length < 1) || (auth === 'none' && token)) {
    return NextResponse.json({ error: 'A valid server URL and matching authentication credential are required.' }, { status: 400 });
  }
  let safeUrl = '';
  try {
    const parsed = assertSafeUrl(url);
    if ([...parsed.searchParams.keys()].some((name) => /(?:api[_-]?key|token|secret|password|credential|authorization|auth)/i.test(name))) {
      return NextResponse.json({ error: 'Do not put credentials in the MCP URL. Use the credential field instead.' }, { status: 400 });
    }
    safeUrl = parsed.toString();
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unsafe server URL.' }, { status: 400 });
  }
  try {
    const connection = await createUserMcpConnection({ userId: user.id, name, url: safeUrl, token, auth, catalogId });
    return NextResponse.json({ ok: true, connection }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error && /vault is not configured|encryption key/i.test(error.message)
      ? error.message
      : 'Could not securely connect to this MCP server. Check the endpoint and credential.';
    return NextResponse.json({ ok: false, error: message }, { status: /connection limit reached/i.test(message) ? 429 : 400, headers: { 'Cache-Control': 'no-store' } });
  }
}
