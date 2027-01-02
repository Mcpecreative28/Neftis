import { createHash } from 'node:crypto';

export type AuthRateRule = {
  scope: string;
  ipLimit: number;
  accountLimit?: number;
  windowSeconds: number;
};

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Rate rules for credential and verification endpoints handled by Neon Auth.
 * Paths are matched broadly so small upstream path changes do not remove limits.
 */
export function authRateRule(pathname: string, method: string): AuthRateRule | null {
  if (!MUTATING.has(method.toUpperCase())) return null;
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  if (!path.startsWith('/api/auth/')) return null;
  if (path.includes('/sign-in/email')) {
    return { scope: 'auth-signin', ipLimit: 40, accountLimit: 15, windowSeconds: 900 };
  }
  if (path.includes('/sign-up/email')) {
    return { scope: 'auth-signup', ipLimit: 12, accountLimit: 5, windowSeconds: 3600 };
  }
  if (path.includes('/sign-in/social')) {
    return { scope: 'auth-social', ipLimit: 40, windowSeconds: 900 };
  }
  if (path.includes('/email-otp') || path.includes('/verify-email')) {
    return { scope: 'auth-otp', ipLimit: 24, accountLimit: 8, windowSeconds: 900 };
  }
  if (/(forget-password|reset-password|request-password-reset)/.test(path)) {
    return { scope: 'auth-reset', ipLimit: 10, accountLimit: 4, windowSeconds: 3600 };
  }
  if (path.includes('/two-factor')) {
    return { scope: 'auth-2fa', ipLimit: 30, accountLimit: 10, windowSeconds: 900 };
  }
  // Auth endpoints this guard does not know still get a conservative per-IP cap.
  return { scope: 'auth-general', ipLimit: 80, windowSeconds: 900 };
}

export function authClientIp(headers: Headers): string {
  const candidate = headers.get('x-real-ip')
    || headers.get('x-vercel-forwarded-for')?.split(',')[0]
    || headers.get('x-forwarded-for')?.split(',')[0]
    || '';
  const ip = candidate.trim().slice(0, 64);
  return /^[0-9a-fA-F:.]+$/.test(ip) ? ip : 'unknown';
}

/** Never store raw IP addresses or emails in the shared rate-limit table. */
export function hashIdentifier(value: string): string {
  return createHash('sha256').update('neftis-auth-limit:' + value).digest('hex').slice(0, 40);
}

export function extractAuthEmail(input: unknown): string | null {
  if (!input || typeof input !== 'object') return null;
  const email = (input as { email?: unknown }).email;
  if (typeof email !== 'string') return null;
  const value = email.trim().toLowerCase();
  if (!value || value.length > 254 || !value.includes('@')) return null;
  return value;
}
