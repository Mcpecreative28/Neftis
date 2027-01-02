import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { getAuthenticatedUser } from '../../../../../lib/auth/require-user';
import { isSameOriginMutation } from '../../../../../lib/security/request-origin';
import { consumeRateLimit } from '../../../../../lib/security/rate-limit';
import { dbErrorStatus, isUuid } from '../../../../../lib/admin/announcements';
import { decryptAnnouncementGift } from '../../../../../lib/admin/gift-crypto';
import { createUserAiConnection, deleteUserAiConnection, type StoredModel } from '../../../../../lib/ai/credential-vault';
import { classifyModel } from '../../../../../lib/ai/engine';

export const runtime = 'nodejs';
export const maxDuration = 30;

const headers = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return bad('Authentication required', 401);
  if (!isSameOriginMutation(request)) return bad('Cross-origin request rejected.', 403);
  const { id } = await context.params;
  if (!isUuid(id)) return bad('Pengumuman tidak ditemukan.', 404);

  const rate = await consumeRateLimit(user.id, 'announcement-claim', 10, 3600);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false, error: 'Terlalu banyak percobaan ambil API key. Coba lagi nanti.' }, { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfter) } });
  }

  try {
    const [{ db }, schema, drizzle] = await Promise.all([
      import('../../../../../lib/database'),
      import('../../../../../lib/database/schema'),
      import('drizzle-orm'),
    ]);
    const [row] = await db.select().from(schema.announcements).where(drizzle.eq(schema.announcements.id, id)).limit(1);
    if (!row) return bad('Pengumuman tidak ditemukan.', 404);
    const now = new Date();
    const active = row.status === 'published'
      && (!row.publishedAt || new Date(row.publishedAt) <= now)
      && (!row.expiresAt || new Date(row.expiresAt) > now);
    if (!active) return bad('Pengumuman ini sudah tidak aktif.', 410);
    if (!row.giftCiphertext || !row.giftBaseUrl || !row.giftModel) return bad('Pengumuman ini tidak memiliki API key untuk diambil.', 400);

    const [existing] = await db
      .select({ connectionId: schema.announcementClaims.connectionId })
      .from(schema.announcementClaims)
      .where(drizzle.and(drizzle.eq(schema.announcementClaims.announcementId, id), drizzle.eq(schema.announcementClaims.userId, user.id)))
      .limit(1);
    if (existing) {
      return NextResponse.json({ ok: true, alreadyClaimed: true, connectionId: existing.connectionId ?? null, message: 'API key dari pengumuman ini sudah pernah kamu ambil.' }, { headers });
    }

    if (row.giftClaimLimit && row.giftClaimLimit > 0) {
      const [total] = await db
        .select({ count: drizzle.count() })
        .from(schema.announcementClaims)
        .where(drizzle.eq(schema.announcementClaims.announcementId, id));
      if (Number(total?.count ?? 0) >= row.giftClaimLimit) {
        return bad('Kuota API key untuk pengumuman ini sudah habis.', 409);
      }
    }

    const key = decryptAnnouncementGift(id, row);
    const detected = classifyModel(row.giftModel);
    const models: StoredModel[] = [{
      id: row.giftModel,
      ok: true,
      note: 'Terverifikasi saat pengumuman dibuat.',
      kind: detected.kind,
      capabilities: detected.capabilities,
      confidence: detected.confidence,
    }];
    let connection;
    try {
      connection = await createUserAiConnection({
        userId: user.id,
        label: (row.giftLabel || ('Bansos API key · ' + row.title)).slice(0, 80),
        baseUrl: row.giftBaseUrl,
        key,
        model: row.giftModel,
        models,
        state: 'ok',
        note: 'Dari pengumuman: ' + row.title.slice(0, 120),
        balance: '',
        empty: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'API key gagal disimpan.';
      if (/connection limit reached/i.test(message)) return bad('Batas 8 koneksi API key per akun sudah tercapai. Hapus salah satu koneksi terlebih dahulu.', 409);
      if (/vault is not configured|encryption key/i.test(message)) return bad('Penyimpanan API key server belum siap. Hubungi admin Neftis.', 503);
      if (/permission denied|insufficient_privilege|does not exist/i.test(message)) return bad('Penyimpanan API key sedang bermasalah. Coba lagi nanti.', 503);
      return bad(message, 400);
    }

    const claimLimit = row.giftClaimLimit && row.giftClaimLimit > 0 ? row.giftClaimLimit : 0;
    const claimId = randomUUID();
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error('DATABASE_URL is required');
    const sql = neon(databaseUrl);
    const alreadyClaimedResponse = async () => {
      const [raced] = await db
        .select({ connectionId: schema.announcementClaims.connectionId })
        .from(schema.announcementClaims)
        .where(drizzle.and(drizzle.eq(schema.announcementClaims.announcementId, id), drizzle.eq(schema.announcementClaims.userId, user.id)))
        .limit(1);
      return NextResponse.json({ ok: true, alreadyClaimed: true, connectionId: raced?.connectionId ?? null, message: 'API key dari pengumuman ini sudah pernah kamu ambil.' }, { headers });
    };
    try {
      // Serialize claims for this announcement inside one transaction, then insert
      // only if this user has no claim and the quota still has room.
      const results = await sql.transaction([
        sql`SELECT pg_advisory_xact_lock(hashtext(${id}))`,
        sql`INSERT INTO public.announcement_claims (id, announcement_id, user_id, connection_id)
            SELECT ${claimId}::uuid, ${id}::uuid, ${user.id}::uuid, ${connection.id}::uuid
            WHERE NOT EXISTS (
              SELECT 1 FROM public.announcement_claims
              WHERE announcement_id = ${id}::uuid AND user_id = ${user.id}::uuid
            )
            AND (
              ${claimLimit}::int <= 0 OR
              (SELECT count(*) FROM public.announcement_claims WHERE announcement_id = ${id}::uuid) < ${claimLimit}::int
            )
            ON CONFLICT (announcement_id, user_id) DO NOTHING
            RETURNING id`,
      ]);
      const insertedRows = Array.isArray(results?.[1]) ? results[1] : [];
      if (insertedRows.length === 0) {
        await deleteUserAiConnection(user.id, connection.id).catch(() => {});
        const [raced] = await db
          .select({ connectionId: schema.announcementClaims.connectionId })
          .from(schema.announcementClaims)
          .where(drizzle.and(drizzle.eq(schema.announcementClaims.announcementId, id), drizzle.eq(schema.announcementClaims.userId, user.id)))
          .limit(1);
        if (raced) return alreadyClaimedResponse();
        return bad('Kuota API key untuk pengumuman ini sudah habis.', 409);
      }
    } catch (error) {
      // If the transaction actually committed before the connection failed, keep the
      // new connection so the user does not lose the key without a claim row.
      const [claimed] = await db
        .select({ connectionId: schema.announcementClaims.connectionId })
        .from(schema.announcementClaims)
        .where(drizzle.and(drizzle.eq(schema.announcementClaims.announcementId, id), drizzle.eq(schema.announcementClaims.userId, user.id)))
        .limit(1)
        .catch(() => [] as Array<{ connectionId: string | null }>);
      if (claimed?.connectionId === connection.id) {
        return NextResponse.json({
          ok: true,
          alreadyClaimed: false,
          connectionId: connection.id,
          connection: { id: connection.id, label: connection.label, model: connection.model, baseUrl: connection.baseUrl },
          message: 'API key berhasil disimpan ke koneksi AI kamu dalam bentuk terenkripsi. Key tidak ditampilkan di browser.',
        }, { headers });
      }
      await deleteUserAiConnection(user.id, connection.id).catch(() => {});
      throw error;
    }

    return NextResponse.json({
      ok: true,
      alreadyClaimed: false,
      connectionId: connection.id,
      connection: { id: connection.id, label: connection.label, model: connection.model, baseUrl: connection.baseUrl },
      message: 'API key berhasil disimpan ke koneksi AI kamu dalam bentuk terenkripsi. Key tidak ditampilkan di browser.',
    }, { headers });
  } catch (error) {
    console.error('[Neftis announcements] Claim failed', error instanceof Error ? error.message : 'unknown');
    const mapped = dbErrorStatus(error);
    return bad(mapped.status === 503 ? mapped.message : 'API key gagal diambil. Coba lagi nanti.', mapped.status);
  }
}
