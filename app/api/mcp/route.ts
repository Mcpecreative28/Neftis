import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth/require-user';
import { mcpConnect } from '../../../lib/ai/mcp';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  const unauthorized = await requireUser();
  if (unauthorized) return unauthorized;

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const url = typeof b?.url === 'string' ? b.url.trim().slice(0, 400) : '';
  const token = typeof b?.token === 'string' ? b.token.trim().slice(0, 800) : '';
  const auth = b?.auth === 'x-api-key' || b?.auth === 'x-goog-api-key' || b?.auth === 'none' ? b.auth : 'bearer';
  try {
    const r = await mcpConnect(url, token, auth);
    return NextResponse.json({ ok: true, name: r.name, tools: r.tools });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Could not connect' });
  }
}
