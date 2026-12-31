export type Kind = 'openai' | 'anthropic' | 'gemini';

export function normalizeBaseUrl(raw: string): string {
  const input = raw.trim();
  const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : 'https://' + input);
  if (u.username || u.password) throw new Error('Credentials do not belong in the Base URL.');
  if ([...u.searchParams.keys()].some((name) => /api[_-]?key|token|secret|password|credential|authorization|auth/i.test(name))) {
    throw new Error('Remove credentials from the URL and use the API key field.');
  }
  u.hash = '';
  const host = u.hostname.toLowerCase();
  let path = u.pathname.replace(/\/+$/, '')
    .replace(/\/models\/[^/]+:(generateContent|streamGenerateContent)$/i, '')
    .replace(/\/(chat\/completions|responses|messages|embeddings|images\/generations|models)$/i, '');
  if (host === 'api.openai.com' || host === 'api.anthropic.com') {
    if (!path || path === '/') path = '/v1';
  } else if (host === 'generativelanguage.googleapis.com') {
    if (!path || path === '/') path = '/v1beta';
  } else if (host === 'api.aimlapi.com') {
    if (!path || path === '/') path = '/v1';
  }
  u.pathname = path || '/';
  return u.toString();
}

export function hostOf(u: string): string {
  try {
    return new URL(u).hostname;
  } catch {
    return '';
  }
}

/**
 * Common OpenAI-compatible gateways disagree about whether /v1 belongs
 * in the configured base URL. Probe alternate paths on the same origin only.
 */
export function compatibleBaseCandidates(baseUrl: string): string[] {
  const parsed = new URL(normalizeBaseUrl(baseUrl));
  const path = parsed.pathname.replace(/\/+$/, '');
  const suffix = path.match(/^(.*?)(?:\/api\/v\d+(?:beta)?|\/(?:openai\/)?v\d+(?:beta)?)$/i);
  const prefix = suffix?.[1] ?? '';
  const versioned = /(?:^|\/)(?:v\d+(?:beta)?|openai\/v\d+|api\/v\d+)(?:\/|$)/i.test(path);
  const paths = versioned
    ? prefix
      ? [path, prefix + '/v1', prefix + '/api/v1', '/v1', '/api/v1', '/']
      : [path, '/v1', '/api/v1', '/openai/v1', '/']
    : !path || path === '/'
      ? ['/v1', '/api/v1', '/openai/v1', '/']
      : [path, path + '/v1', path + '/api/v1', '/v1', '/api/v1', '/'];
  return [...new Set(paths.map((candidate) => {
    const next = new URL(parsed.toString());
    next.pathname = candidate || '/';
    return next.toString().replace(/\/$/, '');
  }))].slice(0, 6);
}

/** Detect native APIs by host, while honoring explicit OpenAI-compatible routes. */
export function hostKind(baseUrl: string): Kind {
  const h = hostOf(baseUrl);
  if (h === 'anthropic.com' || h.endsWith('.anthropic.com')) return 'anthropic';
  if (h === 'generativelanguage.googleapis.com') {
    const path = new URL(baseUrl).pathname.replace(/\/+$/, '');
    if (/\/openai(?:\/|$)/i.test(path)) return 'openai';
    return 'gemini';
  }
  return 'openai';
}

/** Resolve official endpoints from recognizable key formats when no URL is supplied. */
export function resolveBaseUrl(raw: string, apiKey: string): string {
  if (raw.trim()) return normalizeBaseUrl(raw);
  const key = apiKey.trim().replace(/^Bearer\s+/i, '');
  if (key.startsWith('sk-ant-')) return 'https://api.anthropic.com/v1';
  if (key.startsWith('AIza')) return 'https://generativelanguage.googleapis.com/v1beta';
  if (key.startsWith('sk-or-v1-')) return 'https://openrouter.ai/api/v1';
  if (key.startsWith('gsk_')) return 'https://api.groq.com/openai/v1';
  if (key.startsWith('xai-')) return 'https://api.x.ai/v1';
  if (key.startsWith('pplx-')) return 'https://api.perplexity.ai';
  if (key.startsWith('hf_')) return 'https://router.huggingface.co/v1';
  if (key.startsWith('fw_')) return 'https://api.fireworks.ai/inference/v1';
  if (key.startsWith('csk-')) return 'https://api.cerebras.ai/v1';
  if (key.startsWith('nvapi-')) return 'https://integrate.api.nvidia.com/v1';
  if (/^sk-(?:proj-|svcacct-)[A-Za-z0-9_-]{20,}$/.test(key)) return 'https://api.openai.com/v1';
  throw new Error('Provider tidak dapat dikenali dari format API key ini. Masukkan Base URL provider agar Neftis tidak salah mengirim key ke layanan lain.');
}
