import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { decryptJobPayload, encryptJobPayload } from '@/lib/jobs/crypto';

describe('job payload encryption', () => {
  const previous = process.env.NEFTIS_JOB_ENCRYPTION_KEY;
  beforeEach(() => { process.env.NEFTIS_JOB_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('hex'); });
  afterEach(() => {
    if (previous === undefined) delete process.env.NEFTIS_JOB_ENCRYPTION_KEY;
    else process.env.NEFTIS_JOB_ENCRYPTION_KEY = previous;
  });

  it('round-trips a versioned payload bound to its user', () => {
    const encrypted = encryptJobPayload({ messages: ['hi'] }, 'user-a');
    expect(encrypted.ciphertext.startsWith('nfj2:')).toBe(true);
    expect(decryptJobPayload(encrypted.ciphertext, encrypted.iv, 'user-a')).toEqual({ messages: ['hi'] });
  });

  it('rejects another user, tampered ciphertext, legacy and unversioned payloads', () => {
    const encrypted = encryptJobPayload({ messages: ['hi'] }, 'user-a');
    expect(() => decryptJobPayload(encrypted.ciphertext, encrypted.iv, 'user-b')).toThrow();
    const raw = Buffer.from(encrypted.ciphertext.slice(5), 'base64');
    raw[0] ^= 1;
    expect(() => decryptJobPayload('nfj2:' + raw.toString('base64'), encrypted.iv, 'user-a')).toThrow();
    expect(() => decryptJobPayload(encrypted.ciphertext.slice(5), encrypted.iv, 'user-a')).toThrow('version');
  });
});
