import { randomBytes } from 'node:crypto';

export const ANNOUNCEMENT_STATUSES = ['draft', 'published', 'archived'] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export const clipText = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 58);
  return (base || 'pengumuman') + '-' + randomBytes(2).toString('hex');
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function parseExpiresAt(value: unknown): Date | null | 'invalid' {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') return 'invalid';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'invalid';
  return date;
}

export function parseClaimLimit(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Math.floor(Number(value));
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.min(100000, numeric);
}

export function dbErrorStatus(error: unknown): { message: string; status: number } {
  const message = error instanceof Error ? error.message : 'Database error.';
  if (/42P01|42703|column .* does not exist|relation .*announcements.* does not exist|relation .*announcement_claims.* does not exist/i.test(message)) {
    return {
      status: 503,
      message: 'Penyimpanan pengumuman belum dimigrasikan. Jalankan migrasi 0006_announcement_gifts.sql pada database terlebih dahulu.',
    };
  }
  if (/permission denied|insufficient_privilege/i.test(message)) {
    return { status: 503, message: 'Role database aplikasi belum memiliki izin untuk tabel pengumuman.' };
  }
  return { status: 500, message: 'Operasi pengumuman gagal diproses.' };
}

type Row = {
  id: string; slug: string; title: string; excerpt: string; body: string; status: string;
  pinned: boolean; publishedAt: Date | null; createdAt: Date; updatedAt: Date;
  expiresAt: Date | null; giftLabel: string | null; giftBaseUrl: string | null; giftModel: string | null;
  giftCiphertext: string | null; giftClaimLimit: number | null;
};

export function publicAnnouncementDto(row: Row, claimed: boolean) {
  let giftHost = '';
  if (row.giftBaseUrl) {
    try { giftHost = new URL(row.giftBaseUrl).hostname; } catch { giftHost = ''; }
  }
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    pinned: row.pinned,
    publishedAt: row.publishedAt ? new Date(row.publishedAt).toISOString() : null,
    expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null,
    hasGift: Boolean(row.giftCiphertext),
    giftLabel: row.giftLabel ?? '',
    giftModel: row.giftModel ?? '',
    giftHost,
    giftClaimLimit: row.giftClaimLimit,
    claimed,
  };
}

export function adminAnnouncementDto(row: Row, claimCount: number) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    status: row.status,
    pinned: row.pinned,
    publishedAt: row.publishedAt ? new Date(row.publishedAt).toISOString() : null,
    expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
    hasGift: Boolean(row.giftCiphertext),
    giftLabel: row.giftLabel ?? '',
    giftBaseUrl: row.giftBaseUrl ?? '',
    giftModel: row.giftModel ?? '',
    giftClaimLimit: row.giftClaimLimit,
    claimCount,
  };
}
