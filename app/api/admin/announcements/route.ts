import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { isAdminResponse, requireAdmin } from '../../../../lib/admin/auth';
import { isSameOriginMutation } from '../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../lib/security/rate-limit';
import {
  ANNOUNCEMENT_STATUSES, adminAnnouncementDto, clipText, dbErrorStatus, parseClaimLimit, parseExpiresAt, slugify,
  type AnnouncementStatus,
} from '../../../../lib/admin/announcements';
import { encryptAnnouncementGift } from '../../../../lib/admin/gift-crypto';
import { verifyGiftKey } from '../../../../lib/admin/gift';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const headers = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers });
const MAX_BODY = 32_768;

function parseJson(raw: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
}

async function selectAdminAnnouncements() {
  const [{ db }, schema, drizzle] = await Promise.all([
    import('../../../../lib/database'),
    import('../../../../lib/database/schema'),
    import('drizzle-orm'),
  ]);
  const rows = await db
    .select()
    .from(schema.announcements)
    .orderBy(drizzle.desc(schema.announcements.pinned), drizzle.desc(schema.announcements.createdAt))
    .limit(100);
  const counts = await db
    .select({ announcementId: schema.announcementClaims.announcementId, total: drizzle.count() })
    .from(schema.announcementClaims)
    .groupBy(schema.announcementClaims.announcementId);
  const byId = new Map(counts.map((row) => [row.announcementId, Number(row.total)]));
  return rows.map((row) => adminAnnouncementDto(row, byId.get(row.id) ?? 0));
}

export async function GET() {
  const admin = await requireAdmin();
  if (isAdminResponse(admin)) return admin;
  try {
    const announcements = await selectAdminAnnouncements();
    return NextResponse.json({ announcements, ready: true }, { headers });
  } catch (error) {
    console.error('[Neftis admin] Announcement read failed', error instanceof Error ? error.message : 'unknown');
    const info = dbErrorStatus(error);
    return NextResponse.json({ ok: false, error: info.message, announcements: [], ready: false }, { status: info.status, headers });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (isAdminResponse(admin)) return admin;
  if (!isSameOriginMutation(request)) return bad('Cross-origin request rejected.', 403);
  const rate = await consumeRateLimit(admin.id, 'admin-announcement', 60, 60);
  if (!rate.allowed) return NextResponse.json({ ok: false, error: 'Terlalu banyak perubahan pengumuman. Coba lagi sebentar.' }, { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfter) } });

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY) return bad('Data pengumuman terlalu besar.', 413);
  const body = parseJson(raw);
  if (!body) return bad('Data pengumuman tidak valid.');

  const title = clipText(body.title, 140);
  const bodyText = clipText(body.body, 8000);
  const excerptInput = clipText(body.excerpt, 280);
  if (title.length < 3) return bad('Judul minimal 3 karakter.');
  if (!bodyText) return bad('Isi pengumuman wajib diisi.');
  const excerpt = excerptInput || bodyText.replace(/\s+/g, ' ').slice(0, 180);
  const statusValue = clipText(body.status, 20) || 'draft';
  if (!ANNOUNCEMENT_STATUSES.includes(statusValue as AnnouncementStatus)) return bad('Status pengumuman tidak dikenal.');
  const status = statusValue as AnnouncementStatus;
  const pinned = body.pinned === true;
  const expiresAt = parseExpiresAt(body.expiresAt);
  if (expiresAt === 'invalid') return bad('Tanggal kedaluwarsa tidak valid.');
  const slugInput = clipText(body.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '');
  const slug = slugInput || slugify(title);

  const id = randomUUID();
  let giftFields: Record<string, unknown> = {
    giftLabel: null, giftBaseUrl: null, giftModel: null, giftCiphertext: null, giftIv: null, giftTag: null,
    giftKeyVersion: null, giftClaimLimit: null,
  };
  const giftRaw = body.gift && typeof body.gift === 'object' && !Array.isArray(body.gift) ? body.gift as Record<string, unknown> : null;
  if (giftRaw) {
    const keyRaw = typeof giftRaw.key === 'string' ? giftRaw.key : '';
    const baseUrlRaw = clipText(giftRaw.baseUrl, 300);
    const modelRaw = clipText(giftRaw.model, 120);
    if (keyRaw.trim() || baseUrlRaw || modelRaw) {
      if (!keyRaw.trim()) return bad('API key hadiah wajib diisi. Key akan dienkripsi dan tidak ditampilkan lagi.');
      let verified;
      try {
        verified = await verifyGiftKey({ baseUrl: baseUrlRaw, key: keyRaw, model: modelRaw });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'API key hadiah gagal diverifikasi.';
        if (/vault is not configured|encryption key/i.test(message)) return bad(message, 503);
        return bad(message, 400);
      }
      let envelope;
      try {
        envelope = encryptAnnouncementGift(id, keyRaw);
      } catch (error) {
        return bad(error instanceof Error ? error.message : 'Enkripsi API key gagal.', 503);
      }
      let label = clipText(giftRaw.label, 80);
      if (!label) {
        try { label = new URL(verified.baseUrl).hostname; } catch { label = 'Bansos API key'; }
      }
      giftFields = {
        giftLabel: label,
        giftBaseUrl: verified.baseUrl,
        giftModel: verified.model,
        ...envelope,
        giftClaimLimit: parseClaimLimit(giftRaw.claimLimit),
      };
    }
  }

  try {
    const [{ db }, schema] = await Promise.all([
      import('../../../../lib/database'),
      import('../../../../lib/database/schema'),
    ]);
    const now = new Date();
    const [row] = await db.insert(schema.announcements).values({
      id,
      slug,
      title,
      excerpt,
      body: bodyText,
      status,
      pinned,
      publishedAt: status === 'published' ? now : null,
      authorUserId: admin.id,
      createdAt: now,
      updatedAt: now,
      expiresAt,
      ...(giftFields as {
        giftLabel: string | null; giftBaseUrl: string | null; giftModel: string | null;
        giftCiphertext: string | null; giftIv: string | null; giftTag: string | null;
        giftKeyVersion: string | null; giftClaimLimit: number | null;
      }),
    }).returning();
    return NextResponse.json({ ok: true, announcement: adminAnnouncementDto(row, 0) }, { status: 201, headers });
  } catch (error) {
    console.error('[Neftis admin] Announcement create failed', error instanceof Error ? error.message : 'unknown');
    const info = dbErrorStatus(error);
    return bad(info.message, info.status);
  }
}
