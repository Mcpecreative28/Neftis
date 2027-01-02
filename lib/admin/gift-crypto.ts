import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const KEY_VERSION = 'v1';

function vaultKey(): Buffer {
  const raw = (process.env.NEFTIS_CREDENTIAL_ENCRYPTION_KEY || process.env.AI_CREDENTIALS_ENCRYPTION_KEY)?.trim();
  if (!raw) throw new Error('Credential vault is not configured. Set NEFTIS_CREDENTIAL_ENCRYPTION_KEY on the server.');
  const value = /^[a-f0-9]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
  if (value.length !== 32) throw new Error('NEFTIS_CREDENTIAL_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  return value;
}

function aad(announcementId: string): Buffer {
  return Buffer.from(`neftis:announcement-gift:${KEY_VERSION}:${announcementId}`);
}

export type AnnouncementGiftEnvelope = {
  giftCiphertext: string;
  giftIv: string;
  giftTag: string;
  giftKeyVersion: string;
};

export function encryptAnnouncementGift(announcementId: string, secret: string): AnnouncementGiftEnvelope {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', vaultKey(), iv);
  cipher.setAAD(aad(announcementId));
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return {
    giftCiphertext: encrypted.toString('base64'),
    giftIv: iv.toString('base64'),
    giftTag: cipher.getAuthTag().toString('base64'),
    giftKeyVersion: KEY_VERSION,
  };
}

export function decryptAnnouncementGift(announcementId: string, record: {
  giftCiphertext: string | null;
  giftIv: string | null;
  giftTag: string | null;
  giftKeyVersion: string | null;
}): string {
  if (!record.giftCiphertext || !record.giftIv || !record.giftTag) throw new Error('Pengumuman ini tidak memiliki API key untuk dibagikan.');
  if (record.giftKeyVersion && record.giftKeyVersion !== KEY_VERSION) throw new Error('Versi enkripsi API key pengumuman tidak didukung.');
  const decipher = createDecipheriv('aes-256-gcm', vaultKey(), Buffer.from(record.giftIv, 'base64'));
  decipher.setAAD(aad(announcementId));
  decipher.setAuthTag(Buffer.from(record.giftTag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(record.giftCiphertext, 'base64')), decipher.final()]).toString('utf8');
}
