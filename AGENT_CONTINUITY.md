# AGENT_CONTINUITY

Branch: `feat/neftis-files-and-ui-fixes` (cut from `main` at 210d1d3). Do not use `rebuild/platform-foundation`: it is merged and stale.
Owner language: Indonesian. Code, commits and this file: English.

## Current state
- `main` already has the AI workspace (`components/chat`), durable chat jobs on Vercel Workflow (`app/api/jobs`, `workflows/chat.ts`), Neon Auth, and `/dashboard` + `/settings` that render `ChatApp`.
- This branch adds:
  - File artifacts: the model writes a fenced block with info string `file:NAME.EXT`; the chat shows a download card. Formats: txt md csv tsv json xml yaml html css js ts py sql sh ics svg docx xlsx pdf png webm.
  - docx, xlsx, pdf, png and webm are built in the browser (`components/chat/artifacts.ts`), with no new dependency.
  - The system guide that teaches the model this syntax: `lib/ai/file-guide.ts`, injected in `lib/ai/runner.ts`, so both `/api/chat` and the workflow get it.
  - Fix: select menus were portaled to `document.body`, outside `.nf`, so the CSS variables were undefined (transparent menu, black border). They now portal into `.nf`.
  - Fix: the thinking header said "finished" with a check even when the request failed.

## Last verified step
- First preview build (cc0ddc1): TypeScript and compile passed. It failed only at page data collection because `NEON_AUTH_BASE_URL` was missing for this branch.
- Added branch-scoped preview env vars `NEON_AUTH_BASE_URL` (same public endpoint as production) and `NEON_AUTH_COOKIE_SECRET` (new random secret) for this branch. Rebuild pending.

## Next actions
1. Confirm the rebuilt preview is READY.
2. Activity view: runs, models used, tokens and time, from local chats and job events. Add it as a `ChatApp` view and a `/activity` route.
3. Projects view: group chats, files and a personality per project. Add it as a `ChatApp` view and a `/projects` route.
4. Raster image generation through provider `/images/generations`. `listModels` currently filters image models out; the filter must change first.
5. Redesign login and register in `app/(auth)`.
6. Re-check the mobile header and composer after the menu fix. The owner screenshots predate PR #51.

## Blockers
- Chat on this preview cannot run jobs: `NEFTIS_JOBS_DATABASE_URL` and `NEFTIS_JOB_ENCRYPTION_KEY` exist only for production and for `refactor/neftis-single-workspace`. Secret values must not be copied; the owner must add them for this branch if chat is to be tested on the preview.
- No pull request exists yet for this branch. Create one against `main` after preview build passes; merge only after checks pass and runtime blockers are resolved or explicitly accepted.

## Files to read first
`components/chat/ChatApp.tsx`, `ui.tsx`, `Markdown.tsx`, `artifact.tsx`, `artifacts.ts`; `lib/ai/runner.ts`, `engine.ts`, `file-guide.ts`; `app/api/jobs/route.ts`; `workflows/chat.ts`.

## Session log
- 2026-12-06: created the branch, added file artifacts, the select-menu portal fix and the failed-state label; added branch-scoped Neon Auth preview env vars.
- 2026-12-07: fixed mobile composer controls with a stable four-column grid, prevented dropdown popovers from being clipped by the fixed workspace root, bounded dropdown placement to the visible viewport, and made the auth page scroll on short mobile screens. Changed files: `components/chat/ChatApp.tsx`, `components/chat/chat.css`, `components/chat/ui.tsx`, `app/auth-controls.css`.
- Latest preview deployment after these changes: `dpl_BKuJPMQcGwucKihgCELRdUWBcKP6`, commit `572df11`, status QUEUED at last check. CI status pending.
- Branch compare: 6 commits ahead of `main`, 0 behind; no merge-base conflict detected.
- Preview env check: `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` exist for this branch. `NEFTIS_JOBS_DATABASE_URL` and `NEFTIS_JOB_ENCRYPTION_KEY` are still absent here; do not copy production secrets. Background-job runtime verification remains blocked until the owner adds branch-scoped values.
