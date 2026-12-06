import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth/require-user';
import { assertSafeUrl, safeFetch } from '../../../lib/security/safe-fetch';
import { appendTurn, buildHistory, buildRequest, errorOf, LEVELS, limitInfo, readRound, RouteError, type Emit, type F, type Level, type Msg, type Route, type Tool } from '../../../lib/ai/engine';
import { hostKind } from '../../../lib/ai/meta';
import { mcpCall, mcpOpen } from '../../../lib/ai/mcp';

export const runtime = 'nodejs';
export const maxDuration = 60;

const REQUEST_BUDGET_MS = 52_000;
const REQUEST_TIMEOUT_MESSAGE = 'This response exceeded the current server execution window. Retry with a shorter task or split the work into smaller steps.';

type McpIn = { name: string; url: string; token: string; tools: Tool[] };
type Opts = { messages: Msg[]; system: string; level: Level; maxOut: number; mcp: McpIn[]; tools: Tool[]; toolMap: Map<string, { s: number; name: string }> };

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
const MODEL = /^[A-Za-z0-9._:\/@+-]{1,120}$/;
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

function parseFile(f: unknown): F | null {
  const o = f as { kind?: unknown; name?: unknown; mime?: unknown; data?: unknown } | null;
  if (!o || typeof o.data !== 'string' || !o.data) return null;
  const name = clip(o.name ?? 'file', 120) || 'file';
  if (o.kind === 'text') return { kind: 'text', name, mime: 'text/plain', data: o.data };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(o.data)) return null;
  if (o.kind === 'image' && /^image\/(jpeg|png|webp|gif)$/.test(String(o.mime))) return { kind: 'image', name, mime: String(o.mime), data: o.data };
  if (o.kind === 'pdf') return { kind: 'pdf', name, mime: 'application/pdf', data: o.data };
  return null;
}

async function runRoute(r: Route, o: Opts, emit: Emit, signal: AbortSignal): Promise<{ inTok: number; outTok: number }> {
  let started = false;
  const em: Emit = (e) => {
    if (e.t === 'text' || e.t === 'think' || e.t === 'tool' || e.t === 'toolprep') started = true;
    emit(e);
  };
  try {
    const kind = hostKind(r.baseUrl);
    if (kind === 'openai' && o.messages.some((m) => m.files.some((f) => f.kind === 'pdf'))) {
      throw new RouteError('PDF files need an Anthropic or Gemini connection', 400, false);
    }
    const tools = kind === 'gemini' ? [] : o.tools;
    if (kind === 'gemini' && o.tools.length) emit({ t: 'note', m: 'Tools are not available on Gemini connections yet' });
    const history = buildHistory(kind, o.messages);
    let inTok = 0;
    let outTok = 0;
    const sessions = new Map<number, string | null>();
    for (let round = 0; round < 8; round++) {
      const req = buildRequest(kind, r, { system: o.system, history, tools, level: o.level, maxOut: o.maxOut });
      const t0 = Date.now();
      const res = await safeFetch(req.url, { headers: req.headers, body: req.body, signal, timeoutMs: 280000 });
      if (!res.ok || !res.body) throw new RouteError(await errorOf(res), res.status, started);
      if (round === 0) em({ t: 'connected', ms: Date.now() - t0, status: res.status, limits: limitInfo(res.headers) });
      const rd = await readRound(kind, res.body, em);
      inTok += rd.inTok ?? 0;
      outTok += rd.outTok ?? 0;
      if (!tools.length || rd.calls.length === 0) return { inTok, outTok };

      const results: { id: string; name: string; text: string; error: boolean }[] = [];
      for (const c of rd.calls) {
        const map = o.toolMap.get(c.name);
        const label = map ? o.mcp[map.s].name + ' / ' + map.name : c.name;
        em({ t: 'tool', id: c.id, state: 'run', name: label, args: c.args.slice(0, 400) });
        const t1 = Date.now();
        try {
          if (!map) throw new Error('Unknown tool');
          const m = o.mcp[map.s];
          if (!sessions.has(map.s)) sessions.set(map.s, await mcpOpen(m.url, m.token));
          let args: Record<string, unknown> = {};
          try {
            args = c.args ? (JSON.parse(c.args) as Record<string, unknown>) : {};
          } catch {
            /* keep empty */
          }
          const out = await mcpCall(m.url, m.token, sessions.get(map.s) ?? null, map.name, args);
          em({ t: 'tool', id: c.id, state: out.error ? 'err' : 'done', name: label, out: out.text.slice(0, 1500), ms: Date.now() - t1 });
          results.push({ id: c.id, name: c.name, text: out.text, error: out.error });
        } catch (e) {
          const msg = e instanceof Error ? e.message : 'Tool failed';
          em({ t: 'tool', id: c.id, state: 'err', name: label, out: msg, ms: Date.now() - t1 });
          results.push({ id: c.id, name: c.name, text: msg, error: true });
        }
      }
      appendTurn(kind, history, rd, results);
    }
    return { inTok, outTok };
  } catch (e) {
    if (e instanceof RouteError) throw new RouteError(e.message, e.status, started || e.started);
    throw new RouteError(e instanceof Error ? e.message : 'Request failed', 0, started);
  }
}

