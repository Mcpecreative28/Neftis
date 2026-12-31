# Free-tier & self-hosted providers

Neftis is **BYOK**: your keys stay in your vault / browser. We do **not** ship reverse proxies that abuse Claude/ChatGPT web sessions.

## Recommended free paths

| Preset | Base URL | Notes |
|--------|----------|--------|
| Groq | `https://api.groq.com/openai/v1` | Free console key |
| Google AI Studio | `https://generativelanguage.googleapis.com/v1beta/openai` | Gemini free tier |
| OpenRouter | `https://openrouter.ai/api/v1` | Models ending in `:free` |
| Cerebras | `https://api.cerebras.ai/v1` | Free tier |
| FreeLLMAPI | `http://127.0.0.1:3001/v1` | Self-host [lov0u/freellmapi](https://github.com/lov0u/freellmapi) |
| Ollama | `http://127.0.0.1:11434/v1` | Fully local |

## FreeLLMAPI / Free-LLM

1. Install FreeLLMAPI on your PC/VPS (`npm` / Docker per upstream README).
2. Add free provider keys there (Gemini, Groq, …).
3. In Neftis → API keys, add connection with base URL `http://127.0.0.1:3001/v1` and the unified key FreeLLMAPI gives you.

References:
- https://github.com/lov0u/freellmapi
- https://github.com/nejib1/Free-LLM
- https://freellmapi.co

## What we will not add

Unofficial “free Claude” web scrapers / session hijack proxies that violate provider Terms of Service.
