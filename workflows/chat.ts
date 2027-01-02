import { assertSafeUrl } from '../lib/security/safe-fetch';
import { runRoute, type Opts, type McpIn } from '../lib/ai/runner';
import { EXTENDED_TIME_BUDGET_SECONDS, LEVELS, RouteError, type F, type Level, type Msg, type Route, type Tool } from '../lib/ai/engine';
import { appendJobBatch, beginJobAttempt, completeJob, failJob, getJobOwnerAndTiming, readJobPayload } from '../lib/jobs/store';
import { decryptJobPayload } from '../lib/jobs/crypto';
import { getBuiltinPluginTools } from '../lib/ai/plugins';
import { estimateTokensFromText } from '../lib/ai/usage';
import { recordUsageEvent } from '../lib/ai/usage-events';

const STEP_WINDOW_MS = 275_000;
const COMPLETE_MARKER = '<<<NEFTIS_COMPLETE>>>';
const CONTINUE_PROMPT = 'Continue the same answer from the exact point where it stopped. Do not repeat text that was already written and do not add a preamble. When the whole answer is complete, write ' + COMPLETE_MARKER + ' on its own line.';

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
    mcp.push({ name: clip(item.name, 60) || 'server', url, token: clip(item.token, 800).trim(), auth: item.auth === 'x-api-key' || item.auth === 'x-goog-api-key' || item.auth === 'none' ? item.auth : 'bearer', tools });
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
    extended: level === 'extended',
    opts: { messages, system: clip(payload.system, 200000), level, maxOut, mcp, tools, toolMap, builtinMap } satisfies Opts,
  };
}

export async function processChatJob(jobId: string) {
  'use workflow';
  console.log('[Neftis jobs] Starting durable chat job', jobId);

  const attempt = await startJobAttempt(jobId);
  if (attempt === null) return;

  try {
    const plan = await inspectJobPlan(jobId);
    await recordJobPreparation(jobId, attempt, plan.toolCount);

    let reason = '';
    let continuation = 0;
    let accumulated: JobStats | null = null;
    let stopRoutes = false;
    const blockedConnections = new Set<string>();
    for (let index = 0; index < plan.routeCount && !stopRoutes; index++) {
      const connectionId = plan.routeIds[index] ?? '';
      if (connectionId && blockedConnections.has(connectionId)) continue;
      while (true) {
        const result = await executeRouteAttempt(jobId, attempt, index, reason, plan.deadlineAt, continuation);
        if (result.ok) {
          const finalStats = accumulated ? mergeJobStats(accumulated, result.stats) : result.stats;
          await finishJob(jobId, attempt, finalStats);
          console.log('[Neftis jobs] Completed chat job', jobId);
          return;
        }
        if (result.continue) {
          accumulated = accumulated ? mergeJobStats(accumulated, result.stats) : result.stats;
          continuation += 1;
          if (continuation > 24) {
            const message = 'Mode 1 jam mencapai batas jumlah tahap sebelum jawaban selesai.';
            await stopJobWithError(jobId, attempt, message);
            return;
          }
          continue;
        }

        reason = result.message;
        if (connectionId && [401, 402].includes(result.status)) blockedConnections.add(connectionId);
        if (result.started || continuation > 0) stopRoutes = true;
        break;
      }
      continuation = 0;
    }

    const message = reason || 'No usable AI connection is available.';
    await stopJobWithError(jobId, attempt, message);
    console.warn('[Neftis jobs] Failed chat job', jobId, message);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Background job failed.';
    await stopJobWithError(jobId, attempt, message);
    console.error('[Neftis jobs] Chat job error', jobId, message);
  }
}

type JobStats = {
  ms: number;
  via: string;
  inTok: number;
  outTok: number;
  source: 'provider' | 'estimated';
  provider: string;
  model: string;
  connectionId: string;
  connectionName: string;
  connectionHost: string;
};

function mergeJobStats(a: JobStats, b: JobStats): JobStats {
  return {
    ...b,
    ms: a.ms + b.ms,
    inTok: a.inTok + b.inTok,
    outTok: a.outTok + b.outTok,
    via: b.via || a.via,
    provider: b.provider || a.provider,
    model: b.model || a.model,
    connectionId: b.connectionId || a.connectionId,
    connectionName: b.connectionName || a.connectionName,
    connectionHost: b.connectionHost || a.connectionHost,
    source: a.source === 'estimated' || b.source === 'estimated' ? 'estimated' : 'provider',
  };
}

