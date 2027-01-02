import { describe, expect, it } from 'vitest';
import { adminAnnouncementDto, dbErrorStatus, parseClaimLimit, parseExpiresAt, publicAnnouncementDto, slugify } from '../../../lib/admin/announcements';

const row = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'bansos-abc',
  title: 'Bansos API key',
  excerpt: 'Ringkasan',
  body: 'Isi',
  status: 'published',
  pinned: true,
  publishedAt: new Date('2027-01-01T00:00:00.000Z'),
  createdAt: new Date('2027-01-01T00:00:00.000Z'),
  updatedAt: new Date('2027-01-01T00:00:00.000Z'),
  expiresAt: null,
  giftLabel: 'Batch 1',
  giftBaseUrl: 'https://api.groq.com/openai/v1?secret=nope',
  giftModel: 'llama-3.3-70b-versatile',
  giftCiphertext: 'cipher-secret',
  giftIv: 'iv-secret',
  giftTag: 'tag-secret',
  giftKeyVersion: 'v1',
  giftClaimLimit: 25,
};

describe('announcement helpers', () => {
  it('makes unique slugs and falls back for empty titles', () => {
    const a = slugify('Bansos API Key!');
    const b = slugify('Bansos API Key!');
    expect(a).toMatch(/^bansos-api-key-[0-9a-f]{4}$/);
    expect(a).not.toBe(b);
    expect(slugify('***')).toMatch(/^pengumuman-[0-9a-f]{4}$/);
  });

  it('parses claim limits conservatively', () => {
    expect(parseClaimLimit('')).toBeNull();
    expect(parseClaimLimit('0')).toBe(0);
    expect(parseClaimLimit('12.9')).toBe(12);
    expect(parseClaimLimit('-3')).toBeNull();
    expect(parseClaimLimit(999999)).toBe(100000);
    expect(parseClaimLimit('abc')).toBeNull();
  });

  it('parses optional expiry timestamps', () => {
    expect(parseExpiresAt(null)).toBeNull();
    expect(parseExpiresAt('')).toBeNull();
    expect(parseExpiresAt('not-a-date')).toBe('invalid');
    const parsed = parseExpiresAt('2027-02-01T10:00:00.000Z');
    expect(parsed).toBeInstanceOf(Date);
  });

  it('never exposes gift secrets in public or admin DTOs', () => {
    const pub = publicAnnouncementDto(row, true);
    const admin = adminAnnouncementDto(row, 3);
    for (const serialized of [JSON.stringify(pub), JSON.stringify(admin)]) {
      expect(serialized).not.toContain('cipher-secret');
      expect(serialized).not.toContain('iv-secret');
      expect(serialized).not.toContain('tag-secret');
    }
    expect(JSON.stringify(pub)).not.toContain('secret=nope');
    expect(pub.giftHost).toBe('api.groq.com');
    expect(pub.hasGift).toBe(true);
    expect(pub.claimed).toBe(true);
    expect(admin).not.toHaveProperty('giftCiphertext');
    expect(admin.giftBaseUrl).toBe(row.giftBaseUrl);
  });

  it('maps missing migration and permission errors to 503', () => {
    expect(dbErrorStatus(new Error('column "gift_label" does not exist')).status).toBe(503);
    expect(dbErrorStatus(new Error('permission denied for table announcement_claims')).status).toBe(503);
    expect(dbErrorStatus(new Error('something else')).status).toBe(500);
  });
});
