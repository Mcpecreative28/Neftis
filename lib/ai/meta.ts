export type Kind = 'openai' | 'anthropic' | 'gemini';
export type ApiFormat = Kind | 'auto';

const FORMAT_HASH = /^#format=(openai|anthropic|gemini)$/i;
const HOST_VERSIONS: Record<string, string> = {
  'api.openai.com': '/v1',
  'api.anthropic.com': '/v1',
  'api.groq.com': '/openai/v1',
  'api.x.ai': '/v1',
  'api.deepseek.com': '/v1',
  'api.mistral.ai': '/v1',
  'api.together.xyz': '/v1',
  'api.fireworks.ai': '/inference/v1',
  'api.cerebras.ai': '/v1',
  'api.perplexity.ai': '',
  'api.aimlapi.com': '/v1',
  'integrate.api.nvidia.com': '/v1',
  'router.huggingface.co': '/v1',
  'api.z.ai': '/api/paas/v4',
  'generativelanguage.googleapis.com': '/v1beta',
};

function formatOfHash(hash: string): Kind | '' {
  const match = hash.match(FORMAT_HASH);
  return match ? (match[1].toLowerCase() as Kind) : '';
}

/** Append an explicit wire-format marker. The marker lives in the URL hash so it never reaches provider paths or logs. */
export function withApiFormat(raw: string, format: ApiFormat): string {
  const input = raw.trim();
  if (!input) return '';
  const parsed = normalizeBaseUrl(input);
  const url = new URL(parsed);
  if (format === 'auto') url.hash = '';
  else url.hash = 'format=' + format;
  return url.toString().replace(/#$/, '');
}

export function normalizeBaseUrl(raw: string): string {
  const input = raw.trim();
  const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : 'https://' + input);
  if (u.username || u.password) throw new Error('Credentials do not belong in the Base URL.');
  if ([...u.searchParams.keys()].some((name) => /api[_-]?key|token|secret|password|credential|authorization|auth/i.test(name))) {
    throw new Error('Remove credentials from the URL and use the API key field.');
  }
  const explicitFormat = formatOfHash(u.hash);
  u.hash = explicitFormat ? 'format=' + explicitFormat : '';
  const host = u.hostname.toLowerCase();
  const port = u.port;
  let path = u.pathname.replace(/\/+$/, '')
    .replace(/\/models\/[^/]+:(generateContent|streamGenerateContent)$/i, '')
    .replace(/\/(chat\/completions|completions|responses|messages|embeddings|images\/generations|models)$/i, '');
  // Some gateways expose both /api/v1 and an Anthropic skin. Keep non-root paths intact.
  if (host === 'openrouter.ai' && (!path || path === '/' || path === '/api')) path = '/api/v1';
  else if ((host === 'api.anthropic.com' || host === 'api.openai.com') && (!path || path === '/')) path = '/v1';
  else if ((!path || path === '/') && HOST_VERSIONS[host]) path = HOST_VERSIONS[host];
  // Free Claude Code and other local loops endpoints expose /v1 for every wire format.
  if ((host === '127.0.0.1' || host === 'localhost' || host === '[::1]') && port === '8082') {
    if (!path || path === '/') path = '/v1';
  } else if (explicitFormat && explicitFormat !== 'openai' && (!path || path === '/')) {
    path = explicitFormat === 'anthropic' ? '/v1' : host === 'generativelanguage.googleapis.com' ? '/v1beta' : '';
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

export function portOf(u: string): string {
  try {
    return new URL(u).port;
  } catch {
    return '';
  }
}

/** Public providers whose native protocol is known even when a custom path is appended. */
function knownOpenAiHost(host: string): boolean {
  return /(^|\.)(openai\.com|groq\.com|deepseek\.com|openrouter\.ai|x\.ai|mistral\.ai|together\.xyz|together\.ai|fireworks\.ai|cerebras\.ai|perplexity\.ai|nvidia\.com|huggingface\.co|z\.ai|moonshot\.(cn|ai)|minimax\.(io|ch)|sambanova\.ai|novita\.ai|siliconflow\.(cn|com)|deepinfra\.com|nebius\.com|chutes\.ai|featherless\.ai|vercel\.ai|cloudflare\.com|scaleway\.com|llm7\.io|aimlapi\.com)$/.test(host);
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

/** Detect native APIs by explicit format, host and path, while honoring OpenAI-compatible routes. */
export function hostKind(baseUrl: string): Kind {
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    return 'openai';
  }
  const explicit = formatOfHash(parsed.hash);
  if (explicit) return explicit;
  const h = parsed.hostname.toLowerCase();
  const path = parsed.pathname.replace(/\/+$/, '') + (parsed.search || '');
  if (h === 'anthropic.com' || h.endsWith('.anthropic.com')) return 'anthropic';
  if (h === 'generativelanguage.googleapis.com') {
    if (/\/openai(?:\/|$)/i.test(path)) return 'openai';
    return 'gemini';
  }
  if (/\/anthropic(?:\/|$)/i.test(path) || /\/messages$/i.test(parsed.pathname)) return 'anthropic';
  if (/\/openai(?:\/|$)/i.test(path) || /chat\/completions|completions$/i.test(parsed.pathname)) return 'openai';
  if (/\/gemini(?:\/|$)/i.test(path) || /generateContent$/i.test(parsed.pathname)) return 'gemini';
  if (knownOpenAiHost(h)) return 'openai';
  // Anthropic-compatible gateways commonly expose a dedicated /anthropic or /claude path.
  if (/(^|\.)(z\.ai|deepseek\.com)$/.test(h) && /\/anthropic(?:\/|$)/i.test(path)) return 'anthropic';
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
  if (key.startsWith('tgp_v1_')) return 'https://api.together.xyz/v1';
  if (/^sk-(?:proj-|svcacct-)[A-Za-z0-9_-]{20,}$/.test(key)) return 'https://api.openai.com/v1';
  throw new Error('Provider tidak dapat dikenali dari format API key ini. Masukkan Base URL provider agar Neftis tidak salah mengirim key ke layanan lain.');
}
