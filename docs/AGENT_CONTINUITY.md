# Agent Continuity — Neftis rebuild

**Updated:** 2026-12-31
**Branch:** rebuild/v3-ui

## Done
- PR #114 merged (memory inject, holiday toggle, free provider catalog, soft tokens)
- soft-ui.css: full-screen soft chat skin (sidebar, bubbles, composer, mobile drawer)
- FreeProviderChips component
- --font-sans token alias

## Next
- Wire FreeProviderChips into ModelsPanel (if not in this PR)
- Login / dashboard / settings visual pass
- Prefix command palette polish
- Lighthouse mobile targets

## Verify
npx tsc --noEmit && npm run lint && npm run build
