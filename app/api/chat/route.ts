import { NextResponse } from "next/server";
import { assertSafeUrl } from "../../../lib/security/safe-fetch";
import { mcpCall, mcpOpen } from "../../../lib/ai/mcp";
import { safeFetch } from "../../../lib/security/safe-fetch";
import { appendTurn, buildHistory, buildRequest, errorOf, limitInfo, readRound, RouteError } from "../../../lib/ai/engine";
import type { Emit, F, Level, Msg, Route, Tool, ToolResult } from "../../../lib/ai/engine";
import { hostKind } from "../../../lib/ai/meta";

export const runtime = "nodejs";
export const maxDuration = 60;

type McpIn = { name: string; url: string; token: string; tools: Tool[] };

const LEVELS: readonly string[] = ["off", "low", "medium", "high", "max"];
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function parseFile(f: unknown): F | null {
  const o = f as { kind?: unknown; name?: unknown; mime?: unknown; data?: unknown } | null;
  if (!o || typeof o.data !== "string" || !o.data) return null;
  const name = String(o.name ?? "file").slice(0, 120);
  if (o.kind === "text") return { kind: "text", name, mime: "text/plain", data: o.data };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(o.data)) return null;
  if (o.kind === "image" && /^image\/(jpeg|png|webp|gif)$/.test(String(o.mime))) return { kind: "image", name, mime: String(o.mime), data: o.data };
  if (o.kind === "pdf") return { kind: "pdf", name, mime: "application/pdf", data: o.data };
  return null;
}

const schemaOf = (v: unknown): Record<string, unknown> => {
  const s = v && typeof v === "object" && !Array.isArray(v) ? { ...(v as Record<string, unknown>) } : {};
  delete s.$schema;
  return s.type === "object" ? s : { type: "object", properties: {} };
};

type Ctx = {
  system: string;
  level: Level;
  maxOut: number;
  messages: Msg[];
  tools: Tool[];
  toolMap: Map<string, { s: number; name: string }>;
  mcp: McpIn[];
};

