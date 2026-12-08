# AGENT_CONTINUITY

# Deployment and skill integration verification — 2026-12-08

- Latest branch deployment: `dpl_781x4tvQhiKN3hrMoRvzs9yztuCa`, state `READY`, URL `https://neftis-cf4d41xs5-ryoga9753-1916s-projects.vercel.app`, commit `7da94cf8852a57877852eb584c46ab642ee56b26`.
- Build logs confirm Next.js compile, TypeScript completion, static page generation (24/24), and route output including `/activity`, `/projects`, `/settings`, `/skills`, and `/connectors`. No build error observed. This verifies build/deployment only, not browser interaction or authentication runtime.
- Browser visual/interaction QA was attempted through the public browser runner but could not start because the Browser Use project has insufficient credits. Public web open also could not access the Vercel preview URL. Therefore visual QA, redirect behavior, and live route interaction remain NOT VERIFIED.
- GitHub combined status for commit `7da94cf` was checked after deployment; record the returned state alongside the build result.
- Skill installation: eight portable KAVETH skills copied to `.agents/skills/`; root `AGENTS.md` added as the agent entrypoint; master skill, quality standard, MIT license, and attribution/pinned upstream commit are in `docs/ai-operations/`; root README links to the workflow.
- The complete upstream 30 playbooks / 1,000 specialist catalogue was not copied into the app repository; Neftis vendors the eight portable skills and core operating standards, and links back to the source for progressive loading.
- External Cognee, Superpowers, and Ponytail services/tools were not installed. Their files are adapters/instructions only and must be connected and runtime-tested separately.
- Branch remains isolated from `main`; do not merge until browser/mobile QA, auth checks, and relevant interaction tests pass. Browser QA is currently blocked by insufficient Browser Use credits.

# Latest continuation — 2026-12-08

- Retried Vercel deployment successfully after the earlier daily deployment quota block. Deployment ID: `dpl_211r3Fy7vSFp46ZtpxPLBgF8m7PK`; branch: `product/neftis-experience-platform`; deployed commit at trigger time: `46a577c4bdd2501c90817ca7ce4f695402637ed7`. It progressed from QUEUED to BUILDING. Final result is pending; this deployment predates the OMNI/KAVETH skills commits and README/AGENTS entrypoint additions.
- Integrated selected portable KAVETH skills from `Mcpecreative28/OMNI-Intelligence-X` into `.agents/skills/`: agent-interop, agent-orchestration, anti-slop-ponytail, cognee-memory, command-router, prompt-crawler, reverse-engineering, superpowers-interop.
- Added `AGENTS.md` as the Neftis agent bootstrap/guardrail entrypoint. It routes agents to `docs/ai-operations/MASTER-SKILL.md` and the minimal relevant skill.
- Added `docs/ai-operations/MASTER-SKILL.md`, `QUALITY-STANDARD.md`, and the upstream MIT license. `docs/ai-operations/README.md` records attribution and pins upstream OMNI commit `732576497aa04edba07554f1994644b76c8511ad`.
- Updated root README with an AI agent workflow section. No external runtime such as Cognee, Superpowers, or Ponytail was installed; their adapters remain instruction-only and must be connected/tested separately.
- The full 30 playbooks and 1,000-specialist catalogue were not copied into Neftis app bundle; only the portable skills and operating standards were installed to keep the repository focused and avoid loading the entire catalogue.
- Latest Vercel deployment result and a deployment for the final skill-integrated commit remain pending. Do not report READY or merge until the deployment is READY and tests/route QA pass.

# Current active workstream — 2026-12-07

- Active branch: `product/neftis-experience-platform`, created directly from `main` at base SHA `6e633f7754bb072d14b2577351664f62c3bc0829`. Target remains `main`; do not merge until verification passes.
- The older branch notes below are historical context and do not change the active branch.
- Added dedicated `/settings` account workspace in `components/dashboard/SettingsPage.tsx` with responsive editorial styling. It persists the existing Neftis preference contract to `nf-prefs` and `nf-think`, which `ChatApp` already reads. Includes response style, user context, custom instructions, reasoning level, max output tokens, and existing assistant behavior toggles.
- `/settings` is authenticated and redirects unauthenticated users to `/login?next=%2Fsettings`.
- Added direct `/skills` and `/connectors` routes using existing `ChatApp` panels; settings shortcuts now point to these routes. Dashboard quick actions also link to the dedicated routes.
- Existing OAuth/email authentication behavior in `components/auth/auth-form.tsx` was inspected and intentionally left unchanged; login/register still use the established Google, GitHub, email/password and email-verification handlers.
- `/activity` continues to read `nf-chats`; `/projects` continues to use device-local `nf-projects`. These are not yet database-synced across devices.
- Files added/changed in this slice: `components/dashboard/SettingsPage.tsx`, `components/dashboard/settings-page.css`, `app/settings/page.tsx`, `app/skills/page.tsx`, `app/connectors/page.tsx`, `components/dashboard/DashboardApp.tsx`.
- Verification status: Vercel build for commit `fdd740d` compiled successfully and TypeScript completed, then failed during page-data collection for `/api/auth/[...path]` because the branch-scoped Neon Auth variables were missing. This is an environment-scope failure, not a TypeScript failure. Build, lint, browser/mobile QA, OAuth flow, and route interaction tests remain NOT VERIFIED.
- Added branch-scoped Preview variables for `product/neftis-experience-platform`: `NEON_AUTH_BASE_URL` and a newly generated unique `NEON_AUTH_COOKIE_SECRET`. The secret is stored as a sensitive Vercel variable and is not written to the repository or exposed in logs. A fresh deployment is required to verify the environment fix.
- A fresh Vercel deployment was requested for the latest branch commit but blocked by the team's `api-deployments-free-per-day` quota (HTTP 402; retry after 24 hours). The existing failed deployment is for older commit `fdd740d`, so it does not verify the newly configured branch variables or the latest commits. No GitHub Actions workflow runs were found for the latest commit.

