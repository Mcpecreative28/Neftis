# Agent Continuity — Neftis rebuild

**Updated:** 2026-12-31
**Branch work:** rebuild/v2-chat-wire

## Done (main)
- Tahap 1–4 foundation: audit, tokens, UI, AppShell, command palette, chat modular components
- Tahap 5 partial: ProviderAdapter layer (`lib/ai/adapters.ts`), safe-fetch SSRF, vitest
- Tahap 7: tema Natal (holiday window, snow, settings toggle)
- AppShell.sidebarContent

## This branch
- ChatApp message windowing (48) + show earlier + index fixes for edit/regen
- 100dvh on chat shell class
- Fix IconButton `size` type error in AppShell
- Fix HolidayTheme setState-in-effect lint

## Next
- Wire ChatApp fully onto MessageList + Composer + ChatLayout
- Split panels.tsx
- Tahap 6 features (memory, projects, skills UI polish)
- Tahap 8 Lighthouse + remaining tests

## Verify
npx tsc --noEmit && npm run lint && npm run build
