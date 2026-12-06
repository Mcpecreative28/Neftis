import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function encryptionKey() {
  const value = process.env.NEFTIS_JOB_ENCRYPTION_KEY ?? '';
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error('NEFTIS_JOB_ENCRYPTION_KEY must be a 32-byte hex key.');
  return Buffer.from(value, 'hex');
}

export function encryptJobPayload(value: unknown) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  const payload = Buffer.concat([encrypted, cipher.getAuthTag()]);
  return { iv: iv.toString('base64'), ciphertext: payload.toString('base64') };
}

export function decryptJobPayload(ciphertext: string, iv: string) {
  const raw = Buffer.from(ciphertext, 'base64');
  if (raw.length < 17) throw new Error('Encrypted job payload is invalid.');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(raw.subarray(raw.length - 16));
  const decoded = Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString('utf8');
  return JSON.parse(decoded) as Record<string, unknown>;
}
