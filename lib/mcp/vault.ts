import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { and, count, eq, inArray } from 'drizzle-orm';
import { db } from '../database';
import { mcpConnections, type McpConnection } from '../database/schema';
import { mcpConnect, type McpTool } from '../ai/mcp';

export type McpAuth = 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none';
const KEY_VERSION = 'v1';

function encryptionKey(): Buffer {
  const raw = (process.env.NEFTIS_CREDENTIAL_ENCRYPTION_KEY || process.env.AI_CREDENTIALS_ENCRYPTION_KEY)?.trim();
  if (!raw) throw new Error('MCP credential vault is not configured. Set NEFTIS_CREDENTIAL_ENCRYPTION_KEY in the server environment.');
  let key: Buffer;
  if (/^[a-f0-9]{64}$/i.test(raw)) key = Buffer.from(raw, 'hex');
  else {
    try { key = Buffer.from(raw, 'base64'); } catch { throw new Error('Credential encryption key is invalid.'); }
  }
  if (key.length !== 32) throw new Error('NEFTIS_CREDENTIAL_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  return key;
}

function aad(userId: string, connectionId: string) {
  return Buffer.from(`neftis:mcp:${KEY_VERSION}:${userId}:${connectionId}`, 'utf8');
}

function encryptSecret(userId: string, connectionId: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(aad(userId, connectionId));
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return { secretCiphertext: ciphertext.toString('base64'), secretIv: iv.toString('base64'), secretTag: cipher.getAuthTag().toString('base64') };
}

function decryptSecret(record: McpConnection): string {
  if (record.keyVersion !== KEY_VERSION) throw new Error('Unsupported credential encryption key version.');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(record.secretIv, 'base64'));
  decipher.setAAD(aad(record.userId, record.id));
  decipher.setAuthTag(Buffer.from(record.secretTag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(record.secretCiphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

export type SafeMcpConnection = {
  id: string; name: string; url: string; auth: McpAuth; on: boolean;
  tools: (McpTool & { enabled: boolean })[]; catalogId?: string;
};

export function toSafeConnection(record: McpConnection): SafeMcpConnection {
  const enabled = new Set(record.enabledTools);
  return {
    id: record.id, name: record.name, url: record.url, auth: record.auth as McpAuth,
    on: record.enabled, tools: record.tools.map((tool) => ({ ...tool, enabled: enabled.has(tool.name) })), catalogId: record.catalogId ?? undefined,
  };
}

export async function listUserMcpConnections(userId: string): Promise<SafeMcpConnection[]> {
  const rows = await db.select().from(mcpConnections).where(eq(mcpConnections.userId, userId));
  return rows.map(toSafeConnection);
}

export async function createUserMcpConnection(input: {
  userId: string; name: string; url: string; token: string; auth: McpAuth; catalogId?: string;
}) {
  const [usage] = await db.select({ total: count() }).from(mcpConnections).where(eq(mcpConnections.userId, input.userId));
  if (usage.total >= 6) throw new Error('MCP connection limit reached (6 per account).');
  const id = randomUUID();
  const secret = encryptSecret(input.userId, id, input.token);
  const discovered = await mcpConnect(input.url, input.token, input.auth);
  const [record] = await db.insert(mcpConnections).values({
    id, userId: input.userId, name: input.name || discovered.name || new URL(input.url).hostname,
    url: input.url, auth: input.auth, catalogId: input.catalogId ?? null, ...secret, keyVersion: KEY_VERSION,
    tools: discovered.tools, enabledTools: discovered.tools.map((tool) => tool.name), enabled: true,
  }).returning();
  return toSafeConnection(record);
}

export async function updateUserMcpConnection(userId: string, id: string, patch: { enabled?: boolean; enabledTools?: string[] }) {
  const [record] = await db.select().from(mcpConnections).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).limit(1);
  if (!record) return null;
  const enabledTools = patch.enabledTools
    ? patch.enabledTools.filter((name) => record.tools.some((tool) => tool.name === name))
    : record.enabledTools;
  const [updated] = await db.update(mcpConnections).set({
    ...(typeof patch.enabled === 'boolean' ? { enabled: patch.enabled } : {}),
    ...(patch.enabledTools ? { enabledTools } : {}),
    updatedAt: new Date(),
  }).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).returning();
  return updated ? toSafeConnection(updated) : null;
}

export async function deleteUserMcpConnection(userId: string, id: string) {
  const deleted = await db.delete(mcpConnections).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).returning({ id: mcpConnections.id });
  return deleted.length > 0;
}

export async function resolveMcpConnectionsForChat(userId: string, requested: { id: string; tools: string[] }[]) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const ids = [...new Set(requested.map((item) => item.id).filter((id) => uuid.test(id)))].slice(0, 6);
  if (!ids.length) return [];
  const rows = await db.select().from(mcpConnections).where(and(eq(mcpConnections.userId, userId), inArray(mcpConnections.id, ids)));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return requested.filter((item) => uuid.test(item.id)).flatMap((item) => {
    const record = byId.get(item.id);
    if (!record || !record.enabled) return [];
    const allowed = new Set(record.enabledTools);
    const requestedNames = new Set(item.tools);
    const tools = record.tools.filter((tool) => allowed.has(tool.name) && requestedNames.has(tool.name));
    if (!tools.length) return [];
    return [{
      name: record.name, url: record.url, token: decryptSecret(record),
      auth: record.auth as McpAuth,
      tools: tools.map((tool) => ({ name: tool.name, description: tool.description, schema: tool.schema })),
    }];
  });
}


export async function refreshUserMcpConnection(userId: string, id: string) {
  const [record] = await db.select().from(mcpConnections).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).limit(1);
  if (!record) return null;
  const token = decryptSecret(record);
  const discovered = await mcpConnect(record.url, token, record.auth as McpAuth);
  const names = new Set(discovered.tools.map((tool) => tool.name));
  const enabledTools = record.enabledTools.filter((name) => names.has(name));
  for (const tool of discovered.tools) if (!record.enabledTools.includes(tool.name)) enabledTools.push(tool.name);
  const [updated] = await db.update(mcpConnections).set({
    tools: discovered.tools, enabledTools, updatedAt: new Date(),
  }).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).returning();
  return updated ? toSafeConnection(updated) : null;
}