async function runRoute(r: Route, o: Ctx, emit: Emit, signal: AbortSignal): Promise<{ inTok: number; outTok: number }> {
  let started = false;
  const em: Emit = (e) => {
    if (e.t === "text" || e.t === "think" || e.t === "tool" || e.t === "toolprep") started = true;
    emit(e);
  };
  try {
    const kind = hostKind(r.baseUrl);
    if (kind === "openai" && o.messages.some((m) => m.files.some((f) => f.kind === "pdf"))) {
      throw new RouteError("PDF files need an Anthropic or Gemini connection", 400, false);
    }
    const tools = kind === "gemini" ? [] : o.tools;
    const history = buildHistory(kind, o.messages);
    const sessions = new Map<number, string | null>();
    let inTok = 0;
    let outTok = 0;
    for (let round = 0; round < 8; round++) {
      const req = buildRequest(kind, r, { system: o.system, history, tools, level: o.level, maxOut: o.maxOut });
      const t = Date.now();
      const res = await safeFetch(req.url, { headers: req.headers, body: req.body, signal, timeoutMs: 280000 });
      if (!res.ok || !res.body) throw new RouteError(await errorOf(res), res.status, started);
      if (round === 0) em({ t: "connected", ms: Date.now() - t, status: res.status, limits: limitInfo(res.headers) });
      const rd = await readRound(kind, res.body, em);
      inTok += rd.inTok;
      outTok += rd.outTok;
      if (!tools.length || rd.calls.length === 0) return { inTok, outTok };

      const results: ToolResult[] = [];
      for (const c of rd.calls) {
        const map = o.toolMap.get(c.name);
        const label = map ? o.mcp[map.s].name + " / " + map.name : c.name;
        em({ t: "tool", id: c.id, state: "run", name: label, args: c.args.slice(0, 400) });
        const t1 = Date.now();
        try {
          if (!map) throw new Error("Unknown tool");
          const m = o.mcp[map.s];
          if (!sessions.has(map.s)) sessions.set(map.s, await mcpOpen(m.url, m.token));
          let args: Record<string, unknown> = {};
          try { args = c.args ? (JSON.parse(c.args) as Record<string, unknown>) : {}; } catch { /* empty args */ }
          const out = await mcpCall(m.url, m.token, sessions.get(map.s) ?? null, map.name, args);
          em({ t: "tool", id: c.id, state: out.error ? "err" : "done", name: label, out: out.text.slice(0, 1500), ms: Date.now() - t1 });
          results.push({ id: c.id, name: c.name, text: out.text, error: out.error });
        } catch (e) {
          const msg = e instanceof Error ? e.message : "The tool failed";
          em({ t: "tool", id: c.id, state: "err", name: label, out: msg, ms: Date.now() - t1 });
          results.push({ id: c.id, name: c.name, text: msg, error: true });
        }
      }
      appendTurn(kind, history, rd, results);
    }
    return { inTok, outTok };
  } catch (e) {
    if (e instanceof RouteError) throw new RouteError(e.message, e.status, started || e.started);
    throw new RouteError(e instanceof Error ? e.message : "Request failed", 0, started);
  }
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail("Invalid request");

  const routes: Route[] = [];
  for (const x of Array.isArray(b.routes) ? b.routes.slice(0, 8) : []) {
    const o = x as Record<string, unknown>;
    const r: Route = { id: clip(o.id, 60), label: clip(o.label, 60), baseUrl: clip(o.baseUrl, 300).trim(), key: clip(o.key, 500).trim(), model: clip(o.model, 120).trim() };
    if (r.key.length < 8 || !/^[A-Za-z0-9._:\/@+-]{1,120}$/.test(r.model)) continue;
    try { assertSafeUrl(r.baseUrl); } catch { continue; }
    routes.push(r);
  }
  if (routes.length === 0) return fail("No usable connection. Check the base URL, key and model.");

  const messages: Msg[] = [];
  let fileChars = 0;
  for (const m of Array.isArray(b.messages) ? b.messages.slice(-200) : []) {
    const o = m as { role?: unknown; content?: unknown; files?: unknown };
    const files: F[] = [];
    for (const f of Array.isArray(o.files) ? o.files.slice(0, 12) : []) {
      const p = parseFile(f);
      if (p) { fileChars += p.data.length; files.push(p); }
    }
    if ((o.role === "user" || o.role === "assistant") && typeof o.content === "string" && o.content) {
      messages.push({ role: o.role, content: o.content.slice(0, 400000), files });
    }
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return fail("No message to send");
  if (fileChars > 4_300_000) return fail("Attachments are too large for one request", 413);

  const mcp: McpIn[] = [];
  for (const x of Array.isArray(b.mcp) ? b.mcp.slice(0, 6) : []) {
    const o = x as { name?: unknown; url?: unknown; token?: unknown; tools?: unknown };
    const url = clip(o.url, 400).trim();
    try { assertSafeUrl(url); } catch { continue; }
    const tools: Tool[] = [];
    for (const t of Array.isArray(o.tools) ? o.tools.slice(0, 60) : []) {
      const tt = t as { name?: unknown; description?: unknown; schema?: unknown };
      if (typeof tt.name === "string" && tt.name) tools.push({ name: tt.name.slice(0, 100), description: clip(tt.description, 1000), schema: schemaOf(tt.schema) });
    }
    if (tools.length) mcp.push({ name: clip(o.name, 60) || "server", url, token: clip(o.token, 800), tools });
  }
  const toolMap = new Map<string, { s: number; name: string }>();
  const tools: Tool[] = [];
  mcp.forEach((m, s) => m.tools.forEach((t) => {
    const n = ("m" + s + "_" + t.name).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
    toolMap.set(n, { s, name: t.name });
    tools.push({ name: n, description: "[" + m.name + "] " + t.description, schema: t.schema });
  }));

  const ctx: Ctx = {
    system: clip(b.system, 100000),
    level: LEVELS.includes(String(b.thinking)) ? (b.thinking as Level) : "off",
    maxOut: Math.max(0, Math.min(200000, Math.floor(Number(b.maxOut) || 0))),
    messages,
    tools,
    toolMap,
    mcp,
  };

  const enc = new TextEncoder();
  const ac = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit: Emit = (e) => {
        try { controller.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { /* the client left */ }
      };
      const t0 = Date.now();
      emit({ t: "prep", tools: tools.length });
      let why = "";
      let errored = false;
      for (let i = 0; i < routes.length && !ac.signal.aborted; i++) {
        const r = routes[i];
        emit({ t: "route", id: r.id, label: r.label, model: r.model, fallback: i > 0, why });
        try {
          const u = await runRoute(r, ctx, emit, ac.signal);
          emit({ t: "done", ms: Date.now() - t0, via: r.label + " / " + r.model, in: u.inTok, out: u.outTok });
          try { controller.close(); } catch { /* already closed */ }
          return;
        } catch (e) {
          const f = e as RouteError;
          why = f.message;
          emit({ t: "fail", id: r.id, status: f.status, m: f.message });
          if (f.started) { emit({ t: "error", m: f.message }); errored = true; break; }
        }
      }
      if (!errored && !ac.signal.aborted) emit({ t: "error", m: why || "No connection available" });
      try { controller.close(); } catch { /* already closed */ }
    },
    cancel() {
      ac.abort();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
