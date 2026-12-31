# Agent Continuity — Neftis rebuild

**Updated:** 2026-12-31
**Branch:** rebuild/v2-features

## Done
- Tahap 1–5 foundation, adapters, SSRF, Natal
- Tahap 6 (this branch):
  - `lib/workspace` typed storage (memory, projects, skills)
  - MemoryManager: CRUD + enable/disable
  - ProjectsManager: name, description, instructions, chat/file metadata
  - SkillsManager: create/edit/delete/toggle + GitHub import
  - Routes `/memory`, `/projects`, `/skills` use AppShell managers
  - Dashboard usage already real (`/api/usage`)

## Next
- Inject enabled memory + project instructions into chat system prompt
- Connector write-action confirmation UI
- Media queue/gallery polish
- Settings/activity visual pass
- Tahap 8 Lighthouse

## Verify
npx tsc --noEmit && npm run lint && npm run build
