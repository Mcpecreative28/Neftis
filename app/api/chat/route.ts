import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth/require-user';
import { assertSafeUrl } from '../../../lib/security/safe-fetch';
import { appendTurn, buildHistory, buildRequest, errorOf, LEVELS, limitInfo, readRound, RouteError, type Emit, type F, type Level, type Msg, type Route, type Tool } from '../../../lib/ai/engine';
import { runRoute, type McpIn, type Opts } from '../../../lib/ai/runner';
import { getBuiltinPluginTools } from '../../../lib/ai/plugins';

export const runtime = 'nodejs';
export const maxDuration = 60;

const REQUEST_BUDGET_MS = 52_000;
const REQUEST_TIMEOUT_MESSAGE = 'This response exceeded the current server execution window. Retry with a shorter task or split the work into smaller steps.';

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
const MODEL = /^[A-Za-z0-9._:\/@+-]{1,120}$/;
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

function parseFile(f: unknown): F | null {
  const o = f as { kind?: unknown; name?: unknown; mime?: unknown; data?: unknown } | null;
  if (!o || typeof o.data !== 'string' || !o.data) return null;
  const name = clip(o.name ?? 'file', 120) || 'file';
  if (o.kind === 'text') return { kind: 'text', name, mime: 'text/plain', data: o.data };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(o.data)) return null;
  if (o.kind === 'image' && new RegExp('^image/(jpeg|png|webp|gif)$').test(String(o.mime))) return { kind: 'image', name, mime: String(o.mime), data: o.data };
  if (o.kind === 'pdf') return { kind: 'pdf', name, mime: 'application/pdf', data: o.data };
  return null;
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

  const level: Level = LEVELS.includes(String(b.thinking)) ? (b.thinking as Level) : 'auto';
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
    mcp.push({ name: clip(o.name, 60) || 'server', url, token: clip(o.token, 800).trim(), auth: o.auth === 'x-api-key' || o.auth === 'x-goog-api-key' || o.auth === 'none' ? o.auth : 'bearer', tools });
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

  const builtinTools = getBuiltinPluginTools(Array.isArray(b.plugins) ? b.plugins.filter((value): value is string => typeof value === 'string') : []);
  const builtinMap = new Map(builtinTools.map((tool) => [tool.name, tool.name.replace(/^neftis_/, '')]));
  tools.push(...builtinTools);
  const opts: Opts = { messages, system, level, maxOut, mcp, tools, toolMap, builtinMap };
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
