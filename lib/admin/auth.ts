import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../auth/require-user';

export type AdminUser = { id: string; email: string; name?: string | null };

export function adminEmailAllowlist(): string[] {
  const raw = [process.env.NEFTIS_SUPERADMIN_EMAILS ?? '', process.env.NEFTIS_ADMIN_EMAILS ?? ''].join(',');
  return raw.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
}

export async function getAdminUser(): Promise<AdminUser | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  const email = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  if (!email || !adminEmailAllowlist().includes(email)) return null;
  // Admin access requires a verified email address on the account.
  if (user.emailVerified !== true) return null;
  return { id: user.id, email, name: typeof user.name === 'string' ? user.name : null };
}

export async function requireAdmin(): Promise<AdminUser | NextResponse> {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Akun ini bukan admin Neftis.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  return admin;
}

export function isAdminResponse(value: AdminUser | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}