async function startJobAttempt(jobId: string) {
  'use step';
  return beginJobAttempt(jobId);
}
// This state transition is conditional on status='queued'; do not retry it.
(startJobAttempt as typeof startJobAttempt & { maxRetries: number }).maxRetries = 0;

async function inspectJobPlan(jobId: string) {
  'use step';
  const stored = await readJobPayload(jobId);
  const payload = decryptJobPayload(stored.ciphertext, stored.iv, stored.userId);
  const { routes, opts, extended } = prepare(payload);
  if (!routes.length) throw new Error('No usable AI connection is available.');
  return {
    routeCount: routes.length,
    routeIds: routes.map((route) => route.id),
    toolCount: opts.tools.length,
    extended,
    deadlineAt: extended ? Date.now() + EXTENDED_TIME_BUDGET_SECONDS * 1000 : 0,
  };
}

async function recordJobPreparation(jobId: string, attempt: number, toolCount: number) {
  'use step';
  await appendJobBatch(jobId, attempt, {
    events: [{ t: 'prep', tools: toolCount }],
    text: '',
    thinking: '',
  });
}
(recordJobPreparation as typeof recordJobPreparation & { maxRetries: number }).maxRetries = 0;

type RouteAttemptResult =
  | { ok: true; stats: JobStats }
  | { ok: false; continue: true; stats: JobStats }
  | { ok: false; continue?: false; started: boolean; status: number; message: string };

