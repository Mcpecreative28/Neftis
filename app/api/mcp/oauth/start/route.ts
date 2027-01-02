import { createHash, createHmac, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/require-user';
import { assertSafeUrl, safeFetch } from '@/lib/security/safe-fetch';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { isSameOriginNavigation } from '@/lib/security/request-origin';

export const runtime = 'nodejs';
const COOKIE = 'nf_mcp_oauth';

type Json = Record<string, unknown>;
async function jsonAt(url: string): Promise<Json | null> {
  try {
    assertSafeUrl(url);
    const response = await safeFetch(url, { method: 'GET', headers: { Accept: 'application/json' }, timeoutMs: 9000, maxResponseBytes: 150_000 });
    if (!response.ok) return null;
    const value = await response.json().catch(() => null);
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Json : null;
  } catch { return null; }
}

function protectedResourceCandidates(resource: URL) {
  const path = resource.pathname.replace(/^\/+|\/+$/g, '');
  const root = resource.origin + '/.well-known/oauth-protected-resource';
  return [...new Set([path ? root + '/' + path : root, root])];
}

function authorizationMetadataCandidates(issuerRaw: string) {
  const issuer = new URL(issuerRaw);
  const path = issuer.pathname.replace(/\/+$/, '');
  return [
    issuer.origin + '/.well-known/oauth-authorization-server' + path,
    issuer.origin + '/.well-known/openid-configuration' + path,
    issuer.origin + '/.well-known/oauth-authorization-server',
    issuer.origin + '/.well-known/openid-configuration',
  ];
}

function signedState(payload: Json) {
  const secret = process.env.NEFTIS_MCP_OAUTH_STATE_SECRET || process.env.NEON_AUTH_COOKIE_SECRET;
  if (!secret || secret.length < 32) throw new Error('OAuth state signing is not configured.');
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const stateKey = createHmac('sha256', secret).update('neftis:mcp-oauth-state:v1').digest();
  const signature = createHmac('sha256', stateKey).update(encoded).digest('base64url');
  const value = encoded + '.' + signature;
  if (value.length > 3800) throw new Error('OAuth metadata is too large to store safely.');
  return value;
}

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  if (!isSameOriginNavigation(request)) {
    return NextResponse.json({ error: 'Cross-site authorization requests are rejected.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  const user = await getAuthenticatedUser();
  const catalogId = new URL(request.url).searchParams.get('catalogId')?.slice(0, 80) ?? '';
  const back = '/connectors' + (catalogId && /^[a-z0-9-]+$/i.test(catalogId) ? '/' + catalogId : '');
  if (!user) return NextResponse.redirect(new URL('/login?next=' + encodeURIComponent(back), origin));

  const rate = await consumeRateLimit(user.id, 'mcp-oauth-start', 8, 3600);
  if (!rate.allowed) return NextResponse.redirect(new URL(back + '?oauth=rate-limited', origin));

  const rawUrl = new URL(request.url).searchParams.get('url') ?? '';
  if (!rawUrl || rawUrl.length > 2000) return NextResponse.redirect(new URL(back + '?oauth=invalid-url', origin));
  let resource: URL;
  try {
    resource = assertSafeUrl(rawUrl);
    if ([...resource.searchParams.keys()].some((name) => /api[_-]?key|token|secret|password|credential|authorization|auth/i.test(name))) throw new Error('Credentials are not allowed in connector URLs.');
  } catch { return NextResponse.redirect(new URL(back + '?oauth=invalid-url', origin)); }

  try {
    const challengeResponse = await safeFetch(resource.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json, text/event-stream' },
      timeoutMs: 8000,
      maxResponseBytes: 30_000,
    }).catch(() => null);
    const challenge = challengeResponse?.headers.get('www-authenticate') ?? '';
    await challengeResponse?.body?.cancel().catch(() => {});
    const advertised = challenge.match(/resource_metadata="([^"]+)"/i)?.[1];
    const metadataUrls = advertised ? [advertised, ...protectedResourceCandidates(resource)] : protectedResourceCandidates(resource);
    let protectedMetadata: Json | null = null;
    for (const candidate of metadataUrls) {
      protectedMetadata = await jsonAt(candidate);
      if (protectedMetadata) break;
    }
    const authorizationServers = Array.isArray(protectedMetadata?.authorization_servers)
      ? protectedMetadata.authorization_servers.filter((item): item is string => typeof item === 'string').slice(0, 4)
      : [];
    if (!authorizationServers.length) throw new Error('This MCP server does not advertise OAuth authorization metadata.');

    let serverMetadata: Json | null = null;
    for (const issuer of authorizationServers) {
      assertSafeUrl(issuer);
      for (const candidate of authorizationMetadataCandidates(issuer)) {
        serverMetadata = await jsonAt(candidate);
        if (serverMetadata) break;
      }
      if (serverMetadata) break;
    }
    const authorizationEndpoint = typeof serverMetadata?.authorization_endpoint === 'string' ? serverMetadata.authorization_endpoint : '';
    const tokenEndpoint = typeof serverMetadata?.token_endpoint === 'string' ? serverMetadata.token_endpoint : '';
    const registrationEndpoint = typeof serverMetadata?.registration_endpoint === 'string' ? serverMetadata.registration_endpoint : '';
    if (!authorizationEndpoint || !tokenEndpoint || !registrationEndpoint) {
      throw new Error('This service does not support automatic OAuth client registration. Use its manual connection option.');
    }
    const challengeMethods = Array.isArray(serverMetadata?.code_challenge_methods_supported)
      ? serverMetadata.code_challenge_methods_supported.filter((item): item is string => typeof item === 'string')
      : [];
    if (challengeMethods.length && !challengeMethods.includes('S256')) {
      throw new Error('This service does not support the required PKCE S256 method.');
    }
    assertSafeUrl(authorizationEndpoint);
    assertSafeUrl(tokenEndpoint);
    assertSafeUrl(registrationEndpoint);

    const redirectUri = origin + '/api/mcp/oauth/callback';
    const registration = await safeFetch(registrationEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        client_name: 'Neftis',
        application_type: 'web',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: 'none',
      }),
      timeoutMs: 12000,
      maxResponseBytes: 100_000,
    });
    const client = await registration.json().catch(() => null) as Json | null;
    if (!registration.ok || typeof client?.client_id !== 'string' || client.client_id.length > 512) {
      throw new Error('The OAuth server refused automatic client registration.');
    }

    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(48).toString('base64url');
    const challengeValue = createHash('sha256').update(verifier).digest('base64url');
    const resourceValue = typeof protectedMetadata?.resource === 'string' ? protectedMetadata.resource : resource.toString();
    const requiredScope = challenge.match(/scope="([^"]+)"/i)?.[1]?.trim().split(/\s+/).slice(0, 20).join(' ') ?? '';
    const authUrl = new URL(authorizationEndpoint);
    authUrl.searchParams.set('client_id', client.client_id);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', challengeValue);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('resource', resourceValue);
    if (requiredScope) authUrl.searchParams.set('scope', requiredScope);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(COOKIE, signedState({
      userId: user.id, state, verifier, resourceUrl: resource.toString(), resourceValue,
      catalogId, clientId: client.client_id, tokenEndpoint, redirectUri,
      expiresAt: Date.now() + 10 * 60 * 1000,
    }), {
      httpOnly: true, secure: new URL(request.url).protocol === 'https:',
      sameSite: 'lax', path: '/api/mcp/oauth', maxAge: 600,
    });
    return response;
  } catch {
    const response = NextResponse.redirect(new URL(back + '?oauth=unsupported', origin));
    return response;
  }
}
