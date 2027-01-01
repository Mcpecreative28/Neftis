/**
 * Free-tier, local and major provider presets users can add as BYOK.
 * Neftis never ships or proxies credentials. Users bring their own keys,
 * connect a local server, or run their own Free LLM gateway on the server.
 *
 * Catalog references:
 * - https://github.com/Alishahryar1/free-claude-code — local multi-provider proxy
 * - https://github.com/lov0u/freellmapi — local OpenAI-compatible free-tier router
 * - https://github.com/cheahjs/free-llm-api-resources — free tier directory
 */

export type FreeProviderPreset = {
  id: string;
  group: 'free' | 'local' | 'provider';
  name: string;
  baseUrl: string;
  /** Suggested model id when verifying; empty means auto-discover. */
  model: string;
  docs: string;
  note: string;
  /** true when the endpoint is expected on the user's machine */
  local?: boolean;
  /** Optional wire format marker for the saved connection. */
  format?: 'openai' | 'anthropic' | 'gemini';
};

export const FREE_PROVIDER_PRESETS: FreeProviderPreset[] = [
  {
    id: 'free-claude-code',
    group: 'local',
    name: 'Free Claude Code (lokal)',
    baseUrl: 'http://127.0.0.1:8082/v1',
    model: 'nvidia_nim/nvidia/nemotron-3.5-super-vl-120b-a12b',
    docs: 'https://github.com/Alishahryar1/free-claude-code',
    note: 'Jalankan fcc-server di perangkatmu. Semua model FCC bisa dipakai lewat endpoint OpenAI-compatible ini; root 8082 juga melayani Anthropic dan Gemini. Untuk self-host produksi, aktifkan NEFTIS_ALLOW_LOCAL_PROVIDERS=1. Jika proxy ini aktif, Neftis memakainya sebagai default gratis saat belum ada API key.',
    local: true,
  },
  {
    id: 'groq',
    group: 'free',
    name: 'Groq (free tier)',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    docs: 'https://console.groq.com/keys',
    note: 'Daftar gratis di Groq Console. Rate limit berlaku.',
  },
  {
    id: 'google-ai-studio',
    group: 'free',
    name: 'Google AI Studio (Gemini free)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.0-flash',
    docs: 'https://aistudio.google.com/apikey',
    note: 'Key gratis dari AI Studio, tanpa kartu kredit (batas harian).',
  },
  {
    id: 'openrouter-free',
    group: 'free',
    name: 'OpenRouter (:free models)',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openrouter/free',
    docs: 'https://openrouter.ai/keys',
    note: 'Pilih model berlabel :free. Kuota harian terbatas.',
  },
  {
    id: 'cerebras',
    group: 'free',
    name: 'Cerebras (free tier)',
    baseUrl: 'https://api.cerebras.ai/v1',
    model: 'llama-3.3-70b',
    docs: 'https://cloud.cerebras.ai/',
    note: 'Free tier cepat untuk model open-weight.',
  },
  {
    id: 'anthropic',
    group: 'provider',
    name: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-sonnet-4-5',
    docs: 'https://platform.claude.com/settings/keys',
    note: 'Format Anthropic Messages terdeteksi otomatis dari host.',
  },
  {
    id: 'openai',
    group: 'provider',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: '',
    docs: 'https://platform.openai.com/api-keys',
    note: 'Katalog model diambil dari endpoint /models.',
  },
  {
    id: 'gemini-native',
    group: 'provider',
    name: 'Gemini API',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: '',
    docs: 'https://aistudio.google.com/apikey',
    note: 'Format Gemini native; isi API key dari AI Studio.',
  },
  {
    id: 'deepseek',
    group: 'provider',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    docs: 'https://platform.deepseek.com/api_keys',
    note: 'Model deepseek-chat dan deepseek-reasoner.',
  },
  {
    id: 'xai',
    group: 'provider',
    name: 'xAI Grok',
    baseUrl: 'https://api.x.ai/v1',
    model: 'grok-3-mini',
    docs: 'https://console.x.ai/',
    note: 'Format OpenAI-compatible.',
  },
  {
    id: 'mistral',
    group: 'provider',
    name: 'Mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-small-latest',
    docs: 'https://console.mistral.ai/',
    note: 'Format OpenAI-compatible.',
  },
  {
    id: 'together',
    group: 'provider',
    name: 'Together AI',
    baseUrl: 'https://api.together.xyz/v1',
    model: '',
    docs: 'https://api.together.ai/settings/api-keys',
    note: 'Katalog model luas dengan endpoint OpenAI-compatible.',
  },
  {
    id: 'fireworks',
    group: 'provider',
    name: 'Fireworks AI',
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    model: '',
    docs: 'https://fireworks.ai/account/api-keys',
    note: 'Format OpenAI-compatible.',
  },
  {
    id: 'perplexity',
    group: 'provider',
    name: 'Perplexity',
    baseUrl: 'https://api.perplexity.ai',
    model: 'sonar',
    docs: 'https://www.perplexity.ai/account/api/group',
    note: 'Gunakan key pplx-; base tanpa /v1 ditangani otomatis.',
  },
  {
    id: 'nvidia-nim',
    group: 'provider',
    name: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    model: '',
    docs: 'https://build.nvidia.com/settings/api-keys',
    note: 'Free tier 40 request/menit untuk model terpilih.',
  },
  {
    id: 'freellmapi-local',
    group: 'local',
    name: 'FreeLLMAPI (self-hosted)',
    baseUrl: 'http://127.0.0.1:3001/v1',
    model: 'auto',
    docs: 'https://github.com/lov0u/freellmapi',
    note: 'Jalankan router lokal, masukkan key provider gratis di sana, lalu sambungkan Neftis ke endpoint ini.',
    local: true,
  },
  {
    id: 'lmstudio-local',
    group: 'local',
    name: 'LM Studio (lokal)',
    baseUrl: 'http://127.0.0.1:1234/v1',
    model: '',
    docs: 'https://lmstudio.ai/',
    note: 'Aktifkan Local Server di LM Studio. Model ditemukan otomatis.',
    local: true,
  },
  {
    id: 'llamacpp-local',
    group: 'local',
    name: 'llama.cpp (lokal)',
    baseUrl: 'http://127.0.0.1:8080/v1',
    model: '',
    docs: 'https://github.com/ggml-org/llama.cpp',
    note: 'Jalankan llama-server dengan endpoint Chat Completions.',
    local: true,
  },
  {
    id: 'ollama-local',
    group: 'local',
    name: 'Ollama (lokal)',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'llama3.2',
    docs: 'https://ollama.com',
    note: 'Model di perangkatmu. Tidak perlu key cloud.',
    local: true,
  },
];
