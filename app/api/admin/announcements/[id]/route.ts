import { NextResponse } from 'next/server';
import { isAdminResponse, requireAdmin } from '../../../../../lib/admin/auth';
import { isSameOriginMutation } from '../../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../../lib/security/rate-limit';
import {
  ANNOUNCEMENT_STATUSES, adminAnnouncementDto, clipText, dbErrorStatus, isUuid, parseClaimLimit, parseExpiresAt,
  type AnnouncementStatus,
} from '../../../../../lib/admin/announcements';
import { encryptAnnouncementGift } from '../../../../../lib/admin/gift-crypto';
import { verifyGiftKey } from '../../../../../lib/admin/gift';

export const runtime = 'nodejs';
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

const EMPTY_GIFT = {
  giftLabel: null, giftBaseUrl: null, giftModel: null, giftCiphertext: null, giftIv: null, giftTag: null,
  giftKeyVersion: null, giftClaimLimit: null,
};

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isAdminResponse(admin)) return admin;
  if (!isSameOriginMutation(request)) return bad('Cross-origin request rejected.', 403);
  const { id } = await context.params;
  if (!isUuid(id)) return bad('Pengumuman tidak ditemukan.', 404);
  const rate = await consumeRateLimit(admin.id, 'admin-announcement', 60, 60);
  if (!rate.allowed) return NextResponse.json({ ok: false, error: 'Terlalu banyak perubahan pengumuman. Coba lagi sebentar.' }, { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfter) } });

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY) return bad('Data pengumuman terlalu besar.', 413);
  const body = parseJson(raw);
  if (!body) return bad('Data pengumuman tidak valid.');

  try {
    const [{ db }, schema, drizzle] = await Promise.all([
      import('../../../../../lib/database'),
      import('../../../../../lib/database/schema'),
      import('drizzle-orm'),
    ]);
    const [existing] = await db.select().from(schema.announcements).where(drizzle.eq(schema.announcements.id, id)).limit(1);
    if (!existing) return bad('Pengumuman tidak ditemukan.', 404);

    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if ('title' in body) {
      const title = clipText(body.title, 140);
      if (title.length < 3) return bad('Judul minimal 3 karakter.');
      updates.title = title;
    }
    if ('body' in body) {
      const bodyText = clipText(body.body, 8000);
      if (!bodyText) return bad('Isi pengumuman wajib diisi.');
      updates.body = bodyText;
    }
    if ('excerpt' in body) updates.excerpt = clipText(body.excerpt, 280) || clipText(updates.body ?? existing.body, 8000).replace(/\s+/g, ' ').slice(0, 180);
    if ('pinned' in body) updates.pinned = body.pinned === true;
    if ('slug' in body) {
      const slug = clipText(body.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '');
      if (!slug) return bad('Slug tidak valid.');
      updates.slug = slug;
    }
    if ('expiresAt' in body) {
      const expiresAt = parseExpiresAt(body.expiresAt);
      if (expiresAt === 'invalid') return bad('Tanggal kedaluwarsa tidak valid.');
      updates.expiresAt = expiresAt;
    }
    if ('status' in body) {
      const statusValue = clipText(body.status, 20);
      if (!ANNOUNCEMENT_STATUSES.includes(statusValue as AnnouncementStatus)) return bad('Status pengumuman tidak dikenal.');
      updates.status = statusValue;
      if (statusValue === 'published' && existing.status !== 'published') updates.publishedAt = new Date();
    }

    const giftRaw = body.gift && typeof body.gift === 'object' && !Array.isArray(body.gift) ? body.gift as Record<string, unknown> : null;
    if (giftRaw) {
      const keyRaw = typeof giftRaw.key === 'string' ? giftRaw.key : '';
      const baseUrlRaw = clipText(giftRaw.baseUrl, 300);
      const modelRaw = clipText(giftRaw.model, 120);
      const labelRaw = clipText(giftRaw.label, 80);
      if (giftRaw.remove === true) {
        Object.assign(updates, EMPTY_GIFT);
      } else if (keyRaw.trim()) {
        let verified;
        try {
          verified = await verifyGiftKey({
            baseUrl: baseUrlRaw || existing.giftBaseUrl || '',
            key: keyRaw,
            model: modelRaw || existing.giftModel || '',
          });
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
        let fallbackLabel = '';
        try { fallbackLabel = new URL(verified.baseUrl).hostname; } catch { fallbackLabel = 'Bansos API key'; }
        updates.giftBaseUrl = verified.baseUrl;
        updates.giftModel = verified.model;
        updates.giftLabel = labelRaw || fallbackLabel;
        updates.giftClaimLimit = 'claimLimit' in (giftRaw as Record<string, unknown>) ? parseClaimLimit(giftRaw.claimLimit) : existing.giftClaimLimit;
        Object.assign(updates, envelope);
      } else {
        const wantsEndpointChange = (baseUrlRaw && baseUrlRaw !== (existing.giftBaseUrl ?? '')) || (modelRaw && modelRaw !== (existing.giftModel ?? ''));
        if (wantsEndpointChange) return bad('Masukkan ulang API key saat mengganti Base URL atau model hadiah.', 400);
        const hasGiftFields = Boolean(baseUrlRaw || modelRaw || labelRaw || ('claimLimit' in giftRaw) || ('remove' in giftRaw));
        if (hasGiftFields && !existing.giftCiphertext) return bad('API key hadiah wajib diisi untuk membuat koneksi bansos.', 400);
        if (hasGiftFields) {
          if (labelRaw) updates.giftLabel = labelRaw;
          if ('claimLimit' in giftRaw) updates.giftClaimLimit = parseClaimLimit(giftRaw.claimLimit);
        }
      }
    }

    if (Object.keys(updates).length === 1) return bad('Tidak ada perubahan yang dikirim.');

    const [row] = await db.update(schema.announcements).set(updates).where(drizzle.eq(schema.announcements.id, id)).returning();
    if (!row) return bad('Pengumuman tidak ditemukan.', 404);
    const [claimCount] = await db
      .select({ total: drizzle.count() })
      .from(schema.announcementClaims)
      .where(drizzle.eq(schema.announcementClaims.announcementId, id));
    return NextResponse.json({ ok: true, announcement: adminAnnouncementDto(row, Number(claimCount?.total ?? 0)) }, { headers });
  } catch (error) {
    console.error('[Neftis admin] Announcement update failed', error instanceof Error ? error.message : 'unknown');
    const info = dbErrorStatus(error);
    return bad(info.message, info.status);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isAdminResponse(admin)) return admin;
  if (!isSameOriginMutation(request)) return bad('Cross-origin request rejected.', 403);
  const { id } = await context.params;
  if (!isUuid(id)) return bad('Pengumuman tidak ditemukan.', 404);
  const rate = await consumeRateLimit(admin.id, 'admin-announcement', 60, 60);
  if (!rate.allowed) return NextResponse.json({ ok: false, error: 'Terlalu banyak perubahan pengumuman. Coba lagi sebentar.' }, { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfter) } });
  try {
    const [{ db }, schema, drizzle] = await Promise.all([
      import('../../../../../lib/database'),
      import('../../../../../lib/database/schema'),
      import('drizzle-orm'),
    ]);
    const [row] = await db.delete(schema.announcements).where(drizzle.eq(schema.announcements.id, id)).returning({ id: schema.announcements.id });
    if (!row) return bad('Pengumuman tidak ditemukan.', 404);
    return NextResponse.json({ ok: true, id: row.id }, { headers });
  } catch (error) {
    console.error('[Neftis admin] Announcement delete failed', error instanceof Error ? error.message : 'unknown');
    const info = dbErrorStatus(error);
    return bad(info.message, info.status);
  }
}
