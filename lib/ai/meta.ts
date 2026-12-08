export type Kind = 'openai' | 'anthropic' | 'gemini';

export function normalizeBaseUrl(raw: string): string {
  const u = new URL(raw.trim());
  if (u.username || u.password) throw new Error('Credentials do not belong in the Base URL.');
  if ([...u.searchParams.keys()].some((name) => /api[_-]?key|token|secret|password|credential|authorization|auth/i.test(name))) {
    throw new Error('Remove credentials from the URL and use the API key field.');
  }
  u.hash = '';
  const host = u.hostname.toLowerCase();
  let path = u.pathname.replace(/\\/+$/, '')
    .replace(/\\/models\\/[^/]+:(generateContent|streamGenerateContent)$/i, '')
    .replace(/\\/(chat\\/completions|responses|messages|embeddings|images\\/generations|models)$/i, '');
  if (host === 'api.openai.com' || host === 'api.anthropic.com') {
    if (!path || path === '/') path = '/v1';
  } else if (host === 'generativelanguage.googleapis.com') {
    if (!path || path === '/') path = '/v1beta';
  } else if (host === 'api.aimlapi.com') {
    if (!path || path === '/') path = '/v1';
  }
  u.pathname = path || '/';
  return u.toString().replace(/\\/$/, '');
}

export function hostOf(u: string): string {
  try {
    return new URL(u).hostname;
  } catch {
    return '';
  }
}

/** The API style is detected from the base URL, so the user only enters a URL and a key. */
export function hostKind(baseUrl: string): Kind {
  const h = hostOf(baseUrl);
  if (h === 'anthropic.com' || h.endsWith('.anthropic.com')) return 'anthropic';
  if (h === 'generativelanguage.googleapis.com') return 'gemini';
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
  return 'https://api.openai.com/v1';
}
