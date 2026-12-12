# Neftis V2 — Product and system architecture

## Product contract

Neftis is a **ChatApp-first AI workspace**. The primary experience is the conversation workspace; Work, Research, memory, model selection, projects, files, skills, plugins, and connectors extend that experience rather than becoming unrelated public-facing products.

Do not reintroduce the previous Aifalx/AifalxzGen1 visual direction or the old Neftis V1 product structure. In particular, do not add Tools, Learn, Community, Games, Achievements, public service directories, creator-profile pages, or a generic multi-page dashboard shell.

## Current application areas

- `/ai` — primary ChatApp workspace; chat, Work mode, model/reasoning selection, history, composer and connected capabilities.
- `/dashboard` — account/workspace overview.
- `/activity` — saved conversation activity.
- `/projects` and `/artifacts` — project context and generated work.
- `/providers` and `/models` — user-owned API connections, verification, model discovery and routing.
- `/memory` — memory controls and graph/semantic-memory status.
- `/skills`, `/plugins`, `/connectors`, `/personality` — assistant capabilities and configuration.
- `/settings` — account and workspace preferences.
- `/login` — existing authentication entry point.

Work is a mode/session inside ChatApp, not a standalone dashboard product. Keep navigation focused and consistent across mobile and desktop.

## Technology and deployment

- Next.js App Router, React and TypeScript.
- Vercel Production deployment; keep the existing deployment workflow and CI gates.
- Neon PostgreSQL and the existing Neon Auth integration.
- Vercel Workflow SDK for durable background work.
- Cloudflare services may be used for appropriate edge/storage/security workloads; do not add infrastructure without a measured need.
- Rust is not part of the current application migration plan. Keep the existing TypeScript/Next.js runtime unless profiling demonstrates a concrete bottleneck.

## Authentication and data boundaries

- Preserve Google, GitHub and email/password authentication.
- Private chat, provider credentials, projects, memory and user-specific usage require authenticated server-side authorization.
- Never trust a browser-supplied user ID, provider URL, model credential or API key.
- Maintain strict account isolation for every database read/write and workflow lookup.

## Provider and routing contract

1. The user enters a provider Base URL and API key, or a key-only value when the provider can be identified unambiguously.
2. Normalize and validate the URL; reject credentials embedded in URLs and unsafe/private destinations.
3. Detect API protocol from the verified Base URL/provider profile. Do not silently classify an ambiguous key as OpenAI.
4. Discover the model catalog when the endpoint supports it; allow an explicit model ID when catalog discovery is unsupported.
5. Filter by task capability, probe the selected model, and show the verification result before it becomes active.
6. Store user-owned credentials encrypted in the server-side vault. Never return decrypted secrets to the client or log them.
7. Route requests only through enabled, verified connections owned by the current account. Fallback to another user-owned connection only when safe to do so; do not switch providers after a partial response has already streamed.
8. FreeLLMAPI is an optional server-side fallback for accounts that have **no saved BYOK connection**. It must be isolated from browser clients and must never expose upstream keys. It is not a replacement for the Neftis API form.

## Work sessions and long-running tasks

- A long Work task is a durable session, not a single long HTTP request.
- Use Vercel Workflow steps as durability boundaries. Persist progress/checkpoints, make side effects idempotent, and resume from the last completed step.
- The target session budget is approximately one hour, subject to provider limits, model context/output limits, plan/runtime limits and account quotas.
- Use bounded model/tool steps, checkpointed conversation/task state, cancellation/stop semantics, retry/backoff and a clear session deadline.
- The UI must show actual task progress, elapsed session time, current stage, retries and completion state. Do not expose private chain-of-thought; show concise progress summaries and tool activity instead.
- A browser refresh or temporary network loss must not erase a running session. Reconnect to the same job/session ID and resume polling.

## Memory contract

Distinguish these layers in UI and implementation:
- **Conversation history:** saved messages and chat metadata; device-local storage must be labelled as such.
- **Persistent account memory:** explicit, user-controlled facts/preferences stored server-side with provenance and deletion controls.
- **Semantic memory:** optional Cognee-backed retrieval/knowledge graph, available only when the account has connected and enabled it.

Do not describe the current local conversation graph as persistent cross-device memory. Memory retrieval should be scoped to the authenticated user, surfaced with provenance, and removable by the user. Do not silently store sensitive information.

## UI/UX and asset policy

- Build one coherent workspace design system across ChatApp, account pages, settings, and authentication.
- Prioritize typography, spacing, hierarchy, alignment, navigation clarity and responsive behavior over decorative effects.
- Keep mobile and desktop equally usable. Avoid default browser selects, arbitrary card grids, heavy blur, radial glow, excessive gradients, large animated orbs, and motion that does not communicate state.
- Prefer existing, maintained, permissively licensed assets:
  - [Tabler Icons](https://github.com/tabler/tabler-icons) — primary interface icon family; MIT; use the tree-shakeable React package.
  - [SVGL](https://github.com/pheralb/svgl) — provider/service brand logos; MIT project license; respect individual brand/trademark identity.
  - [Simple Icons](https://github.com/simple-icons/simple-icons) — brand SVGs; CC0 icon files.
  - [shadcn/ui](https://github.com/shadcn-ui/ui) — accessible, composable UI primitives; MIT; copy only the primitives needed and adapt them to the existing theme.
  - [assistant-ui](https://github.com/assistant-ui/assistant-ui) — AI chat interaction primitives; MIT; evaluate as a presentation layer/custom-backend adapter, not as a replacement for Neftis auth, BYOK, workflow or API routes.
- Use CSS transitions and small state indicators by default. Avoid adding a heavyweight animation runtime unless a measured interaction requirement justifies it.
- Keep asset attribution/license notices where required. Do not copy logos as generic decorative icons.

## Verification requirements

Before merging a material change:
- Run lint and production build.
- Test provider form with key-only known formats, explicit Base URLs, bare hostnames, unknown/ambiguous keys, catalog failure and manual model entry.
- Verify key ownership, encrypted storage, fallback ordering and the no-BYOK-only FreeLLMAPI gate.
- Test Work session start, progress persistence, timeout/retry, refresh/reconnect, stop/cancel, resume and one-hour deadline behavior.
- Verify memory scopes, provenance, user controls and account isolation.
- Review mobile and desktop layouts and keyboard/accessibility behavior.
- Report build verification separately from live provider/runtime/browser verification. Never claim untested capabilities are complete.
