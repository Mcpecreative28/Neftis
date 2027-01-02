import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../lib/auth/require-user';
import { publicAnnouncementDto } from '../../../lib/admin/announcements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'no-store' };

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401, headers });

  try {
    const [{ db }, schema, drizzle] = await Promise.all([
      import('../../../lib/database'),
      import('../../../lib/database/schema'),
      import('drizzle-orm'),
    ]);
    const now = new Date();
    const rows = await db
      .select({
        id: schema.announcements.id,
        slug: schema.announcements.slug,
        title: schema.announcements.title,
        excerpt: schema.announcements.excerpt,
        body: schema.announcements.body,
        status: schema.announcements.status,
        pinned: schema.announcements.pinned,
        publishedAt: schema.announcements.publishedAt,
        createdAt: schema.announcements.createdAt,
        updatedAt: schema.announcements.updatedAt,
        expiresAt: schema.announcements.expiresAt,
        giftLabel: schema.announcements.giftLabel,
        giftBaseUrl: schema.announcements.giftBaseUrl,
        giftModel: schema.announcements.giftModel,
        giftCiphertext: schema.announcements.giftCiphertext,
        giftClaimLimit: schema.announcements.giftClaimLimit,
      })
      .from(schema.announcements)
      .where(drizzle.and(
        drizzle.eq(schema.announcements.status, 'published'),
        drizzle.or(drizzle.isNull(schema.announcements.publishedAt), drizzle.lte(schema.announcements.publishedAt, now)),
        drizzle.or(drizzle.isNull(schema.announcements.expiresAt), drizzle.gt(schema.announcements.expiresAt, now)),
      ))
      .orderBy(drizzle.desc(schema.announcements.pinned), drizzle.desc(schema.announcements.publishedAt))
      .limit(10);

    const ids = rows.map((row) => row.id);
    const claimed = new Set<string>();
    if (ids.length) {
      const claimRows = await db
        .select({ announcementId: schema.announcementClaims.announcementId })
        .from(schema.announcementClaims)
        .where(drizzle.and(drizzle.eq(schema.announcementClaims.userId, user.id), drizzle.inArray(schema.announcementClaims.announcementId, ids)));
      for (const claim of claimRows) claimed.add(claim.announcementId);
    }

    return NextResponse.json({
      announcements: rows.map((row) => publicAnnouncementDto(row, claimed.has(row.id))),
      ready: true,
    }, { headers });
  } catch (error) {
    console.warn('[Neftis announcements] Public read unavailable', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ announcements: [], ready: false }, { headers });
  }
}
