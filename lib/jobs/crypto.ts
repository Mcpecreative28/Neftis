import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const PAYLOAD_VERSION = 'nfj2:';
const PAYLOAD_AAD_PREFIX = 'neftis:job:v2:';

function payloadAad(userId: string) {
  if (!userId) throw new Error('A user id is required to bind the job payload.');
  return Buffer.from(PAYLOAD_AAD_PREFIX + userId, 'utf8');
}

function encryptionKey() {
  const value = process.env.NEFTIS_JOB_ENCRYPTION_KEY ?? '';
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error('NEFTIS_JOB_ENCRYPTION_KEY must be a 32-byte hex key.');
  return Buffer.from(value, 'hex');
}

export function encryptJobPayload(value: unknown, userId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(payloadAad(userId));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  const payload = Buffer.concat([encrypted, cipher.getAuthTag()]);
  return { iv: iv.toString('base64'), ciphertext: PAYLOAD_VERSION + payload.toString('base64') };
}

export function decryptJobPayload(ciphertext: string, iv: string, userId: string) {
  if (!ciphertext.startsWith(PAYLOAD_VERSION)) throw new Error('Unsupported encrypted job payload version.');
  const raw = Buffer.from(ciphertext.slice(PAYLOAD_VERSION.length), 'base64');
  if (raw.length < 17) throw new Error('Encrypted job payload is invalid.');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64'));
  decipher.setAAD(payloadAad(userId));
  decipher.setAuthTag(raw.subarray(raw.length - 16));
  const decoded = Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString('utf8');
  return JSON.parse(decoded) as Record<string, unknown>;
}
