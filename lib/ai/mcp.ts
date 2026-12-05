import { assertSafeUrl, safeFetch } from "../security/safe-fetch";

export type McpTool = { name: string; description: string; schema: Record<string, unknown> };

type Rpc = { id?: number; result?: unknown; error?: { message?: string } };

// Minimal Streamable HTTP client: one JSON-RPC request per call, reply is JSON or a short event stream.
async function rpc(url: string, token: string, sid: string | null, method: string, params?: unknown, id?: number) {
  const body = JSON.stringify({ jsonrpc: "2.0", ...(id ? { id } : {}), method, ...(params !== undefined ? { params } : {}) });
  const headers: Record<string, string> = { Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-03-26" };
  if (token) headers.Authorization = /^bearer /i.test(token) ? token : "Bearer " + token;
  if (sid) headers["Mcp-Session-Id"] = sid;
  const res = await safeFetch(url, { headers, body, timeoutMs: 30000 });
  const newSid = res.headers.get("mcp-session-id");
  if (!id) {
    await res.text().catch(() => "");
    return { msg: null as Rpc | null, sid: newSid };
  }
  if (!res.ok) throw new Error("The server answered " + res.status + (res.status === 401 ? " (token rejected)" : ""));
  const text = await res.text();
  let msg: Rpc | null = null;
  if ((res.headers.get("content-type") ?? "").includes("text/event-stream")) {
    for (const line of text.split("\n")) {
      if (!line.startsWith("data:")) continue;
      try {
        const j = JSON.parse(line.slice(5).trim()) as Rpc;
        if (j.id === id) msg = j;
      } catch {
        /* ignore */
      }
    }
  } else {
    try { msg = JSON.parse(text) as Rpc; } catch { /* handled below */ }
  }
  if (!msg) throw new Error("The server sent no valid reply");
  if (msg.error) throw new Error(msg.error.message || "The server returned an error");
  return { msg, sid: newSid };
}

const INIT = { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "neftis", version: "0.1.0" } };

/** Opens a session and returns its id (null when the server is stateless). */
export async function mcpOpen(url: string, token: string): Promise<string | null> {
  assertSafeUrl(url);
  const init = await rpc(url, token, null, "initialize", INIT, 1);
  await rpc(url, token, init.sid, "notifications/initialized");
  return init.sid;
}

export async function mcpConnect(url: string, token: string): Promise<{ name: string; tools: McpTool[] }> {
  assertSafeUrl(url);
  const init = await rpc(url, token, null, "initialize", INIT, 1);
  const name = (init.msg?.result as { serverInfo?: { name?: string } } | undefined)?.serverInfo?.name ?? "";
  await rpc(url, token, init.sid, "notifications/initialized");
  const list = await rpc(url, token, init.sid, "tools/list", {}, 2);
  const arr = (list.msg?.result as { tools?: { name: string; description?: string; inputSchema?: Record<string, unknown> }[] } | undefined)?.tools ?? [];
  return {
    name,
    tools: arr.map((t) => ({ name: t.name, description: (t.description ?? "").slice(0, 1000), schema: t.inputSchema ?? { type: "object", properties: {} } })),
  };
}

export async function mcpCall(url: string, token: string, sid: string | null, name: string, args: Record<string, unknown>) {
  const r = await rpc(url, token, sid, "tools/call", { name, arguments: args }, 3);
  const res = r.msg?.result as { content?: { type: string; text?: string }[]; isError?: boolean } | undefined;
  const text = (res?.content ?? []).map((c) => (c.type === "text" ? c.text ?? "" : "[" + c.type + "]")).join("\n").slice(0, 60000);
  return { text: text || "(empty result)", error: Boolean(res?.isError) };
}
