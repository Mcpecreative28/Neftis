import { NextResponse } from 'next/server';
import { auth } from './server';

export async function requireUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  return null;
}
