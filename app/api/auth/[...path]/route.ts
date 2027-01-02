import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { isSameOriginMutation } from '@/lib/security/request-origin';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { authClientIp, authRateRule, extractAuthEmail, hashIdentifier } from '@/lib/security/auth-guard';

export const runtime = 'nodejs';

const handler = auth.handler();
type MutationMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type RouteContext = { params: Promise<Record<string, string | string[]>> };
type AuthRouteMethod = (request: Request, context: RouteContext) => Promise<Response>;

const noStore = { 'Cache-Control': 'no-store' };
function rateLimited(retryAfter: number) {
  return NextResponse.json(
    { error: 'Too many attempts. Wait a moment and try again.' },
    { status: 429, headers: { ...noStore, 'Retry-After': String(Math.max(1, retryAfter)) } },
  );
}

async function guarded(method: MutationMethod, request: Request, context: RouteContext): Promise<Response> {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403, headers: noStore });
  }
  const fn = (handler as unknown as Partial<Record<MutationMethod, AuthRouteMethod>>)[method];
  if (typeof fn !== 'function') {
    return NextResponse.json({ error: 'Method not allowed.' }, { status: 405, headers: noStore });
  }

  const declaredSize = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredSize) && declaredSize > 32_768) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413, headers: noStore });
  }

  const rule = authRateRule(new URL(request.url).pathname, method);
  if (rule) {
    let email: string | null = null;
    if (rule.accountLimit) {
      try {
        const raw = await request.clone().text();
        if (raw.length <= 32_768) email = extractAuthEmail(JSON.parse(raw));
      } catch { /* invalid JSON is rejected by the auth handler */ }
    }
    try {
      const ipKey = hashIdentifier(authClientIp(request.headers));
      const ipLimit = await consumeRateLimit('auth:ip:' + ipKey, rule.scope, rule.ipLimit, rule.windowSeconds);
      if (!ipLimit.allowed) return rateLimited(ipLimit.retryAfter);
      if (email && rule.accountLimit) {
        const accountKey = hashIdentifier(email);
        const accountLimit = await consumeRateLimit('auth:account:' + accountKey, rule.scope, rule.accountLimit, rule.windowSeconds);
        if (!accountLimit.allowed) return rateLimited(accountLimit.retryAfter);
      }
    } catch (error) {
      console.error('[Neftis auth] Rate limit unavailable', error instanceof Error ? error.message : 'unknown');
      return NextResponse.json(
        { error: 'Authentication is temporarily unavailable. Please try again shortly.' },
        { status: 503, headers: { ...noStore, 'Retry-After': '30' } },
      );
    }
  }
  return fn(request, context);
}

export const { GET } = handler;
export const POST = (request: Request, context: RouteContext) => guarded('POST', request, context);
export const PUT = (request: Request, context: RouteContext) => guarded('PUT', request, context);
export const PATCH = (request: Request, context: RouteContext) => guarded('PATCH', request, context);
export const DELETE = (request: Request, context: RouteContext) => guarded('DELETE', request, context);
