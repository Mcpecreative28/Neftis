# Agent Continuity — Neftis rebuild

**Updated:** 2026-12-29
**Branch:** rebuild/v2-chat

## Done
- Tahap 1–3: audit, tokens, UI, AppShell, command palette
- Tahap 4:
  - ChatHistory, MessageList, Composer, ChatLayout
  - Message windowing (48) + show earlier
  - 100dvh shell
  - AppShell.sidebarContent
  - Edit/regen index fixes under windowing

## Next
- Full ChatApp migration onto MessageList+Composer+ChatLayout
- Tahap 5 Provider adapters
- Tahap 6–8

## Verify
npx tsc --noEmit && npm run lint && npm run build