Historical workstream: `feat/neftis-workspace-layout-dashboard` (created from merged PR #53 commit `3e9effac379533575a0959cf98f5b7b54ab18f89`). Current active branch is recorded at the top of this file. Target: `main`.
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


## Neftis product experience workstream (2026-12-07)
- Dedicated branch: product/neftis-experience-platform.
- Branch was created directly from the current default main ref (base SHA: 6e633f7754bb072d14b2577351664f62c3bc0829). It is not based on numbered/legacy rebuild branches, PR #49, PR #58, or another feature branch.
- Target for eventual review/merge: main. Keep this work isolated and open a dedicated PR only after implementation and checks; do not merge automatically.
- Scope: complete UI/UX and SVG/icon consistency audit; repair nonfunctional buttons, broken navigation, layout/responsive/accessibility issues; dedicated login/register, dashboard, activity, projects, and settings experiences; product performance and reliability; Skills/agent capabilities; plugin and connector architecture; multimodal creation workflows for image, video, and documents/files; and a Cognee-inspired memory graph with per-memory topic-linked SVG visualizations.
- Preserve Neftis' established editorial/product direction: solid surfaces, considered typography, clear hierarchy, tactile custom controls, responsive mobile-first layout; avoid generic gradients, glassmorphism, decorative AI slop, and fake metrics.
- Keep existing model-connection UX intact: Base URL + API Key -> provider detection -> catalog -> compatibility filter -> probe -> select. Do not introduce extra provider setup steps.
- Multimodal generation must be capability-routed through explicit provider/model support and honest unavailable states. Do not claim arbitrary formats or image/video generation unless a connected provider/tool actually supports the requested output. Documents should use format-specific render/export paths and validate generated artifacts.
- Memory graph design must represent real stored memory entities and relationships, not random decorative nodes. SVG visualizations should be generated per memory/topic graph and remain navigable/accessibly labeled.
- Avoid overlapping lib/ai/engine.ts changes with the separate AI/ML API discovery PR #58; coordinate or rebase/cherry-pick only after that PR is reviewed/merged. This branch starts from main to keep review history clean.
- Initial repository audit: main already contains /dashboard and /settings routes plus components/dashboard; the current task is to inspect whether these are complete, authenticated, and independently designed—not assume they are absent. Login/register route groups already exist under app/(auth).
- Verification gates: run lint/build and targeted route/component tests where available; test mobile and desktop layouts and every visible action; inspect SVG rendering; verify auth gating and data persistence; verify provider capabilities with actual supported integrations. Do not merge if CI/build, auth, or critical interaction checks fail.
- Owner language: Indonesian. Source code, commit messages, and technical docs: English.


## First implementation slice (2026-12-07)
- Added dedicated /activity and /projects routes on the isolated product branch.
- Activity lists existing nf-chats records and links each item back to its chat. It does not fabricate server analytics or claim cross-device sync.
- Projects supports create/list/delete using the browser's nf-projects local storage key; this is device-local persistence pending a future authenticated database-backed project model.
- Added Activity and Projects navigation links to the account dashboard.
- Added responsive shared workspace frame with mobile navigation for the new routes.
- Files: components/dashboard/WorkspacePages.tsx, components/dashboard/workspace-pages.css, app/activity/page.tsx, app/projects/page.tsx, components/dashboard/DashboardApp.tsx.
- Verification: no local build/lint/browser test has been run through the current GitHub editing workflow. Treat TypeScript/build, auth redirects, mobile layout, and localStorage behavior as NOT VERIFIED until CI/preview checks run.


# Assistant setup UX refresh — 2026-12-08

- Reworked the shared setup panel into a five-stage navigation flow: Personality → Connectors → Skills → Plugins → API & Models. The active stage is identified accessibly and each stage links to its dedicated route.
- Personality now uses clearly described response-style presets plus separate user-context and custom-instruction fields. It continues to persist through the existing `nf-prefs` contract consumed by ChatApp.
- Connectors now explains the MCP endpoint/token → tool discovery flow before the existing connect/manage interface. Existing connector behavior and state contract are preserved.
- Skills now explains that enabled skills are added to the assistant context. Existing create/edit/enable/delete and AI-assisted instruction sharpening behavior is preserved.
- Plugins now explicitly distinguishes the three existing built-in assistant context behaviors from third-party plugins; it does not falsely present them as an external plugin marketplace. External MCP integrations remain under Connectors.
- API & Models now has a visible four-step connection explanation while preserving the existing Base URL + API key → provider/model discovery → verification → model selection implementation. Manual model ID remains optional.
- Added dedicated `/personality` and `/plugins` routes. Updated Settings capability links and workspace labels.
- UI changes are committed on `product/neftis-experience-platform`; no merge performed. Build, browser/mobile interaction QA, auth behavior and runtime connector/API verification remain NOT VERIFIED pending a fresh Vercel build and browser QA capacity.

- Follow-up: simplified `/settings` into a single setup hub linking to Personality, Connectors, Skills, Plugins, and API & Models. Removed duplicated Personality and assistant-behavior controls from Settings so each configuration has one canonical screen. Existing preference storage remains owned by ChatApp's `nf-prefs` / `nf-think` contract.


# Assistant configuration overhaul — 2026-12-08 (follow-up)

- Replaced the rigid numbered setup stepper with a compact horizontal settings workspace navigation and a shared content layout. Added responsive styling for mobile/desktop and consolidated the visual system for controls.
- Personality studio now has 12 response-style presets (balanced, warm, concise, professional, playful, tutor, engineer, analyst, creative, researcher, mentor, storyteller), persistent user context, custom system instructions, a structured prompt builder, and response preference toggles. ChatApp system prompt maps the added presets.
- Skills library now supports manual skill creation/editing/activation, AI instruction refinement, text/Markdown-style document imports, PDF-to-skill extraction through the configured model, and public GitHub repository import.
- Added authenticated `POST /api/skills/import`: validates github.com repository URLs, reads the recursive Git tree, imports unique `SKILL.md` files from `skills/`, `.agents/skills/`, and `.claude/skills/`, with per-file and aggregate size limits. Chat composer recognizes `/skills install <github-url>` and natural-language variants such as `install skills dari repo github ini <url>`. Imported skill content is marked as user-installed/untrusted configuration in the system prompt.
- Plugins page now manages real tools rather than only assistant preference toggles. Added four built-in runtime tools: safe arithmetic calculator, current date/time and IANA timezone, JSON validation/formatting, and text statistics. Tools are enabled individually and passed through both direct chat and background jobs.
- Added Gemini function-calling request/response handling and Gemini tool-result turn serialization so the same built-in/MCP tools can be used on Gemini routes.
- Connectors UI now documents MCP HTTPS endpoints and supports Bearer, X-API-Key, or no authentication. It supports discovery refresh, individual tool enablement in Plugins, and connector-level enable/disable. The MCP runtime propagates the selected auth mode.
- Added/filled icon glyphs and fallback rendering; replaced the old switch appearance with a solid, theme-aware switch.
- Existing API/model Base URL + key discovery/verification flow remains intact.
- **Not implemented yet:** server-side account sync for API credentials, MCP credentials, skills, and personality settings. Current Neftis client still persists these values in localStorage; this is not acceptable as the final secure multi-device credential vault. Direct OAuth connector flows, arbitrary custom auth headers, OpenAPI connector import, a third-party plugin marketplace, DOCX extraction, and broader native plugin catalog are also not implemented; current external connector support is MCP with Bearer/X-API-Key/none.
- **Verification:** no repository test suite or GitHub Actions workflow is present in this branch. Local build could not run because the container cannot resolve github.com. The last visible Vercel preview deployment is still an ERROR on older commit `70475753`; Vercel deployment/log API calls returned 403 Forbidden, so the latest branch head has NOT been deployed or build-verified. Do not merge. Browser/mobile QA NOT RUN.
- Latest reviewed branch head before this note: `68b1b83421110c072992ff91d37c21ce1710c381`. Branch remains `product/neftis-experience-platform`, ahead of `main`; no PR/merge.

- Correction to the preceding note: the actual code head before this continuity-only commit was `4c3a8a0c6c79b3f00f20f21747f426ce2738dab3` (not `68b1b834...`). This code head includes the MCP Bearer / X-API-Key / no-auth selector propagated through connection discovery and runtime tool execution. Current branch HEAD is `05af89b8a20ac54f512a44032f17bcd8d53f3980` (docs-only continuity update).

- Deployment/status clarification: GitHub's combined commit status for the configuration code head `4c3a8a0...` reports Vercel failure with target URL containing `upgradeToPro=build-rate-limit`. The deployment card also says `npm run build` exited with 1, but the Vercel event/log API returns 403, so the actual compiler output cannot be inspected. Treat this as a Vercel build-rate-limit/access blocker, not a confirmed TypeScript failure. Latest preview remains an older deployment; current HEAD is not deployed.


# Dashboard, thinking and AI task prefixes — 2026-12-08

- Rebuilt the account dashboard around the app's shared theme tokens instead of a separate fixed light/dark palette. The overview now surfaces recent conversations, verified selected-model availability, provider-reported token totals, active skills/tools, current personality and thinking mode, plus direct setup routes. Added compact mobile workspace navigation and responsive assistant-setup cards.
- Dashboard counters remain explicitly device-local because chat history, skills and connector configuration are currently stored in localStorage. Token totals include only provider-reported usage; no synthetic account-wide analytics are shown.
- Added a reusable per-message AI task-prefix system with 14 modes: Explain, Code, Research, Debug, Code review, Plan, Summarize, Translate, Creative, Tutor, Compare, Test design, Architecture and Prompt design. Users can select a mode from the composer or use slash commands such as `/code`, `/research`, `/debug`, and `/architect`. The selected prefix is stored with the user message and included in the system context for that request, so retries/regeneration retain the chosen mode.
- Added an Adaptive thinking option. New chats default to Adaptive; Anthropic/Gemini leave reasoning depth to the provider defaults, and OpenAI-compatible non-native routes receive a concise adaptive-depth instruction. Explicit Off/Light/Balanced/Deep/Maximum controls remain available and are mapped to provider-specific budgets/effort where supported.
- Redesigned the thinking/activity disclosure as a compact timeline with live state, completed/failed steps and durations. Raw provider reasoning text is no longer sent in thinking events or displayed in the UI; the interface reports real execution activity rather than exposing private chain-of-thought.
- Fixed the composer control row's duplicate spacer and added responsive styling for the AI-prefix selector and reasoning timeline.
- Relevant files: `components/dashboard/DashboardApp.tsx`, `components/dashboard/dashboard.css`, `components/chat/ChatApp.tsx`, `components/chat/think.tsx`, `components/chat/types.ts`, `components/chat/i18n.ts`, `components/chat/extras.css`, `lib/ai/engine.ts`, `app/api/chat/route.ts`, `workflows/chat.ts`.
- Verification: static source review performed for prefix parsing, prefix-to-system-prompt propagation, provider-level Adaptive mapping, route validation defaults, registered icon names, and removal of raw reasoning from emitted activity events. No local TypeScript/build/browser test has been run. GitHub Actions returned no push workflow runs for the latest commit. GitHub combined status for branch head `a2fbaace9d25607d33804e6db62525ec898cfdcd` reports Vercel failure with target URL `upgradeToPro=build-rate-limit`. The latest accessible Vercel READY deployment is still older commit `d2304a4b84174628d87cdafe7921de517057286c`; it does not contain these dashboard/prefix/thinking changes. Current branch head is NOT build-verified or browser-verified. Do not merge.
- Branch remains `product/neftis-experience-platform`, ahead of `main`; no PR/merge.

# Multimodal workspace and model routing — 2026-12-08

- Added `/providers` as the API-connection workspace and repurposed `/models` as the dedicated Model Library. API connection cards now link to the model library instead of presenting each model list inline; the chat header retains a compact quick model selector.
- Model Library groups verified chat models by provider, shows discovered-but-unverified models separately, allows a verified model to become the active model, and stores task defaults in browser-local `nf-model-routing` for chat, code, research, image, video, music, and document tasks. ChatApp reorders verified provider routes according to the matching task preference while retaining fallback routes. Preferences are device-local.
- Added authenticated `/memory` workspace graph based on existing browser-local conversations, projects, enabled skills and selected models. Edges are derived from shared terms between stored records. This is a local relationship visualization, not semantic embedding memory, a Cognee runtime, or cross-device persistence.
- Expanded task prefixes to 49 modes. Markdown response guidance now encourages appropriate headings, selective bold, lists, tables and code blocks without forcing a fixed template.
- Added browser-side artifact workflows: SVG/PNG images, animated SVG-to-WebM video rendering, Markdown-to-DOCX/PDF, Markdown-table/CSV-to-XLSX, and generated-score-to-WAV synthesis. WAV is a simple monophonic oscillator renderer (sine/triangle/square/sawtooth), not studio-quality audio or provider-native music generation. WebM rendering depends on browser MediaRecorder support. AI-generated file content must follow `lib/ai/file-guide.ts`.
- Added five real Neftis built-in tools: unit conversion, Base64 encode/decode, URL parsing without network access, SHA-256, and HEX-to-RGB/HSL conversion. Plugins panel now exposes nine built-ins total; new tools are opt-in and must be enabled in Plugins before the model can call them.
- Expanded Personality with Architect, Security, Editor, Strategist, Scientist, Coach and Minimalist presets.
- Projects now allow conversations to be attached/detached through `chatIds` in local `nf-projects`. Existing project data remains backward-compatible because the field is optional.
- Fixed Dashboard's `LocalConnection.models[].id` type after the first preview build exposed TS2339 at lines 60 and 78. The failing deployment was for the earlier commit `cb824086`; this correction is included in later commits.
- Verification: Vercel deployment `dpl_G1hXUmtgUQM5EUR2HSg1JqXMiqPi` compiled successfully but failed TypeScript on the older dashboard model type. The type was fixed afterward. Latest branch status for commit `6257a30` reported Vercel failure with a build-rate-limit upgrade URL; no new successful deployment has verified the subsequent changes. GitHub Actions push runs for that commit returned none. Browser/mobile QA and runtime tests remain NOT VERIFIED.
- Branch remains `product/neftis-experience-platform`; do not merge or report deployed until a fresh build, route checks, media artifact checks, model-routing checks, and mobile/desktop browser QA pass.

## Final static review — 2026-12-08

- Latest code/documentation branch head before this continuity update: `3748a7a55fec77d3bd0c890fe0f9808242d77141`.
- Follow-up fixes after the first Vercel failure: corrected Dashboard model typing; corrected WAV renderer line separation; corrected file-guide and workspace navigation markup; aligned all nine built-in tool names with `builtinMap` dispatch IDs; and connected explicit project-chat and chat-model usage links in the Memory Network.
- Static consistency checks: 49 unique prefix keys all match the slash-command character set; no duplicate prefix or Personality style keys; all icons in the new dashboard/model/memory pages are registered; built-in tool IDs match their runtime dispatch names; no unknown icon names were introduced by the new work.
- Build evidence remains unchanged: the only available deployment is the older failed build for commit `cb824086` (Dashboard model type error, now corrected). For latest commit `3748a7a`, Vercel status still reports the team's `build-rate-limit` failure URL and no deployment was found. GitHub Actions push runs returned none. Local build was NOT RUN because the execution environment could not resolve github.com; browser/mobile QA remains NOT VERIFIED.
- No PR created and no merge performed. Keep branch isolated until a fresh successful Vercel build and runtime/browser verification are available.

## Plugin, connector and voice workspace pass — 2026-12-08
- Current branch: `product/neftis-experience-platform`; PR #59 targets `main`: https://github.com/Mcpecreative28/Neftis/pull/59.
- Plugins panel is now a searchable, category-filtered catalog with distinct built-in and connected MCP tools, per-tool enablement, and available/enabled/connected counts.
- Added server-side built-ins: UUID v4 generation, URL slug generation, ISO/Unix timestamp conversion, and cryptographically secure random integer generation. Existing calculator, date/time, JSON, text, unit, Base64, URL, SHA-256 and color tools remain available.
- Connector directory now includes official GitHub remote MCP and Linear remote MCP templates with prefilled endpoint URLs, authentication mode, and official setup documentation. Current connection UI supports Bearer and X-API-Key headers; interactive OAuth authorization is not implemented, so do not advertise OAuth-only servers as connectable.
- Composer voice/send control is adaptive: microphone is shown when the input is empty or recording is active; send replaces it once text or attachments are ready. Recording can be stopped using the same control.
- Added animated SVG liquid assistant orb for assistant responses; active state accelerates the liquid motion and reduced-motion preferences disable the animation.
- Build investigation: Vercel deployment `dpl_CPx1zoeyWP7HZ1vNjUhjjL2m9bqg` for commit `e6cfaf8` compiled Next.js successfully, then TypeScript failed at `components/dashboard/MemoryNetworkPage.tsx(29,58)` because the local connection storage type omitted optional `on`. Corrected the type in commit `339a40ca30826ef607066106ee743091e62a64d5`.
- A new deployment is not yet available: GitHub commit status reports Vercel `Deployment rate limited — retry in 24 hours` with target `upgradeToPro=build-rate-limit`. The previous failed deployment is not proof of the corrected commit.
- Browser/mobile interaction QA remains NOT RUN. Local clone/build was unavailable in the current execution environment because GitHub DNS/network resolution failed. Do not claim the latest code builds or visually passes.
- PR #59 is open, not merged. Do not merge until a fresh Vercel build passes and browser/mobile checks are completed. PR contains the full accumulated Neftis experience branch (180 commits / 52 changed files), not only this latest UI slice; review the full diff before merge.
- Known product limitation: Projects, activity, skills, connector credentials, preferences, and memory graph inputs are currently browser-local unless otherwise noted. They are not yet a durable cross-device memory/database system.


## OMNI skills and connector directory expansion — 2026-12-08
- Extended the GitHub skill importer to recognize portable `SKILL.md` files, the OMNI `MASTER/SKILL.md`, and Markdown domain playbooks under `PLAYBOOKS/`. It deduplicates mirrored skill files by Git blob SHA, caps imports at 48 files / 360 KB, limits each source file to 24 KB, and downloads in batches of six.
- Added a one-click **Install OMNI pack** action to the Skills panel. The OMNI repository currently contributes 8 unique portable skills, 30 domain playbooks, and 1 master orchestrator (39 unique documents in the root import path, subject to the import size/count caps). The 1,000 specialist identifiers remain a catalogue, not 1,000 separate installable files.
- Expanded the connector directory from 2 to 6 remote MCP templates: GitHub, Linear (read-only endpoint), Supabase (read-only URL preset), Context7, Upstash, and DeepWiki. Templates prefill endpoint and auth mode and link to vendor documentation. Current Neftis MCP transport accepts Bearer, X-API-Key, or no-auth headers; OAuth browser authorization is still unsupported, so OAuth-only services are intentionally excluded.
- Safer defaults: Linear and Supabase templates start read-only; Upstash guidance recommends a read-only key; DeepWiki public repository access requires no token. User credentials are not embedded in source code.
- Verification: source-level anchors and expected template/importer changes were inspected through GitHub file reads. Runtime import, MCP live handshakes, local build, and browser/mobile QA are NOT RUN. Vercel build-rate limit remains the known release blocker; PR #59 remains open and unmerged.

- Follow-up source review fixed escaping in the OMNI importer filename and NUL-byte checks (commit `0acb88821b112f6c7292a3c4521aac034c119c41`). The importer now uses the intended Markdown extension and word-boundary normalization regexes. This is a source inspection, not a runtime test.
- Vercel deployment lookup for the current branch returned 403 Forbidden from the connected Vercel integration. Do not retry unchanged; the previously observed Vercel build-rate-limit status remains the last known CI result.


## MCP connector expansion — 2026-12-08
- Expanded the Connectors directory from 6 to 9 endpoint templates: GitHub, Linear read-only, Supabase read-only, Context7, DeepWiki, Upstash, Neon, Firecrawl and Google Maps.
- Added Neon remote MCP with organization/project-scoped Bearer API key support; Firecrawl keyless hosted endpoint (free-tier search/scrape/parse only, rate-limited); Google Maps Experience agent tools endpoint using the exact `X-Goog-Api-Key` header.
- Extended persisted MCP auth union, API route validation, chat request parsing and MCP runtime header injection for `x-goog-api-key`. Existing Bearer, X-API-Key and no-auth modes remain supported.
- Source checks confirmed all nine connector IDs and Google custom-header handling in the UI, connector discovery route, chat route and MCP runtime. No live handshakes, build, or browser QA were run; connector availability can vary by account, plan, region and service access.
- Official endpoint/auth references reviewed: Neon API-key hosted MCP (https://github.com/neondatabase/mcp-server-neon), Firecrawl hosted keyless/API-key MCP (https://github.com/firecrawl/firecrawl-mcp-server), Google Maps Experience agent tools (https://developers.google.com/maps/ai/maps-experience-agent-tools).
- OAuth-only Figma, Cloudflare, Sentry and Atlassian interactive flows remain out of the connectable directory until Neftis implements MCP OAuth authorization; do not claim they are supported by static Bearer headers.
- Branch remains `product/neftis-experience-platform`; PR #59 remains open and unmerged. The Vercel status was previously blocked by the deployment-rate limit; re-check before merge.


## Connector directory and individual integration pages — 2026-12-08

- Replaced the /connectors route's legacy embedded settings panel with a dedicated responsive integration workspace in components/connectors/ConnectorHub.tsx and components/connectors/connectors.css.
- Added a curated catalogue in lib/connectors/catalog.ts: exactly 100 unique entries (9 with official remote MCP endpoint/auth presets; 91 directory-only entries). Directory-only entries are explicitly labeled and do not claim verified MCP support or fabricate endpoints. Each entry includes a category, concise description and official website; the nine ready entries also include endpoint, auth mode, credential guidance, docs link and safety note.
- Added /connectors/[slug] detail pages. Each service detail view shows integration status, category, description, website/docs links, connection type/authentication, endpoint where verified, saved instances and discovered tool counts.
- Hub now includes searchable/category-filtered cards, directory/ready/connected/tool counters, connected instance management, pause/enable, refresh discovery, disconnect, and per-tool enablement. Detail pages expose the matching connection instances and tools.
- Existing nf-mcps localStorage format remains compatible. Saved MCP credentials and connection records are still device-local; they are not yet stored in a secure cross-device account vault. /api/mcp remains authenticated; the new UI handles 401 responses with a sign-in message.
- Static catalogue check: 100 total entries, 100 unique IDs, 9 ready templates, 91 directory entries. Source-level review performed for route wiring, dynamic params handling, template-to-connect flow, refresh, per-tool toggles and legacy localStorage compatibility.
- Build, TypeScript, live MCP handshakes and browser/mobile QA are NOT RUN. Vercel build-rate-limit has previously blocked fresh previews; re-check current status before merge. PR #59 remains open and unmerged. Keep unmerged until build and browser/mobile QA pass and PR #58 overlap is reconciled.

- Integration shell correction: both /connectors and /connectors/[slug] now render through ChatApp so the existing Neftis navigation, auth/session handling, theme and shared workspace shell remain intact. ConnectorHub is controlled by ChatApp's existing mcps state; the existing nf-mcps persistence and Plugins tool state stay synchronized. The saved McpServer type now carries optional catalogId so detail pages can associate manually configured instances.


## Connector hub state ownership correction — 2026-12-08

- Follow-up audit found that ConnectorHub accepted the shared `servers` and `setServers` props but shadowed them with a private empty React state. This broke the documented shared-state contract: connections created or changed in the connector hub were not guaranteed to appear in Plugins, and existing MCP connections could appear missing.
- Corrected `components/connectors/ConnectorHub.tsx` to consume the controlled `servers` and `setServers` props from ChatApp. ChatApp remains the single owner of MCP connection state and the existing `nf-mcps` persistence effect.
- Normalized two directory source IDs (`monday`, `postmark`) by removing leading whitespace. The catalog mapper already trimmed IDs at runtime; this makes source identifiers canonical as well.
- Static source review confirms ChatApp passes `mcps` / `setMcps` into ConnectorHub and PluginsPanel uses the same state. This change has not yet been built or exercised in a browser.
- Security follow-up: MCP tokens are still included in the browser-local `nf-mcps` state and in chat request payloads. Do not describe connector credentials as encrypted, server-stored, or cross-device. A proper account vault requires an authenticated user ID, encrypted database persistence, a migration, secret-free client records, and server-side credential resolution for chat/tool calls. This has not been implemented.
- The connector state fix commit is `ec7de57aad6ebdfa644fa2bfb6c3577b4ec85bb2`; catalog cleanup is `363f06a8fd14c593cbdd9d812f8dd23fe3386497`; latest continuity commit is `e3244fda5287334245b6defc401a5fa6e12973e2`. Build, TypeScript, MCP handshakes, and browser/mobile QA remain NOT RUN; PR #59 remains unmerged. The latest PR metadata reports `mergeable: false`; inspect the branch/base conflict before any merge attempt.


## AI/ML API PR #58 reconciliation — 2026-12-08

- Reconciled the non-overlapping behavior from PR #58 into this branch without replacing PR #59's newer AI runtime changes. Updated `lib/ai/engine.ts` and `lib/ai/meta.ts` on `product/neftis-experience-platform`.
- Preserved PR #59's Gemini function-call parsing/turn serialization, Auto reasoning level behavior, and suppression of raw reasoning deltas. Ported PR #58's Bearer-prefix normalization, AI/ML API `/v1` base normalization, robust catalogue row/capability parsing, public catalogue request without the user's key, and authenticated model-list fallbacks.
- Static source assertions passed for all nine invariants: Bearer normalization, AI/ML base normalization, flexible model rows, keyless public catalogue request, authenticated fallback, Gemini function-call parsing, Gemini tool-turn serialization, reasoning-delta redaction, and AI/ML `/models` URL normalization.
- This is source-level verification only. No TypeScript/build/test execution or authenticated AI/ML API probe was run. PR #58 remains open; do not merge either PR until the combined branch is built and tested. PR #59 currently reports `mergeable: false` from GitHub metadata; compare API reports it is ahead of `main` with zero commits behind, so inspect the live PR mergeability/check state again before attempting a merge rather than assuming a code conflict.
- Latest AI reconciliation commit: `c3013e11215f821e6daa24fd6d9eb6e47b0a7ecd`; follow-up for legacy `/models` base URLs: `4f06eabed853388be1c46021a1b12d1aa9093a1b`. Vercel status remains blocked by deployment build-rate limit; GitHub Actions reports no workflow runs for the inspected head.


## MCP credential vault implementation — 2026-12-08

- PR #59 branch now includes an account-scoped MCP credential vault using AES-256-GCM. Each record stores ciphertext, 96-bit random IV, authentication tag and key version; AEAD additional authenticated data binds the ciphertext to the owning user ID and connection ID.
- Added `mcp_connections` Drizzle schema and SQL migration `migrations/0002_mcp_credential_vault.sql`, plus `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` server-only configuration.
- Added authenticated list/create/update/delete/refresh APIs. Database queries are scoped by the authenticated user ID. API responses contain connection metadata and discovered tool schemas only; they never return stored credentials.
- Chat requests now send only MCP connection IDs and selected tool names. The server resolves owner-scoped records, intersects requested tools with the server-side allowlist, decrypts credentials only in the server runtime, then invokes MCP tools.
- Removed `nf-mcps` browser persistence and clear legacy browser-local MCP records on app initialization. Connector Hub uses server APIs for connect, refresh, enable/pause, tool toggles and disconnect. The legacy panel was also updated to use the vault API.
- Added request-origin checks for MCP mutations, strict HTTPS URL validation and existing guarded DNS resolution to reduce SSRF exposure.
- **Not yet production-enabled:** apply the SQL migration and set `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` in Vercel Development/Preview/Production before using the vault. Generate with `openssl rand -base64 32`; keep it outside GitHub and back it up securely. Losing the key makes existing encrypted credentials unrecoverable.
- **Remaining security scope:** BYOK provider keys are still held in browser-local `nf-conns` and sent with chat requests; they have not yet been moved into a server-side vault. Per-user rate limiting/quotas, database RLS strategy, key rotation tooling, live MCP probes, TypeScript/build tests and browser/mobile QA are not verified.
- Do not merge until the migration/configuration path, BYOK key handling, fresh build, automated checks and account-isolation tests are reviewed. Do not claim production-secure or fully hardened yet.


## AI provider credential vault implementation — 2026-12-08

- Extended the account credential vault to BYOK AI providers. Added `ai_connections` Drizzle schema and `migrations/0003_ai_credential_vault.sql`; AI provider keys use AES-256-GCM with a fresh 12-byte nonce and AAD scoped to the user and connection ID.
- `POST /api/verify` now verifies a submitted provider key, stores it encrypted server-side and returns safe connection metadata only. `GET /api/verify` lists only the signed-in user's records. Retest resolves the stored key by owner; `PATCH/DELETE /api/verify/:id` update or revoke owner-scoped records.
- Chat payloads now include only AI connection IDs and verified model IDs. The chat route resolves provider URL/key/model from the authenticated user's vault and rejects unverified models. Raw provider keys are no longer read from or persisted to `nf-conns`; the old localStorage key is cleared on application initialization.
- Updated ModelsPanel to create, retest, rename, enable/disable and delete server-stored AI connections. Updated Model Library and Dashboard to load safe metadata from the account APIs and persist selected model state server-side.
- Both AI and MCP vaults share `NEFTIS_CREDENTIAL_ENCRYPTION_KEY`. Apply migrations `0002_mcp_credential_vault.sql` and `0003_ai_credential_vault.sql` and configure the same 32-byte base64/hex key in Vercel before using either vault.
- Security coverage is improved but not complete: no key rotation workflow, distributed rate limiting, account quota enforcement or database RLS policy has been implemented. Live DB, provider and MCP integration tests, TypeScript/build checks and browser/mobile QA remain NOT RUN. The local environment could not resolve github.com for a clone/build attempt. Hold PR #59 until CI and account-isolation verification pass.


## Additional hardening and CI follow-up — 2026-12-08

- Added per-account connection caps: 8 AI provider connections and 6 MCP connections.
- Added response-size limits to provider catalogue/probe/balance requests, streamed AI responses and MCP JSON-RPC responses. MCP tool names are validated; descriptions and schemas are size-bounded; malformed or oversized schemas are skipped.
- Added request body size and same-origin checks to the chat execution route. MCP endpoint query parameters that resemble credentials are rejected.
- GitHub Actions initially caught a malformed random-range condition and React Hooks lint violations in existing/new components. Fixed the parser error, moved ref reads out of render, deferred browser-storage hydration, corrected event helper naming and internal auth navigation. CI was re-triggered on the latest branch head; latest result still pending at the time of this note.
- Neon SQL migration was validated on a disposable temporary branch and the temporary branch was deleted. No production/default Neon branch was modified.
- Vercel environment-variable inspection returned an access error; no secrets were created or overwritten. Deployment key setup remains a user-side prerequisite.


## Database-backed rate limits — 2026-12-08

- Added `api_rate_limits` schema and `migrations/0004_api_rate_limits.sql`.
- Added an atomic PostgreSQL upsert counter with fixed windows, shared across app instances. Current limits: chat 20/min per account; AI provider creation 10/hour; AI retest 20/min; MCP connection creation 10/hour; MCP refresh 20/min.
- The SQL migration and two sequential counter increments were tested on a disposable Neon temporary branch; it returned counts 1 then 2. The temporary branch was deleted with apply_changes=false; no project/default database was modified.
- This does not replace IP-level Cloudflare edge limits or usage/token quotas. The app-level account caps remain 8 AI connections and 6 MCP connections.
- Deployment now requires migrations 0002, 0003 and 0004 plus NEFTIS_CREDENTIAL_ENCRYPTION_KEY. None of these migrations have been applied to the database used by Vercel.


## Final security implementation notes — 2026-12-08

- MCP discovery now uses 15-second request timeouts, validates remote server/tool names and schema object types, deduplicates tool names, limits discovery to 80 tools, caps descriptions/schemas, and labels remote metadata as untrusted. MCP tool-call arguments are capped at 64 KB.
- Chat system instructions explicitly treat connector descriptions, schemas and tool results as untrusted external data.
- AI provider discovery/probe/balance and streamed chat responses have explicit response-size caps.
- Credential encryption accepts NEFTIS_CREDENTIAL_ENCRYPTION_KEY, with AI_CREDENTIALS_ENCRYPTION_KEY as a compatibility fallback. Never overwrite an existing valid key without a re-encryption plan.
- Database-backed per-account rate limits are applied to chat, AI connection creation/retest and MCP connect/refresh. SQL counter increments were tested on a temporary Neon branch (counts 1 then 2), and the temporary branch was deleted.
- GitHub Actions run 47969794499 completed successfully on head 5f79a9983faf809e6f58b840b7abdf8bfafeac40: dependency install, lint and production build all passed.
- Vercel team access was approved. Environment names were inspected without exposing secret values. Added Preview-only DATABASE_URL (least-privilege neftis_app role) and NEFTIS_CREDENTIAL_ENCRYPTION_KEY for git branch product/neftis-experience-platform. No Production environment variables were changed.
- Created Neon branch neftis-pr59-vault-preview from neftis-ai-root-preview (branch br-aged-meadow-bi36sdx4), applied migrations 0002, 0003 and 0004 there, and verified tables plus neftis_app grants. Vercel Preview DATABASE_URL points to that isolated branch. The project's default/Production database was not modified.
- PR #59 remains open and unmerged. Merge is blocked pending CI/build success, environment key confirmation, migration application to the correct Neon branch, Vercel preview success and account-isolation/runtime QA.

- Preview deployment may still be blocked by Vercel's previously reported build-rate limit; the new environment variables take effect on a fresh deployment. Production database branch and production encryption key remain to be confirmed/configured before merge.

- The preview branch and Vercel preview environment were configured successfully. Production remains untouched because the Production DATABASE_URL target branch could not be confirmed from the secret value. Vercel's Preview deployment status still reports the team's build-rate limit.


## Neftis UI/UX correction and workspace features — 2026-12-08

- Removed the duplicated horizontal setup-page navigation from the shared Panel component. Configuration pages now use the app's primary navigation rather than embedding another page switcher in every screen.
- Removed the visible “General AI” task dropdown from the chat composer. Task-specific prompts remain available through slash commands (for example /code, /research, /explain) and are no longer occupying permanent composer space.
- Unified the composer voice/send control: an empty composer shows one microphone action; text or attachments switch that same position to Send; active generation switches it to Stop. The previous simultaneous microphone + send controls are removed.
- Improved responsive Personality preset layout, Skills import controls, and composer sizing for narrow mobile viewports.
- Added a Save to artifacts action to generated file cards and a new /artifacts library route. Artifacts are currently saved in browser-local nf-artifacts storage; cross-device sync and project-scoped artifact storage are not implemented.
- Added persistent project instructions to local project records and displayed them in the Projects workspace. These instructions are not yet injected into chat context; project-aware chat routing/context is still pending.
- Removed the extra mobile horizontal page-switch strip from the standalone workspace frame. The brand link still returns to Dashboard; mobile navigation needs a dedicated, consistent workspace menu.
- API credential management is labeled API keys in the chat workspace. /providers remains the dedicated credential-management route; /models remains the separate model library.
- Verification status: source transformations were applied to the branch and files were re-read. Fresh Vercel deployment, lint/build, runtime interaction, visual mobile QA and accessibility checks are NOT RUN for these latest commits. Do not merge until fresh CI/build and phone QA pass.


## Project-aware chat and built-in plugin expansion — 2026-12-08

- Projects can now be selected from the chat sidebar. Opening a project from the Projects page passes its ID into the chat route; project name, description and saved instructions are included in the assistant system context, and new conversations are linked to that project in local project metadata.
- Expanded the actual built-in runtime and plugin catalogue from 13 to 21 tools. Added text case conversion, URL component encoding, HTML escaping, date difference, locale-aware number formatting, list sorting, Markdown heading extraction and WCAG contrast calculation. Each new entry has a matching server-side execution branch and schema; these are not directory-only placeholders.
- Updated the top-right account action to use the dashboard glyph and tightened the Plugins hero layout for narrow screens.
- Projects and artifacts still use browser-local storage. Project context and conversation association do not sync across devices, and saved artifacts are not yet stored in Neon. This is a functional first iteration, not a full cloud-synced Claude Projects equivalent.
- Fresh CI/build and browser interaction checks are pending for this exact head. Do not merge until those pass.


## Navigation and connector interaction follow-up — 2026-12-08

- Added one compact mobile workspace menu in the shared standalone workspace frame, replacing the removed horizontal tab strip. It links to the existing workspace destinations without duplicating page tabs inside each page.
- Removed the redundant “Integration hub” self-link from the connector directory header. Connector cards remain full-card Next.js links, with explicit focus-visible styling for keyboard interaction.
- Updated connector status wording to reflect account-scoped saved connections rather than claiming they are device-local.
- This follow-up has not yet received a fresh CI run, Vercel build, or authenticated interaction QA. Browser Use verification remains unavailable due to exhausted Browser Use credits; public web open could not access the Vercel preview. Treat visual/interaction QA as NOT RUN.

- Project instructions are explicitly labeled as user-provided context in the chat system prompt, not trusted higher-priority policy.

- Renamed the provider credential screen to API keys and simplified the provider-detection description; the existing account-vault management actions remain in place.


## Latest verification — 2026-12-08

- Latest PR #59 head: 139b6e964555258e8a5e6b9e0f291428ccc1753e.
- Vercel Preview deployment dpl_F9ww9tvJQS7TN1F4dPjRSSbCS4r6 for that exact head completed with READY; Next.js production build, TypeScript, static generation and output deployment succeeded. Preview URL: https://neftis-i7hxl33m6-ryoga9753-1916s-projects.vercel.app.
- GitHub Actions Neftis CI run 48046629078 was still pending and had not exposed jobs at last check. The earlier run 48045968371 passed lint and production build, but it was for an earlier commit. Do not claim CI passed on the latest head until run 48046629078 completes.
- Browser Use visual verification could not run because the Browser Use project had insufficient credits; public web open also could not access the Vercel preview. Mobile visual QA and authenticated interaction tests remain NOT RUN.
- PR #59 remains open, unmerged, and mergeable=true at the latest metadata refresh. Production remains unchanged. Do not merge until current CI and visual/runtime QA gates pass.


## UI/UX redesign pass — 2026-12-08

- Applied the relevant UI UX Designer playbooks: all-in-one product design, heuristic audit, redesign, SaaS dashboard, mobile-first, layout/grid hierarchy, component states, design-system foundations, typography/color, information architecture, UX writing, motion, accessibility, usability QA and design-to-code.
- Reworked configuration page hierarchy and responsive behavior: Personality presets become a two-column selection grid on phones, with a full-width detail panel; toggles stack cleanly; Skills import controls stack; Plugins metrics/cards/search/filters use consistent sizing and responsive grids; all interactive controls receive visible focus rings and minimum touch sizing.
- Removed the second microphone control from the composer. The microphone/send/stop action now occupies one consistent position; attachment remains separate.
- Refined connector directory card dimensions, hover/active states, focus visibility, mobile filters and detail summary layout. Directory cards remain ordinary route links to `/connectors/[slug]`.
- Workspace navigation now includes Artifacts; credential label is consistently “API keys”. The `/artifacts` page and project instructions were added in the preceding commits.
- Existing warm neutral palette and terracotta accent are retained; spacing and component radii are normalized rather than introducing an unrelated visual theme.
- Verification: GitHub Actions run 48048376159 completed successfully (lint + production build). Vercel Preview deployment `dpl_A7NBFGFaYH6rffSUfzmwfgQ13tcB` is READY for commit `525d04fb45bf2ef1dac84bcb43da2ae7e54a5bfe`. Interactive browser/mobile QA could not run because Browser Use reported insufficient credits. Do not merge to main until phone QA and remaining security release gates are completed.


## Whole-workspace responsive consistency pass — 2026-12-08

- Dashboard mobile navigation no longer renders a horizontal row of page-switch tabs inside the page. It now uses one top-bar menu matching the shared Projects/Artifacts workspace menu.
- Dashboard palette tokens now match the Neftis warm-neutral workspace palette (same background, surface, muted surface, border, text and terracotta accent as ChatApp) instead of inheriting the unrelated dark global palette. Removed OS dark-mode overrides from Projects/Artifacts and Settings so these pages do not silently switch to a different palette from the app's selected theme.
- Added the same accessible mobile workspace menu to Settings and Model Library. API credentials are consistently called “API keys” across Dashboard, Settings and Model Library.
- Added keyboard focus-visible rings, touch-action handling and consistent card/button radii to Dashboard, Settings, Projects, Artifacts and Model Library. Refined mobile project/artifact controls to avoid overflow and cramped actions.
- Existing ChatApp and ConnectorHub responsive passes remain in place; connector cards have explicit tap/hover/focus states. Configuration Panel no longer embeds a duplicate page navigation strip.
- Project instructions are already incorporated into the server request's context-only project preamble; they remain user-provided context and do not override higher-priority policy.
- Artifact library currently stores saved text/file outputs in browser localStorage. It is not yet a cross-device durable artifact store or a full interactive code/preview sandbox.
- Verification for this pass: GitHub Actions and Vercel checks must be rerun on the new head. Browser Use interactive QA is still blocked by insufficient credits; visual mobile acceptance remains pending. No production deployment was made.


### Production credential-loss incident and visual consistency hotfix — 2026-12-08
- Root cause confirmed in the merged implementation: ChatApp initialization removed `nf-conns` and `nf-mcps` from localStorage before confirming that server-side vault migration had succeeded. Model Library independently removed `nf-conns` on mount.
- The production/default Neon branch was inspected read-only: `public.ai_connections` and `public.mcp_connections` are absent there. The isolated PR #59 Neon branch contains both tables. Vercel project environment inventory showed `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` scoped only to Preview; no Production-scoped credential-vault key was present.
- Removed the destructive localStorage cleanup from ChatApp and Model Library. This protects any remaining legacy browser copies but cannot restore values already removed by a prior page load. No user credential values were read or logged.
- Began consolidating ChatApp and Dashboard palette tokens around the root dark workspace palette to eliminate the warm-neutral/dark palette mismatch. This is a partial consistency pass, not a completed full UI redesign.
- Branch: `fix/neftis-ui-and-credential-recovery`. Verification and full page-by-page responsive/interaction QA remain pending. Do not merge until production database target is confirmed, vault migrations and Production encryption configuration are safely applied, credential migration behavior is tested, and the full UI redesign passes build and interaction checks.


### Cross-page visual consistency and credential preservation follow-up — 2026-12-08
- Found and removed a second destructive legacy-credential cleanup in `components/dashboard/DashboardApp.tsx`; Dashboard previously removed both `nf-conns` and `nf-mcps` during mount even after ChatApp cleanup had been removed.
- Unified theme tokens for Chat, Dashboard, Projects, Artifacts, Settings, Model Library and Connectors. Projects/Artifacts and Settings no longer force a separate warm-light palette; these pages inherit the same root background, surfaces, borders, text and accent tokens. Chat now inherits root background/border tokens so selected themes are not overridden locally.
- Corrected accent foreground contrast for primary actions in Chat, workspace pages and connector controls; connector instance/tool controls now have consistent minimum touch targets.
- Verified by source inspection that connector directory cards are real Next.js links to detail routes, and detail pages pass the selected connector ID into the shared ConnectorHub. Runtime tap testing remains pending.
- Important limitation: no safe legacy-key migration has been shipped. Existing values already deleted by previous production code cannot be recovered from this branch. Any remaining browser-local copies are preserved; do not delete them until a verified account-vault migration is implemented and confirmed.
- Production vault remains blocked: the default Neon branch previously inspected lacks `ai_connections` and `mcp_connections`; the encryption key is not scoped to Production. Do not treat this branch as deploy-ready or run migrations against an unconfirmed database target.
- Verification: source-level diff reviewed. GitHub Actions, typecheck/build, visual browser QA, mobile tap testing, and accessibility testing have NOT RUN for this follow-up. No Vercel Preview or Production deployment was created.


### Legacy AI key recovery and final theme-token cleanup — 2026-12-08
- Added an explicit recovery action in the API Keys panel for any remaining `nf-conns` browser-local records. It sends each key only to the authenticated same-origin vault endpoint, tracks per-record migration progress, and removes the legacy browser store only after every record is successfully imported. Any verification/auth/storage failure leaves the source store intact. Import is user-triggered, sequential, and limited to the existing eight-connection account cap.
- Confirmed no other mount-time deletion of `nf-conns` or `nf-mcps` remains in ChatApp, DashboardApp, ModelLibraryPage, or ConnectorHub. The only remaining `removeItem('nf-conns')` is the success path after the explicit migration completes.
- Removed remaining hardcoded light-palette values from Settings and completed shared theme-token contrast updates. All primary workspace surfaces now inherit the same root dark palette and accent foreground tokens.
- Read-only Neon verification: the configured default branch has `neon_auth.user` but lacks `public.ai_connections`, `public.mcp_connections`, and `public.api_rate_limits`. The isolated PR branch has all three application tables. No schema mutation was performed.
- Verification status: source inspections and SQL catalog reads completed. Lint/build/typecheck and interactive UI QA remain NOT RUN; the environment could not resolve github.com for a local clone. Vercel remains blocked by the team's build-rate-limit check. No Preview or Production deployment was created.
- Release remains BLOCKED until the Production encryption key is configured, the three required SQL migrations are applied to the confirmed Production Neon branch, CI/build pass on the final commit, and browser/mobile interaction QA is completed. Do not merge or tell the user to deploy yet.


### Configuration-page layout root-cause fixes — 2026-12-08
- Found a global selector in `components/chat/chat.css` applying topbar height/background/border to every nested `header` under `.nf`. This affected Personality, Plugins, Skills, API Keys, and Connector detail subheaders. Scoped it to the direct workspace topbar (`.nf main>header`) so page-section headers retain their own layout.
- Restored independent vertical scrolling for configuration pages inside the fixed chat workspace: `.nf-settings-page` is now a flex child with `min-height:0`, vertical overflow, and contained overscroll. Previously a later rule overrode the original `overflow:auto` with `overflow:visible`, allowing content to be clipped by the fixed parent.
- Changed ConnectorHub's inner landmark from nested `main` to `section`, preserving one main landmark for the page and preventing top-level main styles from applying to the connector content wrapper.
- These are source-level root fixes based on CSS selector/DOM inspection; visual behavior still requires browser verification.


### Vault error visibility and recovery correctness — 2026-12-08
- API key recovery now reloads the authenticated vault list after migration before removing the legacy localStorage source. If the vault list cannot be read, migration progress and original browser records remain intact; already migrated records are not duplicated on retry.
- The API Keys page now distinguishes an unavailable account vault from an empty key list. Dashboard status and provider/tool counts also distinguish vault-load failure from a genuine zero-provider state.
- Source inspection confirms the only legacy `nf-conns` removal is after explicit migration, all migrations are recorded per legacy ID, and the success path confirms a fresh account-vault read before cleanup.
- GitHub Actions workflow run 217 was superseded/cancelled during dependency installation by run 218. Run 218 was still installing dependencies at last check; lint and build have not completed. No Vercel Preview or Production deployment was created.


### Model Library vault status and CI regression correction — 2026-12-08
- Model Library previously converted a failed `/api/verify` request into an empty provider list. It now retains the current view and displays a distinct vault-load error rather than implying that no API keys exist.
- GitHub Actions run 224 exposed a React lint error in the explicit legacy-key recovery state initialization (`react-hooks/set-state-in-effect`). Replaced synchronous effect state updates with `useSyncExternalStore`, using a server snapshot of zero and a browser storage subscription; successful migration dispatches a same-tab storage event after the source key is removed.
- Latest branch head: `a00b48cfb9a341499b19d2d0390d2f95a0fddc72`. GitHub Actions run 230 was triggered for this head; at the latest check it was still installing dependencies. Lint and build results are pending. Run 227 on the previous head was cancelled when a newer commit arrived.
- Vercel environment inventory (names/targets only; no secret values decrypted): Production has `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`; `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` exists only as a branch-scoped Preview variable for `product/neftis-experience-platform`, not Production. The failed deployment for the fix branch was a Preview deployment without its branch-scoped auth variables; its build failed during auth module evaluation with `NEON_AUTH_BASE_URL is required`. Do not misdiagnose this as a TypeScript or UI compilation failure.
- Read-only Neon catalog check reconfirmed the default `development` branch has `neon_auth.user` but lacks all three vault/rate-limit tables. The isolated `neftis-pr59-vault-preview` branch contains all three. No Production migration or environment mutation was performed.
- No Preview/Production deployment was created during this follow-up. Do not merge/deploy until CI passes, the actual Production database target is confirmed, migrations are applied to that target with an approved plan, the Production encryption key is configured, and visual/mobile QA is completed.
