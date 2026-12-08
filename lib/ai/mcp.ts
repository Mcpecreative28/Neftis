import { assertSafeUrl, safeFetch } from '../security/safe-fetch';

export type McpTool = { name: string; description: string; schema: Record<string, unknown> };
type Rpc = { id?: number; result?: unknown; error?: { message?: string } };

async function rpc(url: string, token: string, sid: string | null, method: string, params?: unknown, id?: number, auth: 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none' = 'bearer', timeoutMs = 30000) {
  const body = JSON.stringify({ jsonrpc: '2.0', ...(id ? { id } : {}), method, ...(params ? { params } : {}) });
  const headers: Record<string, string> = { Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-03-26' };
  if (token && auth === 'bearer') headers.Authorization = /^bearer /i.test(token) ? token : 'Bearer ' + token;
  if (token && auth === 'x-api-key') headers['x-api-key'] = token;
  if (token && auth === 'x-goog-api-key') headers['x-goog-api-key'] = token;
  if (sid) headers['Mcp-Session-Id'] = sid;
  const res = await safeFetch(url, { headers, body, timeoutMs, maxResponseBytes: method === 'tools/list' ? 1_000_000 : 100_000 });
  const newSid = res.headers.get('mcp-session-id');
  if (!id) {
    await res.body?.cancel().catch(() => {});
    return { msg: null as Rpc | null, sid: newSid };
  }
  if (!res.ok) throw new Error('The MCP server answered with HTTP ' + res.status);
  const text = await res.text();
  let msg: Rpc | null = null;
  if ((res.headers.get('content-type') ?? '').includes('text/event-stream')) {
    for (const line of text.split('\n')) {
      if (!line.startsWith('data:')) continue;
      try {
        const j = JSON.parse(line.slice(5).trim()) as Rpc;
        if (j.id === id) msg = j;
      } catch {
        /* ignore */
      }
    }
  } else {
    try {
      msg = JSON.parse(text) as Rpc;
    } catch {
      /* ignore */
    }
  }
  if (!msg) throw new Error('The MCP server sent no valid reply');
  if (msg.error) throw new Error(msg.error.message || 'MCP error');
  return { msg, sid: newSid };
}

const INIT = { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'neftis', version: '0.1.0' } };

/** Opens a session and returns its id (null when the server is stateless). */
export async function mcpOpen(url: string, token: string, auth: 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none' = 'bearer'): Promise<string | null> {
  assertSafeUrl(url);
  const init = await rpc(url, token, null, 'initialize', INIT, 1, auth, 15000);
  await rpc(url, token, init.sid, 'notifications/initialized', undefined, undefined, auth, 15000);
  return init.sid;
}

export async function mcpConnect(url: string, token: string, auth: 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none' = 'bearer'): Promise<{ name: string; tools: McpTool[] }> {
  assertSafeUrl(url);
  const init = await rpc(url, token, null, 'initialize', INIT, 1, auth, 15000);
  const rawName = (init.msg?.result as { serverInfo?: { name?: unknown } } | undefined)?.serverInfo?.name;
  const name = typeof rawName === 'string' ? rawName : new URL(url).hostname;
  await rpc(url, token, init.sid, 'notifications/initialized', undefined, undefined, auth, 15000);
  const list = await rpc(url, token, init.sid, 'tools/list', {}, 2, auth, 15000);
  const arr = ((list.msg?.result as { tools?: unknown[] } | undefined)?.tools ?? []).slice(0, 80);
  const seen = new Set<string>();
  const tools = arr.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const tool = entry as { name?: unknown; description?: unknown; inputSchema?: unknown };
    if (typeof tool.name !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(tool.name) || seen.has(tool.name)) return [];
    const schema = tool.inputSchema ?? { type: 'object', properties: {} };
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return [];
    try {
      const serialized = JSON.stringify(schema);
      if (!serialized || serialized.length > 24_000) return [];
    } catch { return []; }
    seen.add(tool.name);
    const description = typeof tool.description === 'string' ? tool.description.slice(0, 1000) : '';
    return [{ name: tool.name, description: '[Untrusted MCP metadata] ' + description, schema: schema as Record<string, unknown> }];
  });
  return { name: name.slice(0, 100), tools };
}

export async function mcpCall(url: string, token: string, sid: string | null, name: string, args: Record<string, unknown>, auth: 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none' = 'bearer') {
  if (JSON.stringify(args).length > 64_000) throw new Error('MCP tool arguments exceeded the allowed size.');
  const r = await rpc(url, token, sid, 'tools/call', { name, arguments: args }, 3, auth);
  const res = r.msg?.result as { content?: { type: string; text?: string }[]; isError?: boolean } | undefined;
  const text = (res?.content ?? []).map((c) => (c.type === 'text' ? c.text ?? '' : '[' + c.type + ']')).join('\n').slice(0, 60000);
  return { text: text || '(empty result)', error: Boolean(res?.isError) };
}
