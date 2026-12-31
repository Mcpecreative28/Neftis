# Agent Continuity — Neftis rebuild

**Updated:** 2026-12-31
**Branch:** rebuild/v3-polish

## Done
- soft-ui chat (merged)
- soft-pages.css: auth, dashboard, settings, workspace polish
- PrefixChips component for command prefixes
- globals imports soft-pages

## Next
- Wire PrefixChips into ChatApp composer (optional)
- Lighthouse mobile pass

## Verify
npx tsc --noEmit && npm run lint && npm run build
