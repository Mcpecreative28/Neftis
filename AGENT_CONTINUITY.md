# AGENT_CONTINUITY

Branch: `fix/neftis-model-dropdown-and-discovery` (created from `main` at `3c8db1b89b57eedbf4cd18d0fb52fbb0e7d03711`). Keep this work isolated until checks pass; target `main`.
Owner language: Indonesian. Code and commits: English.

## Current state
- Main includes the AI workspace, durable Vercel Workflow chat jobs, Neon Auth, custom select controls, local chat history, provider connections, MCP server panel, skills, personality, and file artifacts.
- Latest model selector bug traced to `components/chat/ui.tsx`: a capture-phase window scroll listener closed the dropdown on every scroll event, including scrolling the dropdown's own options list. The outside-click handler also used mouse-only events.
- Fixed the dropdown to use pointer events for outside interaction and ignore scroll events originating inside its own menu.
- Model discovery in `components/chat/panels.tsx` previously discarded every untested model when saving a newly verified connection. The verify API returns the full provider model list but only probes the first eight by default. Retaining the full list lets the existing retest action progressively probe the next batch of up to twelve; the chat model selector continues to show only models with a successful probe.
- Changes in this branch so far:
  - `components/chat/ui.tsx`: preserve an open menu while its options list scrolls.
  - `components/chat/panels.tsx`: retain discovered model IDs, preserving progressive verification.
  
## Verification
- Branch-scoped preview variables `NEON_AUTH_BASE_URL` and a newly generated `NEON_AUTH_COOKIE_SECRET` are configured. No production secret was copied.
- Redeployment `dpl_3weummA1ptdjMS1eBEp8zpGruRMY` is still BUILDING; Vercel check is pending.
- Screenshot URL supplied on 2026-12-07 was not reachable by the available fetch tools; no claim of visual screenshot inspection.
- Browser visual QA remains unavailable due earlier Browser Use credit exhaustion.
- Chat job runtime requires branch-scoped `NEFTIS_JOBS_DATABASE_URL` and `NEFTIS_JOB_ENCRYPTION_KEY`; do not copy production secrets.

## Remaining implementation
1. Activity page/view backed by real run/job usage data, not fabricated counters.
2. Projects page/view with project-scoped chats, files, and personality.
3. Provider image generation via supported `/images/generations` endpoints; distinguish actual provider capability from text-model availability.
4. Video generation only through providers that expose a compatible video API; do not claim universal support.
5. Revisit auth screens and mobile visual QA after the current model-selector regression is verified.

## Session log
- 2026-12-07: created `fix/neftis-model-dropdown-and-discovery` from latest `main`; fixed menu scroll dismissal, removed search autofocus that triggered the Android keyboard/resize dismissal, and preserved the complete provider model catalog for progressive verification. Configured unique branch-scoped Neon Auth preview variables and triggered a fresh build.
