import { assertSafeUrl } from '../lib/security/safe-fetch';
import { runRoute, type Opts, type McpIn } from '../lib/ai/runner';
import { LEVELS, RouteError, type F, type Level, type Msg, type Route, type Tool } from '../lib/ai/engine';
import { appendJobBatch, beginJobAttempt, completeJob, failJob, readJobPayload } from '../lib/jobs/store';
import { decryptJobPayload } from '../lib/jobs/crypto';
import { getBuiltinPluginTools } from '../lib/ai/plugins';

function clip(value: unknown, max: number) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function parseFile(value: unknown): F | null {
  const file = value as { kind?: unknown; name?: unknown; mime?: unknown; data?: unknown } | null;
  if (!file || typeof file.data !== 'string' || !file.data) return null;
  const name = clip(file.name || 'file', 120) || 'file';
  if (file.kind === 'text') return { kind: 'text', name, mime: 'text/plain', data: file.data.slice(0, 1_000_000) };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(file.data)) return null;
  if (file.kind === 'image' && /^image\/(jpeg|png|webp|gif)$/.test(String(file.mime))) return { kind: 'image', name, mime: String(file.mime), data: file.data };
  if (file.kind === 'pdf') return { kind: 'pdf', name, mime: 'application/pdf', data: file.data };
  return null;
}

function prepare(payload: Record<string, unknown>) {
  const routes: Route[] = [];
  for (const value of Array.isArray(payload.routes) ? payload.routes.slice(0, 8) : []) {
    const item = value as Record<string, unknown>;
    const route: Route = {
      id: clip(item.id, 60),
      label: clip(item.label, 60),
      baseUrl: clip(item.baseUrl, 300).trim(),
      key: clip(item.key, 500).trim(),
      model: clip(item.model, 120).trim(),
    };
    if (route.key.length < 8 || !/^[A-Za-z0-9._:\/@+-]{1,120}$/.test(route.model)) continue;
    assertSafeUrl(route.baseUrl);
    routes.push(route);
  }
  if (!routes.length) throw new Error('No usable AI connection is available.');

  const messages: Msg[] = [];
  for (const value of Array.isArray(payload.messages) ? payload.messages.slice(-200) : []) {
    const item = value as { role?: unknown; content?: unknown; files?: unknown };
    if (item.role !== 'user' && item.role !== 'assistant') continue;
    if (typeof item.content !== 'string' || !item.content) continue;
    const files = (Array.isArray(item.files) ? item.files.slice(0, 16) : []).map(parseFile).filter((file): file is F => file !== null);
    messages.push({ role: item.role, content: item.content.slice(0, 400000), files });
  }
  if (!messages.length || messages[messages.length - 1].role !== 'user') throw new Error('No message to send.');

  const mcp: McpIn[] = [];
  for (const value of Array.isArray(payload.mcp) ? payload.mcp.slice(0, 6) : []) {
    const item = value as Record<string, unknown>;
    const url = clip(item.url, 400).trim();
    assertSafeUrl(url);
    const tools: Tool[] = [];
    for (const raw of Array.isArray(item.tools) ? item.tools.slice(0, 80) : []) {
      const tool = raw as Record<string, unknown>;
      const name = clip(tool.name, 100);
      if (!name) continue;
      const schema = { ...((tool.schema && typeof tool.schema === 'object' ? tool.schema : { type: 'object', properties: {} }) as Record<string, unknown>) };
      delete schema.$schema;
      tools.push({ name, description: clip(tool.description, 1000), schema });
    }
    mcp.push({ name: clip(item.name, 60) || 'server', url, token: clip(item.token, 800).trim(), auth: item.auth === 'x-api-key' || item.auth === 'none' ? item.auth : 'bearer', tools });
  }

  const toolMap = new Map<string, { s: number; name: string }>();
  const tools: Tool[] = [];
  mcp.forEach((server, serverIndex) => server.tools.forEach((tool) => {
    const name = ('m' + serverIndex + '_' + tool.name).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    toolMap.set(name, { s: serverIndex, name: tool.name });
    tools.push({ name, description: '[' + server.name + '] ' + tool.description, schema: tool.schema });
  }));

  const builtinTools = getBuiltinPluginTools(Array.isArray(payload.plugins) ? payload.plugins.filter((value): value is string => typeof value === 'string') : []);
  const builtinMap = new Map(builtinTools.map((tool) => [tool.name, tool.name.replace(/^neftis_/, '')]));
  tools.push(...builtinTools);

  const level: Level = LEVELS.includes(String(payload.thinking)) ? payload.thinking as Level : 'auto';
  const maxOut = Math.max(0, Math.min(200000, Math.floor(Number(payload.maxOut) || 0)));
  return {
    routes,
    opts: { messages, system: clip(payload.system, 200000), level, maxOut, mcp, tools, toolMap, builtinMap } satisfies Opts,
  };
}

