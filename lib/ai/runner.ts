import { safeFetch } from '../security/safe-fetch';
import { hostKind } from './meta';
import { appendTurn, buildHistory, buildRequest, errorOf, limitInfo, readRound, RouteError, type Emit, type F, type Level, type Msg, type Route, type Tool } from './engine';
import { FILE_GUIDE } from './file-guide';
import { mcpCall, mcpOpen } from './mcp';
import { executeBuiltinPlugin } from './plugins';

export type McpIn = { name: string; url: string; token: string; tools: Tool[] };
export type Opts = { messages: Msg[]; system: string; level: Level; maxOut: number; mcp: McpIn[]; tools: Tool[]; toolMap: Map<string, { s: number; name: string }>; builtinMap: Map<string, string> };

export async function runRoute(r: Route, o: Opts, emit: Emit, signal: AbortSignal): Promise<{ inTok: number; outTok: number }> {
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
    const system = [o.system, FILE_GUIDE].filter(Boolean).join('\n\n');
    let inTok = 0;
    let outTok = 0;
    const sessions = new Map<number, string | null>();
    for (let round = 0; round < 8; round++) {
      const req = buildRequest(kind, r, { system, history, tools, level: o.level, maxOut: o.maxOut });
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
        const builtin = o.builtinMap.get(c.name);
        const label = map ? o.mcp[map.s].name + ' / ' + map.name : builtin ? 'Neftis / ' + builtin : c.name;
        em({ t: 'tool', id: c.id, state: 'run', name: label, args: c.args.slice(0, 400) });
        const t1 = Date.now();
        try {
          let args: Record<string, unknown> = {};
          try { args = c.args ? JSON.parse(c.args) as Record<string, unknown> : {}; } catch { throw new Error('Tool arguments are not valid JSON.'); }
          if (builtin) {
            const output = executeBuiltinPlugin(builtin, args);
            em({ t: 'tool', id: c.id, state: 'done', name: label, out: output.slice(0, 1500), ms: Date.now() - t1 });
            results.push({ id: c.id, name: c.name, text: output, error: false });
          } else {
            if (!map) throw new Error('Unknown tool');
            const m = o.mcp[map.s];
            if (!sessions.has(map.s)) sessions.set(map.s, await mcpOpen(m.url, m.token));
            const out = await mcpCall(m.url, m.token, sessions.get(map.s) ?? null, map.name, args);
            em({ t: 'tool', id: c.id, state: out.error ? 'err' : 'done', name: label, out: out.text.slice(0, 1500), ms: Date.now() - t1 });
            results.push({ id: c.id, name: c.name, text: out.text, error: out.error });
          }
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
