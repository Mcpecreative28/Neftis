import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/require-user';
import { createUserMcpConnection } from '@/lib/mcp/vault';
import { assertSafeUrl, safeFetch } from '@/lib/security/safe-fetch';

export const runtime = 'nodejs';
const COOKIE = 'nf_mcp_oauth';
type State = {
  userId: string; state: string; verifier: string; resourceUrl: string; resourceValue: string;
  catalogId: string; clientId: string; tokenEndpoint: string; redirectUri: string; expiresAt: number;
};

function readState(value: string): State | null {
  const secret = process.env.NEFTIS_MCP_OAUTH_STATE_SECRET || process.env.NEON_AUTH_COOKIE_SECRET;
  if (!secret || secret.length < 32) return null;
  const [encoded, signature] = value.split('.');
  if (!encoded || !signature) return null;
  const stateKey = createHmac('sha256', secret).update('neftis:mcp-oauth-state:v1').digest();
  const expected = createHmac('sha256', stateKey).update(encoded).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as State;
    if (!payload || typeof payload.userId !== 'string' || typeof payload.state !== 'string' ||
        typeof payload.verifier !== 'string' || typeof payload.resourceUrl !== 'string' ||
        typeof payload.tokenEndpoint !== 'string' || typeof payload.clientId !== 'string' ||
        typeof payload.redirectUri !== 'string' || typeof payload.expiresAt !== 'number') return null;
    return payload;
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;
  const cookie = request.cookies.get(COOKIE)?.value ?? '';
  const response = (path: string) => {
    const res = NextResponse.redirect(new URL(path, origin));
    res.cookies.set(COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/api/mcp/oauth', maxAge: 0 });
    return res;
  };
  const query = new URL(request.url).searchParams;
  if (query.has('error')) return response('/connectors?oauth=denied');
  const code = query.get('code') ?? '';
  const state = query.get('state') ?? '';
  const payload = readState(cookie);
  if (!payload || !code || !state || state !== payload.state || payload.expiresAt < Date.now()) {
    return response('/connectors?oauth=invalid-state');
  }
  const user = await getAuthenticatedUser();
  if (!user || user.id !== payload.userId) return response('/login?next=%2Fconnectors');

  try {
    assertSafeUrl(payload.tokenEndpoint);
    const form = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: payload.redirectUri,
      client_id: payload.clientId,
      code_verifier: payload.verifier,
      resource: payload.resourceValue,
    });
    const tokenResponse = await safeFetch(payload.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: form.toString(),
      timeoutMs: 15000,
      maxResponseBytes: 100_000,
    });
    const tokens = await tokenResponse.json().catch(() => null) as {
      access_token?: string; refresh_token?: string; expires_in?: number; token_type?: string;
    } | null;
    if (!tokenResponse.ok || !tokens || typeof tokens.access_token !== 'string') {
      return response('/connectors' + (payload.catalogId ? '/' + encodeURIComponent(payload.catalogId) : '') + '?oauth=token-error');
    }
    const secretValue = JSON.stringify({
      kind: 'oauth2',
      accessToken: tokens.access_token,
      ...(typeof tokens.refresh_token === 'string' ? { refreshToken: tokens.refresh_token } : {}),
      ...(typeof tokens.expires_in === 'number' ? { expiresAt: Date.now() + tokens.expires_in * 1000 } : {}),
      tokenEndpoint: payload.tokenEndpoint,
      clientId: payload.clientId,
      resource: payload.resourceValue,
    });
    const connection = await createUserMcpConnection({
      userId: user.id,
      name: payload.catalogId || new URL(payload.resourceUrl).hostname,
      url: payload.resourceUrl,
      token: tokens.access_token,
      auth: 'bearer',
      catalogId: payload.catalogId || undefined,
      secretValue,
    });
    const destination = '/connectors' + (connection.catalogId ? '/' + encodeURIComponent(connection.catalogId) : '') + '?connected=1';
    return response(destination);
  } catch {
    return response('/connectors' + (payload.catalogId ? '/' + encodeURIComponent(payload.catalogId) : '') + '?oauth=connect-error');
  }
}
