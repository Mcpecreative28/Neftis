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
