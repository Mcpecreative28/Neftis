import { NextResponse } from 'next/server';
import { auth } from './server';

export async function getAuthenticatedUser() {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user || typeof user.id !== 'string') return null;
  return user;
}

export async function requireUser() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  return null;
}
