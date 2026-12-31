# Agent Continuity — Neftis rebuild

**Updated:** 2026-12-31
**Branch:** rebuild/v2-context

## Done
- Tahap 1–5 + partial 6 (managers) merged via #113
- Local memory injected into `buildSystem` via `enabledMemoryText`
- Project instructions already in system prompt when active project selected
- Skills already filtered by `on` in system prompt
- Holiday toggle in Settings (window Dec 1 – Jan 6)

## Next
- Connector write-action confirmation UX
- Media queue/gallery polish
- Settings/activity visual pass on AppShell
- Tahap 8 Lighthouse + tests

## Verify
npx tsc --noEmit && npm run lint && npm run build
