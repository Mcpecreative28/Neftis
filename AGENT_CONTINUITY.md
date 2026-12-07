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