export async function POST(req: Request) {
  const unauthorized = await requireUser();
  if (unauthorized) return unauthorized;

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail('Invalid request');

  const routes: Route[] = [];
  for (const x of Array.isArray(b.routes) ? b.routes.slice(0, 8) : []) {
    const o = x as Record<string, unknown>;
    const r: Route = { id: clip(o.id, 60), label: clip(o.label, 60), baseUrl: clip(o.baseUrl, 300).trim(), key: clip(o.key, 500).trim(), model: clip(o.model, 120).trim() };
    if (r.key.length < 8 || !MODEL.test(r.model)) continue;
    try {
      assertSafeUrl(r.baseUrl);
    } catch {
      continue;
    }
    routes.push(r);
  }
  if (routes.length === 0) return fail('No usable connection');

  const level: Level = LEVELS.includes(String(b.thinking)) ? (b.thinking as Level) : 'off';
  const maxOut = Math.max(0, Math.min(200000, Math.floor(Number(b.maxOut) || 0)));
  const system = clip(b.system, 200000);

  const messages: Msg[] = [];
  let fileChars = 0;
  for (const m of Array.isArray(b.messages) ? b.messages.slice(-200) : []) {
    const o = m as { role?: unknown; content?: unknown; files?: unknown };
    const files: F[] = [];
    for (const f of Array.isArray(o.files) ? o.files.slice(0, 16) : []) {
      const p = parseFile(f);
      if (p) {
        fileChars += p.data.length;
        files.push(p);
      }
    }
    if ((o.role === 'user' || o.role === 'assistant') && typeof o.content === 'string' && o.content) {
      messages.push({ role: o.role, content: o.content.slice(0, 400000), files });
    }
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') return fail('No message to send');
  if (fileChars > 4_400_000) return fail('Attachments are too large for one request', 413);

  const mcp: McpIn[] = [];
  for (const x of Array.isArray(b.mcp) ? b.mcp.slice(0, 6) : []) {
    const o = x as Record<string, unknown>;
    const url = clip(o.url, 400).trim();
    try {
      assertSafeUrl(url);
    } catch {
      continue;
    }
    const tools: Tool[] = [];
    for (const t of Array.isArray(o.tools) ? o.tools.slice(0, 80) : []) {
      const to = t as Record<string, unknown>;
      const name = clip(to.name, 100);
      if (!name) continue;
      const schema = { ...((to.schema && typeof to.schema === 'object' ? to.schema : { type: 'object', properties: {} }) as Record<string, unknown>) };
      delete schema.$schema;
      tools.push({ name, description: clip(to.description, 1000), schema });
    }
    mcp.push({ name: clip(o.name, 60) || 'server', url, token: clip(o.token, 800).trim(), tools });
  }
  const toolMap = new Map<string, { s: number; name: string }>();
  const tools: Tool[] = [];
  mcp.forEach((m, s) =>
    m.tools.forEach((t) => {
      const n = ('m' + s + '_' + t.name).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
      toolMap.set(n, { s, name: t.name });
      tools.push({ name: n, description: '[' + m.name + '] ' + t.description, schema: t.schema });
    }),
  );

  const opts: Opts = { messages, system, level, maxOut, mcp, tools, toolMap };
  const enc = new TextEncoder();
  const ac = new AbortController();
  let timedOut = false;
  const deadline = setTimeout(() => {
    timedOut = true;
    ac.abort();
  }, REQUEST_BUDGET_MS);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit: Emit = (e) => {
        try {
          controller.enqueue(enc.encode(JSON.stringify(e) + '\n'));
        } catch {
          /* client left */
        }
      };
      const t0 = Date.now();
      emit({ t: 'prep', tools: tools.length });
      let why = '';
      let reported = false;
      for (let i = 0; i < routes.length && !ac.signal.aborted; i++) {
        const r = routes[i];
        emit({ t: 'route', id: r.id, label: r.label, model: r.model, fallback: i > 0, why });
        try {
          const u = await runRoute(r, opts, emit, ac.signal);
          emit({ t: 'done', ms: Date.now() - t0, via: r.label + ' / ' + r.model, in: u.inTok, out: u.outTok });
          clearTimeout(deadline);
          try {
            controller.close();
          } catch {
            /* already closed */
          }
          return;
        } catch (e) {
          const f = e as RouteError;
          why = f.message;
          emit({ t: 'fail', id: r.id, status: f.status, m: f.message });
          if (f.started) {
            emit({ t: 'error', m: timedOut ? REQUEST_TIMEOUT_MESSAGE : f.message });
            reported = true;
            break;
          }
        }
      }
      if (!reported && (!ac.signal.aborted || timedOut)) emit({ t: 'error', m: timedOut ? REQUEST_TIMEOUT_MESSAGE : why || 'No connection available' });
      clearTimeout(deadline);
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
    cancel() {
      clearTimeout(deadline);
      ac.abort();
    },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  });
}
