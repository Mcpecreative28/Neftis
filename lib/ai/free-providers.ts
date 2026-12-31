/**
 * Legitimate free-tier / OpenAI-compatible endpoints users can add as BYOK.
 * Neftis never ships or proxies stolen credentials. Users bring their own keys
 * from each provider's free tier, or point at a self-hosted router (FreeLLMAPI).
 *
 * Catalog references (self-host / free tiers):
 * - https://github.com/lov0u/freellmapi — local OpenAI-compatible free-tier router
 * - https://github.com/nejib1/Free-LLM — free provider list + router notes
 * - Groq, Google AI Studio, OpenRouter :free models, Cerebras, Cloudflare Workers AI
 */

export type FreeProviderPreset = {
  id: string;
  name: string;
  baseUrl: string;
  /** Suggested model id when verifying */
  model: string;
  docs: string;
  note: string;
  /** true when the endpoint is expected on the user's machine */
  local?: boolean;
};

export const FREE_PROVIDER_PRESETS: FreeProviderPreset[] = [
  {
    id: 'groq',
    name: 'Groq (free tier)',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    docs: 'https://console.groq.com/keys',
    note: 'Daftar gratis di Groq Console. Rate limit berlaku.',
  },
  {
    id: 'google-ai-studio',
    name: 'Google AI Studio (Gemini free)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.0-flash',
    docs: 'https://aistudio.google.com/apikey',
    note: 'Key gratis dari AI Studio, tanpa kartu kredit (batas harian).',
  },
  {
    id: 'openrouter-free',
    name: 'OpenRouter (:free models)',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openrouter/free',
    docs: 'https://openrouter.ai/keys',
    note: 'Pilih model berlabel :free. Kuota harian terbatas.',
  },
  {
    id: 'cerebras',
    name: 'Cerebras (free tier)',
    baseUrl: 'https://api.cerebras.ai/v1',
    model: 'llama-3.3-70b',
    docs: 'https://cloud.cerebras.ai/',
    note: 'Free tier cepat untuk model open-weight.',
  },
  {
    id: 'freellmapi-local',
    name: 'FreeLLMAPI (self-hosted)',
    baseUrl: 'http://127.0.0.1:3001/v1',
    model: 'auto',
    docs: 'https://github.com/lov0u/freellmapi',
    note: 'Jalankan router lokal, masukkan key provider gratis di sana, lalu sambungkan Neftis ke endpoint ini.',
    local: true,
  },
  {
    id: 'ollama-local',
    name: 'Ollama (local)',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'llama3.2',
    docs: 'https://ollama.com',
    note: 'Model di perangkatmu. Tidak perlu key cloud.',
    local: true,
  },
];
