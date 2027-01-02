import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../lib/auth/require-user';
import { getAdminUser } from '../../../../lib/admin/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Akun ini bukan admin Neftis.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  return NextResponse.json({ admin: true, email: admin.email, name: admin.name ?? '' }, { headers: { 'Cache-Control': 'no-store' } });
}
