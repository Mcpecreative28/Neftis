import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { and, count, eq, inArray } from 'drizzle-orm';
import { db } from '../database';
import { mcpConnections, type McpConnection } from '../database/schema';
import { mcpConnect, type McpTool } from '../ai/mcp';
import { assertSafeUrl, safeFetch } from '../security/safe-fetch';

export type McpAuth = 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none';
type OAuthSecret = {
  kind: 'oauth2';
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  tokenEndpoint: string;
  clientId: string;
  resource?: string;
};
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
  return Buffer.from('neftis:mcp:' + KEY_VERSION + ':' + userId + ':' + connectionId, 'utf8');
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

function parseOAuthSecret(raw: string): OAuthSecret | null {
  try {
    const value = JSON.parse(raw) as Partial<OAuthSecret>;
    if (value.kind !== 'oauth2' || typeof value.accessToken !== 'string' ||
        typeof value.tokenEndpoint !== 'string' || typeof value.clientId !== 'string') return null;
    return value as OAuthSecret;
  } catch { return null; }
}

async function accessTokenFor(record: McpConnection): Promise<string> {
  const raw = decryptSecret(record);
  const bundle = parseOAuthSecret(raw);
  if (!bundle) return raw;
  if (!bundle.expiresAt || bundle.expiresAt > Date.now() + 45_000) return bundle.accessToken;
  if (!bundle.refreshToken) throw new Error('The connector authorization expired. Reconnect this service to continue.');
  assertSafeUrl(bundle.tokenEndpoint);
  const form = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: bundle.refreshToken,
    client_id: bundle.clientId,
    ...(bundle.resource ? { resource: bundle.resource } : {}),
  });
  const response = await safeFetch(bundle.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: form.toString(),
    timeoutMs: 15000,
    maxResponseBytes: 100_000,
  });
  const payload = await response.json().catch(() => null) as { access_token?: string; refresh_token?: string; expires_in?: number } | null;
  if (!response.ok || !payload || typeof payload.access_token !== 'string') {
    throw new Error('The connector authorization expired. Reconnect this service to continue.');
  }
  const next: OAuthSecret = {
    ...bundle,
    accessToken: payload.access_token,
    refreshToken: typeof payload.refresh_token === 'string' ? payload.refresh_token : bundle.refreshToken,
    expiresAt: typeof payload.expires_in === 'number' ? Date.now() + payload.expires_in * 1000 : undefined,
  };
  const encrypted = encryptSecret(record.userId, record.id, JSON.stringify(next));
  await db.update(mcpConnections).set({ ...encrypted, updatedAt: new Date() })
    .where(and(eq(mcpConnections.id, record.id), eq(mcpConnections.userId, record.userId)));
  return next.accessToken;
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
  userId: string; name: string; url: string; token: string; auth: McpAuth; catalogId?: string; secretValue?: string;
}) {
  const [usage] = await db.select({ total: count() }).from(mcpConnections).where(eq(mcpConnections.userId, input.userId));
  if (usage.total >= 6) throw new Error('MCP connection limit reached (6 per account).');
  const id = randomUUID();
  const secret = encryptSecret(input.userId, id, input.secretValue ?? input.token);
  const discovered = await mcpConnect(input.url, input.token, input.auth);
  const [record] = await db.insert(mcpConnections).values({
    id, userId: input.userId, name: input.name || discovered.name || new URL(input.url).hostname,
    url: input.url, auth: input.auth, catalogId: input.catalogId ?? null, ...secret, keyVersion: KEY_VERSION,
    // New connections start paused with no approved tools. The user must explicitly
    // enable the server and choose which tools the assistant may call.
    tools: discovered.tools, enabledTools: [], enabled: false,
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
  const resolved: { name: string; url: string; token: string; auth: McpAuth; tools: { name: string; description: string; schema: Record<string, unknown> }[] }[] = [];
  for (const item of requested) {
    if (!uuid.test(item.id)) continue;
    const record = byId.get(item.id);
    if (!record || !record.enabled) continue;
    const allowed = new Set(record.enabledTools);
    const requestedNames = new Set(item.tools);
    const tools = record.tools.filter((tool) => allowed.has(tool.name) && requestedNames.has(tool.name));
    if (!tools.length) continue;
    resolved.push({
      name: record.name, url: record.url, token: await accessTokenFor(record),
      auth: record.auth as McpAuth,
      tools: tools.map((tool) => ({ name: tool.name, description: tool.description, schema: tool.schema })),
    });
  }
  return resolved;
}

export async function refreshUserMcpConnection(userId: string, id: string) {
  const [record] = await db.select().from(mcpConnections).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).limit(1);
  if (!record) return null;
  const token = await accessTokenFor(record);
  const discovered = await mcpConnect(record.url, token, record.auth as McpAuth);
  const names = new Set(discovered.tools.map((tool) => tool.name));
  // Refresh only drops tools that disappeared. Newly discovered tools stay off
  // until the user approves them explicitly.
  const enabledTools = record.enabledTools.filter((name) => names.has(name));
  const [updated] = await db.update(mcpConnections).set({
    tools: discovered.tools, enabledTools, updatedAt: new Date(),
  }).where(and(eq(mcpConnections.id, id), eq(mcpConnections.userId, userId))).returning();
  return updated ? toSafeConnection(updated) : null;
}