async function executeRouteAttempt(
  jobId: string,
  attempt: number,
  routeIndex: number,
  previousError: string,
  deadlineAt: number,
  continuation: number,
): Promise<RouteAttemptResult> {
  'use step';
  const startedAt = Date.now();
  const stored = await readJobPayload(jobId);
  const payload = decryptJobPayload(stored.ciphertext, stored.iv, stored.userId);
  const { routes, opts, extended } = prepare(payload);
  const route = routes[routeIndex];
  if (!route) return { ok: false, started: false, status: 0, message: 'AI connection is no longer available.' };
  const remaining = extended ? deadlineAt - Date.now() : STEP_WINDOW_MS;
  if (extended && remaining <= 2000) {
    return {
      ok: false,
      started: false,
      status: 0,
      message: 'Batas waktu 1 jam untuk mode ini sudah tercapai sebelum jawaban selesai.',
    };
  }
  const softContinue = extended && remaining > STEP_WINDOW_MS + 1000;
  const stepWindow = extended ? Math.min(STEP_WINDOW_MS, remaining) : STEP_WINDOW_MS;

  if (continuation > 0) {
    const previousText = stored.responseText.trim();
    if (previousText) {
      opts.messages = [
        ...opts.messages,
        { role: 'assistant', content: previousText.slice(-60000), files: [] },
        { role: 'user', content: CONTINUE_PROMPT, files: [] },
      ];
    } else {
      const last = opts.messages[opts.messages.length - 1];
      if (last) {
        opts.messages = [
          ...opts.messages.slice(0, -1),
          {
            ...last,
            content: last.content + '\n\n[Extended session] The previous segment reached its time window before producing a visible answer. Continue working on this request now. When the whole answer is complete, write ' + COMPLETE_MARKER + ' on its own line.',
          },
        ];
      }
    }
  }

  let pendingEvents: Record<string, unknown>[] = [];
  let pendingText = '';
  let allOutputText = '';
  let pendingThinking = '';
  let heldText = '';
  let flushChain = Promise.resolve();

  const markerFilter = (final: boolean): string => {
    heldText = heldText.split(COMPLETE_MARKER).join('');
    let out = heldText;
    heldText = '';
    if (!final) {
      let keep = 0;
      for (let k = Math.min(COMPLETE_MARKER.length - 1, out.length); k > 0; k--) {
        if (COMPLETE_MARKER.startsWith(out.slice(-k))) {
          keep = k;
          break;
        }
      }
      if (keep) {
        heldText = out.slice(-keep);
        out = out.slice(0, -keep);
      }
    } else if (out && COMPLETE_MARKER.startsWith(out)) {
      out = '';
    }
    return out;
  };

  const flush = () => {
    if (!pendingEvents.length && !pendingText && !pendingThinking) return;
    const batch = { events: pendingEvents, text: pendingText, thinking: pendingThinking };
    pendingEvents = [];
    pendingText = '';
    pendingThinking = '';
    flushChain = flushChain.then(() => appendJobBatch(jobId, attempt, batch));
  };

  const emit = (event: Record<string, unknown>) => {
    if (event.t === 'text') {
      heldText += clip(event.d, 4000);
      const clean = markerFilter(false);
      if (clean) {
        pendingText += clean;
        allOutputText += clean;
      }
    } else if (event.t === 'think') {
      pendingThinking += clip(event.d, 4000);
    } else {
      pendingEvents.push(event);
    }
    if (pendingEvents.length >= 10 || pendingText.length >= 1600 || pendingThinking.length >= 1600) flush();
  };

  const flushTextTail = () => {
    const tail = markerFilter(true);
    if (tail) {
      pendingText += tail;
      allOutputText += tail;
    }
  };

  const heartbeat = setInterval(flush, 1000);
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), stepWindow);
  const inputText = () => [opts.system, ...opts.messages.map((message) => message.content)].filter(Boolean).join('\n');
  try {
    emit({
      t: 'route',
      id: route.id,
      label: route.label,
      model: route.model,
      fallback: routeIndex > 0,
      why: previousError,
      continued: continuation > 0,
    });

    try {
      const usage = await runRoute(route, opts, emit, controller.signal);
      flushTextTail();
      const ms = Date.now() - startedAt;
      const inTok = usage.inTok > 0 ? usage.inTok : estimateTokensFromText(inputText());
      const outTok = usage.outTok > 0 ? usage.outTok : estimateTokensFromText(allOutputText);
      const source = usage.inTok > 0 && usage.outTok > 0 ? 'provider' : 'estimated';
      const stats: JobStats = {
        ms,
        via: route.label + ' / ' + route.model,
        inTok,
        outTok,
        source,
        provider: route.label,
        model: route.model,
        connectionId: route.id,
        connectionName: route.label,
        connectionHost: route.baseUrl,
      };
      emit({ t: 'done', ms, via: stats.via, in: inTok, out: outTok, source });
      flush();
      await flushChain;
      return { ok: true, stats };
    } catch (error) {
      flushTextTail();
      const failure = error instanceof RouteError
        ? error
        : new RouteError(error instanceof Error ? error.message : 'Request failed', 0, false);
      if (controller.signal.aborted && softContinue) {
        const ms = Date.now() - startedAt;
        const stats: JobStats = {
          ms,
          via: route.label + ' / ' + route.model,
          inTok: estimateTokensFromText(inputText()),
          outTok: estimateTokensFromText(allOutputText),
          source: 'estimated',
          provider: route.label,
          model: route.model,
          connectionId: route.id,
          connectionName: route.label,
          connectionHost: route.baseUrl,
        };
        emit({ t: 'activity', kind: 'continue', round: continuation + 1, ms });
        flush();
        await flushChain;
        return { ok: false, continue: true, stats };
      }
      const message = controller.signal.aborted
        ? extended
          ? 'Batas waktu 1 jam untuk mode ini sudah tercapai sebelum jawaban selesai.'
          : 'The AI provider exceeded the per-connection execution window. The task can continue through another configured connection.'
        : failure.message;
      emit({ t: 'fail', id: route.id, status: failure.status, m: message });
      flush();
      await flushChain;
      return { ok: false, started: failure.started, status: failure.status, message };
    }
  } finally {
    clearTimeout(deadline);
    clearInterval(heartbeat);
    flush();
    await flushChain;
  }
}
// Tool calls and streaming writes are externally observable. If a step loses its
// completion acknowledgement, fail closed rather than replaying those side effects.
(executeRouteAttempt as typeof executeRouteAttempt & { maxRetries: number }).maxRetries = 0;

async function finishJob(jobId: string, attempt: number, stats: JobStats) {
  'use step';
  const owner = await getJobOwnerAndTiming(jobId);
  const finalStats: JobStats = owner
    ? { ...stats, ms: Math.max(stats.ms, Date.now() - owner.createdAt.getTime()) }
    : stats;
  await completeJob(jobId, attempt, finalStats);
  if (owner) {
    await recordUsageEvent({
      userId: owner.userId,
      requestId: jobId,
      provider: finalStats.provider,
      model: finalStats.model,
      inputTokens: finalStats.inTok,
      outputTokens: finalStats.outTok,
      source: finalStats.source,
      connectionId: finalStats.connectionId,
      connectionName: finalStats.connectionName,
      connectionHost: finalStats.connectionHost,
    });
  }
}

async function stopJobWithError(jobId: string, attempt: number, message: string) {
  'use step';
  await failJob(jobId, attempt, message);
}
