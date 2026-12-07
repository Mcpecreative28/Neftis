# AGENT_CONTINUITY

Branch: `feat/neftis-workspace-layout-dashboard` (created from merged PR #53 commit `3e9effac379533575a0959cf98f5b7b54ab18f89`). Target: `main`. Keep this work isolated until preview build and review pass.
Owner language: Indonesian. Code and commits: English.

## Current state
- PR #53 was squash-merged to main; its dropdown scroll dismissal and model discovery fixes are now included.
- Model and reasoning selectors are stacked in the top workspace header; the model selector is first and reasoning is directly underneath. Both remain dropdown controls.
- Dropdowns stay open during internal list scrolling and recalculate position on viewport resize/scroll rather than closing when Android's keyboard changes the viewport.
- The API/model selector in ModelsPanel is full width and the panel has a wider content column.
- Dropdown menus now portal to `document.body` rather than inside the clipped `.nf` workspace root; theme CSS tokens are copied from the active workspace root onto the menu. This fixes the fixed-position menu being clipped/offset by the full-screen workspace container.
- The model selector is in the top header, outside the chat transcript and composer. Its dropdown requests upward placement when viewport space permits; the positioning logic falls back downward when there is insufficient space above. Reasoning is stacked directly beneath the model selector.
- Model dropdown search has been removed; scrolling the option list does not dismiss it, selecting a model or tapping the trigger closes it.
- Added dedicated `personality` and `dashboard` SVG symbols instead of reusing the generic user/puzzle icon.
- `/dashboard` is now a dedicated account overview using the signed-in session and actual local chat/model data. Counts are explicitly derived from browser-local chat history; no fake server-side analytics are shown.
- Added `/models` as a dedicated route for API connections and model verification.
- Dashboard recent chat links pass the chat ID; ChatApp restores that selected chat from the URL.

## Changed files
- `components/chat/ui.tsx`: anchored dropdown positioning, pointer outside-close, viewport-aware repositioning, full-width mode, scrollable option list.
- `components/chat/ChatApp.tsx`: header model/reasoning controls and dashboard deep-link hydration.
- `components/chat/chat.css`: responsive header model/reasoning stack and viewport dropdown constraints.
- `components/chat/icons.tsx`: separate dashboard/personality symbols.
- `components/chat/panels.tsx`: wider model panel and full-width per-connection model selector.
- `components/dashboard/DashboardApp.tsx`, `components/dashboard/dashboard.css`: dedicated responsive user dashboard.
- `app/dashboard/page.tsx`: dashboard route.
- `app/models/page.tsx`: dedicated API/model route.

## Verification
- PR #53 Vercel deployment was READY and its Vercel commit status was success before merge.
- New branch build and runtime verification: pending for latest header control relocation.
- Browser visual QA: NOT RUN; do not claim the mobile layout has been visually inspected.
- Chat history, token totals and model counts on dashboard come from localStorage; cross-device/account-synced analytics do not exist yet.

## Next actions
1. Check Vercel preview build and fix any type/build errors.
2. Verify `/dashboard`, `/models`, `/ai` on mobile and desktop.
3. Confirm model and reasoning dropdowns remain open while scrolling options and while the Android keyboard changes viewport dimensions; verify header stack at narrow mobile widths.
4. Check that the account dashboard is only visible to authenticated users.
5. Open PR to main after checks pass; merge only when preview and CI are green.


## Model connection flow (2026-12-07)
- New branch `feat/model-connection-flow` from the latest `main` merge commit `90acaae10f5ea6d5b020cddf594dfb4c2ecc84df`.
- `lib/ai/meta.ts` normalizes pasted OpenAI-compatible `/chat/completions` and Anthropic `/messages` endpoint URLs to their API base before discovery and chat routing. It does not rewrite unsupported `/responses` endpoints.
- `app/api/verify/route.ts` normalizes and validates endpoint URLs, and accepts a manual model ID when `/models` discovery is unavailable.
- `components/chat/panels.tsx` adds an optional Model ID field. A supplied ID is probed directly and retained as a selectable model; stored connection URLs are normalized so chat requests do not duplicate `/chat/completions`.
- `components/chat/i18n.ts` clarifies that users may paste a base URL or full chat endpoint and optionally supply a Model ID.
- Existing SSRF URL checks, authenticated verification, API-key handling, and per-model probe gating remain in place.
- Verification for this branch: NOT RUN yet. Next: inspect diff, run Vercel preview build, then validate auto-discovery and manual-ID flows against real compatible endpoints before merge.


## AI/ML API model discovery fix (2026-12-07)
- Branch: `fix/aimlapi-model-discovery`.
- `lib/ai/engine.ts` now detects the official `api.aimlapi.com` host and reads its public catalogue from `https://api.aimlapi.com/models`, rather than assuming the OpenAI-compatible `/v1/models` path.
- AI/ML API catalogue responses are wrapped as `{ object: "list", data: [...] }`; only records whose `type` is `openai/chat-completions` are offered, avoiding duplicate Responses API entries and non-chat models.
- The catalogue request does not send the user's API key; the key is still used for the actual per-model probe and chat requests.
- Evidence: official live catalogue response inspected; API docs identify `https://api.aimlapi.com/v1/chat/completions` as the text/chat endpoint.
- Build, automated tests, and authenticated model probes: NOT RUN. Vercel deployment remains subject to the account's deployment-rate limit.


## AI/ML API follow-up correction (2026-12-07)
- The initial AI/ML API filter was incorrect: the documented catalogue item `type` is `chat-completion`, NOT `openai/chat-completions`. The API capability is represented by `features: ["openai/chat-completion", ...]` and/or `endpoints: ["/v1/chat/completions", ...]`.
- Corrected `listModels` to include entries with `type === "chat-completion"` and a Chat Completions endpoint/feature, excluding Responses-only and non-chat model types.
- Corrected the AI/ML API model probe to use the documented minimal non-streaming request (`model` + `messages`) without `max_tokens` or streaming parameters. This avoids marking a working model unavailable because of optional parameter incompatibility.
- User-provided known-good test shape: POST `https://api.aimlapi.com/v1/chat/completions`, Bearer key, JSON `{"model":"aimlapi/qwen4-35b-a3-uncensored","messages":[{"role":"user","content":"Hello"}]}`.
- User's actual API key was not provided to the assistant; authenticated probe against their account has NOT been run.
- PR #56 was merged with the initial incorrect filter before this correction was added to the branch. Correction commit is on `fix/aimlapi-model-discovery` at `ef6e158f1dee90075df8642fae7d13f53192bb9a`; open a follow-up PR against main.
- The first Vercel preview build compiled and passed TypeScript, then failed during page-data collection because preview environment lacks `NEON_AUTH_BASE_URL`. This is an environment configuration failure, not an AI engine compile error. No successful runtime verification yet.

## AI/ML API discovery hardening (2026-12-07)
- Branch: `fix/aimlapi-discovery-fallbacks`, based on current `main`.
- Confirmed additional failure mode: a bare AI/ML API host URL was normalized without adding the required `/v1` prefix. Model probes and chat requests could therefore target `/chat/completions` instead of `/v1/chat/completions`. `normalizeBaseUrl` now canonicalizes the bare host, `/models`, and pasted full chat-completion URLs to the `/v1` base.
- `buildRequest` and the dedicated AI/ML API probe also canonicalize legacy saved connections whose base URL is still the bare host.
- AI/ML API catalogue parsing now accepts raw arrays and common wrapped shapes (`data`, `models`, `items`, `results`), flexible ID fields, string/object endpoint metadata, explicit chat-completion type aliases, and endpoint/feature capability hints.
- If the public catalogue is unavailable, malformed, or yields no recognized chat models, discovery falls back to authenticated OpenAI-compatible `/v1/models` and `/models` endpoints. The API key is never sent to the public catalogue request.
- The existing minimal AI/ML API probe remains non-streaming and uses only `model` and `messages`.
- Files changed: `lib/ai/engine.ts`, `lib/ai/meta.ts`.
- Vercel preview deployment for the code branch is still pending/queued; the latest code commit is recorded below. Build logs and successful build are NOT YET VERIFIED.
- Authenticated probe with the user's real API key is NOT RUN. Do not claim the target model is verified until the user tests it or supplies a redacted status/body result.
- Next: verify deployment/build; inspect exact HTTP status and redacted error from the user's provider key if the exact manual model ID still fails; only merge after CI/build is green.

- Additional defensive handling: API key input now accepts either the raw key or a pasted `Bearer <key>` prefix without generating a double-Bearer authorization header. Catalog parsing also accepts singular string capability metadata, common `result` wrappers, and alternate `model_id`/`slug` identifiers.
- Latest code commit: `04a9333ca0d066637d34696dc82ae632fee57bf2`. Vercel preview status is pending; do not claim a successful build until the deployment completes.


## Preserve the existing model-connection flow (user clarification, 2026-12-07)
- Keep the current UI and user journey unchanged. Do not add extra setup screens, provider selection steps, or mandatory manual configuration.
- The primary flow remains: user enters API base URL + API key -> app detects provider from the URL -> fetches that provider's model catalogue -> filters compatible chat models -> probes available models -> user selects a verified model.
- Manual Model ID remains an optional fallback only when automatic discovery does not list the desired model; it must not replace or interrupt the normal catalogue flow.
- Added discovery alternatives are defensive fallbacks only: they run when the primary catalogue is unavailable, unrecognized, or empty. They must not reorder or replace a successful primary result.
- Scope of the current hardening remains backend AI model discovery/URL normalization. Keep existing chat UI, settings interaction, and other provider flows intact. Any future changes must preserve Gemini and Anthropic discovery semantics and generic OpenAI-compatible behavior.


## AI/ML API catalog evolution tolerance (2026-12-07)
- Extended the existing metadata parser without changing the connection UI or primary discovery order.
- Model-list arrays, including arrays nested under common response wrappers, now tolerate either object records or string model IDs; model identifiers accept additional common aliases (modelId, model_name).
- Chat classification accepts explicit is_chat_model: true, camel-case chatCompletion type labels, and singular endpoint/capability/task metadata in addition to the documented type, features, and endpoints fields.
- This remains bounded parsing, not a guarantee against arbitrary future API/authentication changes. Unknown or unusable public-catalog formats still fall through to authenticated model-list discovery and optional manual Model ID.
- No dedicated test script exists in package.json; automated build/lint and live authenticated probe remain NOT VERIFIED. Preserve the no-merge gate until Vercel build and runtime verification succeed.
- Latest implementation commit: 5821f4d4e466f9ac086bc33be37144ea1c5d4dad.