export async function processChatJob(jobId: string) {
  'use workflow';
  await executeChatJob(jobId);
}

async function executeChatJob(jobId: string) {
  'use step';
  console.log('[Neftis jobs] Starting chat job', jobId);
  const attempt = await beginJobAttempt(jobId);
  if (attempt === null) return;
  let pendingEvents: Record<string, unknown>[] = [];
  let pendingText = '';
  let pendingThinking = '';
  let flushChain = Promise.resolve();

  const flush = () => {
    if (!pendingEvents.length && !pendingText && !pendingThinking) return;
    const batch = { events: pendingEvents, text: pendingText, thinking: pendingThinking };
    pendingEvents = [];
    pendingText = '';
    pendingThinking = '';
    flushChain = flushChain.then(() => appendJobBatch(jobId, attempt, batch));
  };
  const emit = (event: Record<string, unknown>) => {
    if (event.t === 'text') pendingText += clip(event.d, 4000);
    else if (event.t === 'think') pendingThinking += clip(event.d, 4000);
    else pendingEvents.push(event);
    if (pendingEvents.length >= 10 || pendingText.length >= 1600 || pendingThinking.length >= 1600) flush();
  };

  const heartbeat = setInterval(flush, 1000);
  try {
    const stored = await readJobPayload(jobId);
    const payload = decryptJobPayload(stored.ciphertext, stored.iv);
    const { routes, opts } = prepare(payload);
    emit({ t: 'prep', tools: opts.tools.length });
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 275000);
    let reason = '';
    try {
      for (let index = 0; index < routes.length && !controller.signal.aborted; index++) {
        const route = routes[index];
        emit({ t: 'route', id: route.id, label: route.label, model: route.model, fallback: index > 0, why: reason });
        try {
          const startedAt = Date.now();
          const usage = await runRoute(route, opts, emit, controller.signal);
          emit({ t: 'done', ms: Date.now() - startedAt, via: route.label + ' / ' + route.model, in: usage.inTok, out: usage.outTok });
          await flushChain;
          flush();
          await flushChain;
          await completeJob(jobId, attempt, { ms: Date.now() - startedAt, via: route.label + ' / ' + route.model, inTok: usage.inTok, outTok: usage.outTok });
          console.log('[Neftis jobs] Completed chat job', jobId);
          return;
        } catch (error) {
          const failure = error instanceof RouteError ? error : new RouteError(error instanceof Error ? error.message : 'Request failed', 0, false);
          reason = failure.message;
          emit({ t: 'fail', id: route.id, status: failure.status, m: failure.message });
          if (failure.started) break;
        }
      }
      if (controller.signal.aborted) reason = 'The AI provider exceeded the five-minute execution window. Retry the task or split it into smaller steps.';
      emit({ t: 'error', m: reason || 'No connection available' });
    } finally {
      clearTimeout(deadline);
    }
    flush();
    await flushChain;
    await failJob(jobId, attempt, reason || 'No connection available');
    console.warn('[Neftis jobs] Failed chat job', jobId, reason);
  } catch (error) {
    flush();
    await flushChain.catch(() => {});
    const message = error instanceof Error ? error.message : 'Background job failed.';
    await failJob(jobId, attempt, message);
    console.error('[Neftis jobs] Chat job error', jobId, message);
  } finally {
    clearInterval(heartbeat);
  }
}
