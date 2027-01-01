import type { Conn, Level, McpServer, Msg, Prefs } from './types';

type Route = { id: string; model: string };
type RoutingPreference = { connectionId?: string; modelId?: string };
export type RouterMode = 'auto' | 'manual';

function taskScore(id: string, task: string): number {
  const name = id.toLowerCase();
  let score = 0;
  if (task === 'code') {
    if (/code|coder|codestral|devstral|deepseek|qwen|claude|gpt-5|kimi|glm|o[134]\b|sonnet|opus/.test(name)) score += 8;
    if (/mini|flash|haiku|nano|lite|small/.test(name)) score -= 3;
  } else if (task === 'research' || task === 'document') {
    if (/pro\b|max\b|sonnet|opus|gpt-5|gemini|r1|reasoner|qwq|kimi|large|ultra|deepseek/.test(name)) score += 7;
    if (/flash/.test(name)) score += 2;
    if (/mini|nano|lite|small/.test(name)) score -= 2;
  } else if (task === 'image' || task === 'video') {
    if (/vision|vl\b|gpt-4o|gemini|claude|pixtral|llava|internvl/.test(name)) score += 8;
  } else if (task === 'chat') {
    if (/flash|mini|haiku|small|lite|instant/.test(name)) score += 4;
    if (/reasoner|thinking/.test(name)) score -= 1;
  }
  return score;
}

function orderForAuto(verified: string[], task: string, preferred: string, selected: string): string[] {
  const unique = verified.filter((id, index, all) => all.indexOf(id) === index);
  const ranked = [...unique].sort((a, b) => {
    const scoreA = taskScore(a, task) + (a === preferred ? 50 : 0) + (a === selected ? 1 : 0);
    const scoreB = taskScore(b, task) + (b === preferred ? 50 : 0) + (b === selected ? 1 : 0);
    return scoreB - scoreA;
  });
  return [preferred, ...ranked.filter((id) => id !== preferred)].filter(Boolean).slice(0, 3);
}


export function taskForPrefix(prefix?: string) {
  if (prefix === 'image-prompt') return 'image';
  if (prefix === 'video') return 'video';
  if (prefix === 'music') return 'music';
  if (['document', 'pdf', 'spreadsheet', 'writing', 'email', 'blog', 'report', 'presentation', 'meeting', 'notes'].includes(prefix ?? '')) return 'document';
  if (['code', 'debug', 'review', 'architect', 'api', 'database', 'security', 'devops', 'refactor', 'performance', 'migration', 'test', 'qa', 'sql', 'frontend', 'backend', 'git', 'shell', 'agent', 'mcp', 'threat-model', 'incident', 'commit', 'regex'].includes(prefix ?? '')) return 'code';
  if (['research', 'data', 'compare', 'decision', 'summarize', 'extract', 'classify', 'flashcards', 'seo', 'marketing', 'product-copy'].includes(prefix ?? '')) return 'research';
  return 'chat';
}

function parsePreference(raw: string | null, task: string): RoutingPreference | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Record<string, RoutingPreference>;
    return parsed[task];
  } catch {
    return undefined;
  }
}

export function getRoutes(
  task: string,
  signedIn: boolean,
  conns: Conn[],
  routingPreferenceRaw: string | null,
  mode: RouterMode = 'manual',
): Route[] {
  if (!signedIn) return [];
  const preference = parsePreference(routingPreferenceRaw, task);
  const active = conns.filter((connection) => connection.on && !connection.empty);
  const auto = mode === 'auto';
  const orderedConnections = auto && preference?.connectionId
    ? [...active].sort((a, b) => Number(b.id === preference.connectionId) - Number(a.id === preference.connectionId))
    : active;
  const live = orderedConnections.flatMap((connection) => {
    const verified = connection.models.filter((model) => model.ok === true);
    if (!verified.length) return [];
    const selected = verified.find((model) => model.id === connection.model)?.id ?? verified[0].id;
    const preferred = preference?.connectionId === connection.id && verified.some((model) => model.id === preference.modelId)
      ? preference.modelId ?? selected
      : auto ? '' : selected;
    const orderedModels = auto
      ? orderForAuto(verified.map((model) => model.id), task, preferred, selected)
      : [preferred || selected, ...verified.map((model) => model.id).filter((id) => id !== (preferred || selected))].filter(Boolean).slice(0, 3);
    return orderedModels.map((model) => ({ id: connection.id, label: connection.label, model, skipUntil: connection.skipUntil }));
  });
  const available = live.filter((route) => route.skipUntil <= Date.now());
  const ordered = available.length ? available : live;
  const preferred = ordered.find((route) => route.id === preference?.connectionId && route.model === preference?.modelId);
  return (preferred ? [preferred, ...ordered.filter((route) => route !== preferred)] : ordered)
    .slice(0, 8)
    .map((route) => ({ id: route.id, model: route.model }));
}

export function toPayload(history: Msg[]) {
  return history.map((message, index) => {
    const names = (message.files ?? []).map((file) => file.name);
    if (index === history.length - 1) {
      return {
        role: message.role,
        content: message.content,
        files: (message.files ?? [])
          .filter((file) => file.data)
          .map(({ kind, name, mime, data }) => ({ kind, name, mime, data })),
      };
    }
    return {
      role: message.role,
      content: names.length
        ? message.content + '\n\n[attached earlier: ' + names.join(', ') + ']'
        : message.content,
    };
  });
}

export function buildRequestBody(
  history: Msg[],
  system: string,
  thinking: Level,
  routes: Route[],
  prefs: Prefs,
  mcps: McpServer[],
) {
  return JSON.stringify({
    routes,
    thinking,
    system,
    maxOut: parseInt(prefs.maxOut, 10) || 0,
    mcp: mcps
      .filter((server) => server.on && server.tools.some((tool) => tool.enabled !== false))
      .map((server) => ({
        id: server.id,
        tools: server.tools.filter((tool) => tool.enabled !== false).map((tool) => tool.name),
      })),
    plugins: prefs.builtinPlugins ?? [],
    messages: toPayload(history),
  });
}
