import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { and, count, eq, inArray } from 'drizzle-orm';
import { db } from '../database';
import { aiConnections, type AiConnection } from '../database/schema';

export type StoredModel = { id: string; ok: boolean | null; note: string; kind?: string; capabilities?: string[]; confidence?: 'provider' | 'name-based' | 'inferred' };
export type SafeAiConnection = {
  id: string; label: string; baseUrl: string; model: string; models: StoredModel[];
  on: boolean; state: 'new' | 'ok' | 'bad'; note: string; balance: string;
  empty: boolean; limits: string; skipUntil: number;
};
const KEY_VERSION = 'v1';

function key(): Buffer {
  const raw = (process.env.NEFTIS_CREDENTIAL_ENCRYPTION_KEY || process.env.AI_CREDENTIALS_ENCRYPTION_KEY)?.trim();
  if (!raw) throw new Error('Credential vault is not configured. Set NEFTIS_CREDENTIAL_ENCRYPTION_KEY on the server.');
  const value = /^[a-f0-9]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
  if (value.length !== 32) throw new Error('NEFTIS_CREDENTIAL_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  return value;
}
export function assertCredentialVaultConfigured(): void {
  key();
}
function aad(userId: string, id: string) { return Buffer.from(`neftis:ai:${KEY_VERSION}:${userId}:${id}`); }
function encrypt(userId: string, id: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(aad(userId, id));
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return { secretCiphertext: encrypted.toString('base64'), secretIv: iv.toString('base64'), secretTag: cipher.getAuthTag().toString('base64') };
}
function decrypt(record: AiConnection) {
  if (record.keyVersion !== KEY_VERSION) throw new Error('Unsupported AI credential key version.');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(record.secretIv, 'base64'));
  decipher.setAAD(aad(record.userId, record.id));
  decipher.setAuthTag(Buffer.from(record.secretTag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(record.secretCiphertext, 'base64')), decipher.final()]).toString('utf8');
}
function safe(record: AiConnection): SafeAiConnection {
  return {
    id: record.id, label: record.label, baseUrl: record.baseUrl, model: record.selectedModel,
    models: record.models, on: record.enabled, state: record.state as SafeAiConnection['state'],
    note: record.note, balance: record.balance, empty: record.empty, limits: record.limits, skipUntil: 0,
  };
}

export async function listUserAiConnections(userId: string) {
  const rows = await db.select().from(aiConnections).where(eq(aiConnections.userId, userId));
  return rows.map(safe);
}

export async function createUserAiConnection(input: {
  userId: string; label: string; baseUrl: string; key: string; model: string;
  models: StoredModel[]; state: string; note: string; balance: string; empty: boolean;
}) {
  const [usage] = await db.select({ total: count() }).from(aiConnections).where(eq(aiConnections.userId, input.userId));
  if (usage.total >= 8) throw new Error('AI provider connection limit reached (8 per account).');
  const id = randomUUID();
  const secret = encrypt(input.userId, id, input.key);
  const [record] = await db.insert(aiConnections).values({
    id, userId: input.userId, label: input.label, baseUrl: input.baseUrl,
    selectedModel: input.model, models: input.models, ...secret, keyVersion: KEY_VERSION,
    enabled: true, state: input.state, note: input.note, balance: input.balance,
    empty: input.empty, limits: '',
  }).returning();
  return safe(record);
}

export async function getUserAiConnection(userId: string, id: string) {
  const [record] = await db.select().from(aiConnections).where(and(eq(aiConnections.userId, userId), eq(aiConnections.id, id))).limit(1);
  if (!record) return null;
  return { connection: safe(record), key: decrypt(record), record };
}

export async function updateUserAiConnection(userId: string, id: string, patch: {
  label?: string; model?: string; enabled?: boolean; models?: StoredModel[]; baseUrl?: string;
  state?: string; note?: string; balance?: string; empty?: boolean;
}) {
  const [record] = await db.select().from(aiConnections).where(and(eq(aiConnections.userId, userId), eq(aiConnections.id, id))).limit(1);
  if (!record) return null;
  const availableModels = patch.models ?? record.models;
  const selectedModel = patch.model && availableModels.some((model) => model.id === patch.model && model.ok === true)
    ? patch.model
    : availableModels.some((model) => model.id === record.selectedModel && model.ok === true)
      ? record.selectedModel
      : availableModels.find((model) => model.ok === true)?.id ?? record.selectedModel;
  const [updated] = await db.update(aiConnections).set({
    ...(patch.label !== undefined ? { label: patch.label.slice(0, 80) } : {}),
    ...(patch.baseUrl !== undefined ? { baseUrl: patch.baseUrl.slice(0, 300) } : {}),
    ...(patch.model !== undefined ? { selectedModel } : {}),
    ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
    ...(patch.models !== undefined ? { models: patch.models } : {}),
    ...(patch.state !== undefined ? { state: patch.state } : {}),
    ...(patch.note !== undefined ? { note: patch.note.slice(0, 240) } : {}),
    ...(patch.balance !== undefined ? { balance: patch.balance.slice(0, 120) } : {}),
    ...(patch.empty !== undefined ? { empty: patch.empty } : {}),
    updatedAt: new Date(),
  }).where(and(eq(aiConnections.userId, userId), eq(aiConnections.id, id))).returning();
  return updated ? safe(updated) : null;
}

export async function deleteUserAiConnection(userId: string, id: string) {
  const rows = await db.delete(aiConnections).where(and(eq(aiConnections.userId, userId), eq(aiConnections.id, id))).returning({ id: aiConnections.id });
  return rows.length > 0;
}

export async function resolveAiConnectionsForChat(userId: string, requested: { id: string; model: string }[]) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const ids = [...new Set(requested.map((item) => item.id).filter((id) => uuid.test(id)))].slice(0, 8);
  if (!ids.length) return [];
  const rows = await db.select().from(aiConnections).where(and(eq(aiConnections.userId, userId), inArray(aiConnections.id, ids)));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return requested.filter((item) => uuid.test(item.id)).flatMap((item) => {
    const record = byId.get(item.id);
    if (!record || !record.enabled || !record.models.some((model) => model.id === item.model && model.ok === true)) return [];
    return [{ id: record.id, label: record.label, baseUrl: record.baseUrl, key: decrypt(record), model: item.model }];
  });
}

/**
 * Resolves one enabled connection for non-chat generation. The model id is
 * validated by the caller; credentials never leave the server.
 */
export async function resolveAiConnectionForGeneration(userId: string, id: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(id)) return null;
  const [record] = await db.select().from(aiConnections).where(and(eq(aiConnections.userId, userId), eq(aiConnections.id, id))).limit(1);
  if (!record || !record.enabled) return null;
  return { id: record.id, label: record.label, baseUrl: record.baseUrl, key: decrypt(record), models: record.models };
}
