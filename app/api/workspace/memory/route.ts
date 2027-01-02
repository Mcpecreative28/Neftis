import { NextResponse } from 'next/server';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/lib/database';
import { workspaceMemories } from '@/lib/database/schema';
import { getAuthenticatedUser } from '@/lib/auth/require-user';
import { isSameOriginMutation } from '@/lib/security/request-origin';
import { consumeRateLimit } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type MemoryInput = {
  id: string;
  title: string;
  content: string;
  enabled: boolean;
  tags: string[];
  createdAt: number;
  updatedAt: number;
};

function parseMemory(value: unknown): MemoryInput | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (
    typeof item.id !== 'string' || !item.id.trim() || item.id.length > 128 ||
    typeof item.title !== 'string' || item.title.length > 200 ||
    typeof item.content !== 'string' || !item.content.trim() || item.content.length > 20000 ||
    typeof item.enabled !== 'boolean' ||
    !Array.isArray(item.tags) || item.tags.length > 20 ||
    !item.tags.every((tag) => typeof tag === 'string' && tag.length <= 80) ||
    typeof item.createdAt !== 'number' || !Number.isFinite(item.createdAt) ||
    typeof item.updatedAt !== 'number' || !Number.isFinite(item.updatedAt)
  ) return null;

  return {
    id: item.id.trim(),
    title: item.title.trim() || 'Untitled',
    content: item.content.trim(),
    enabled: item.enabled,
    tags: item.tags.map((tag) => tag.trim()).filter(Boolean),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function serialize(row: typeof workspaceMemories.$inferSelect): MemoryInput {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    enabled: row.enabled,
    tags: row.tags,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  try {
    const rows = await db.select().from(workspaceMemories)
      .where(eq(workspaceMemories.userId, user.id))
      .orderBy(desc(workspaceMemories.updatedAt));
    return NextResponse.json({ items: rows.map(serialize) }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('[Neftis memory] Read failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Memory is temporarily unavailable.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'memory-save', 240, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many memory changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 2_000_000) {
      return NextResponse.json({ error: 'Memory payload is too large.' }, { status: 413 });
    }

    const body = JSON.parse(raw) as { items?: unknown };
    if (!Array.isArray(body.items) || body.items.length > 200) {
      return NextResponse.json({ error: 'Invalid memory collection.' }, { status: 400 });
    }

    const items = body.items.map(parseMemory);
    if (items.some((item) => !item)) {
      return NextResponse.json({ error: 'One or more memory items are invalid.' }, { status: 400 });
    }

    const validItems = items as MemoryInput[];
    if (validItems.length) {
      await db.insert(workspaceMemories).values(validItems.map((item) => ({
        id: item.id,
        userId: user.id,
        title: item.title,
        content: item.content,
        enabled: item.enabled,
        tags: item.tags,
        createdAt: new Date(item.createdAt),
        updatedAt: new Date(item.updatedAt),
      }))).onConflictDoUpdate({
        target: [workspaceMemories.userId, workspaceMemories.id],
        set: {
          title: sql`excluded.title`,
          content: sql`excluded.content`,
          enabled: sql`excluded.enabled`,
          tags: sql`excluded.tags`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
    }

    const rows = await db.select().from(workspaceMemories)
      .where(eq(workspaceMemories.userId, user.id))
      .orderBy(desc(workspaceMemories.updatedAt));
    return NextResponse.json({ items: rows.map(serialize) }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('[Neftis memory] Write failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Memory could not be saved.' }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  const rate = await consumeRateLimit(user.id, 'memory-delete', 120, 3600);
  if (!rate.allowed) return NextResponse.json({ error: 'Too many memory changes. Try again later.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' } });

  const id = new URL(request.url).searchParams.get('id');
  if (!id || id.length > 128) {
    return NextResponse.json({ error: 'A valid memory ID is required.' }, { status: 400 });
  }

  try {
    await db.delete(workspaceMemories).where(and(
      eq(workspaceMemories.userId, user.id),
      eq(workspaceMemories.id, id),
    ));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[Neftis memory] Delete failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Memory could not be deleted.' }, { status: 503 });
  }
}
