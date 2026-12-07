export type Kind = 'openai' | 'anthropic' | 'gemini';

export function normalizeBaseUrl(raw: string): string {
  const u = new URL(raw.trim());
  u.search = '';
  u.hash = '';
  let path = u.pathname.replace(/\/+$/, '').replace(/\/(chat\/completions|messages)$/i, '');
  if (u.hostname.toLowerCase() === 'api.aimlapi.com') {
    path = path.replace(/\/models$/i, '');
    if (!path || path === '/') path = '/v1';
  }
  u.pathname = path;
  return u.toString().replace(/\/$/, '');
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

export const PRESETS: { id: string; label: string; base: string; model: string }[] = [
  { id: 'anthropic', label: 'Anthropic', base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-5-5' },
  { id: 'gemini', label: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-2.5-flash' },
  { id: 'openai', label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { id: 'deepseek', label: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-chat' },
  { id: 'groq', label: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  { id: 'openrouter', label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  { id: 'custom', label: 'Custom', base: '', model: '' },
];
