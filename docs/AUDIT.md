# Neftis Audit — Tahap 1 (Inventaris)

**Tanggal:** 2026-12-29  
**Branch:** `rebuild/v2`  
**Sumber:** kode di `main` (commit terkini) + tree.

Status: **dipakai** | **berpotensi** | **mati**

## Routes
| Path | Status | Catatan |
|------|--------|---------|
| `/` | dipakai | Landing public |
| `/ai` | dipakai | Chat workspace (ChatApp) |
| `/login` `/register` | dipakai | Neon Auth |
| `/dashboard` | dipakai | Overview + usage |
| `/activity` | dipakai | Jobs / activity |
| `/projects` | berpotensi | Projects |
| `/artifacts` | berpotensi | Artifact gallery |
| `/memory` | berpotensi | Memory CRUD |
| `/models` | dipakai | Model library |
| `/providers` | dipakai | BYOK connections |
| `/settings` | dipakai | Settings |
| `/skills` | berpotensi | Skills |
| `/plugins` | berpotensi | Plugins |
| `/personality` | berpotensi | Modes |
| `/connectors` `/connectors/[slug]` | dipakai | MCP connectors |

## API
| Path | Status |
|------|--------|
| `/api/auth/[...path]` | dipakai |
| `POST /api/chat` | dipakai |
| `/api/jobs` `/api/jobs/[id]` | dipakai |
| `/api/mcp` `/api/mcp/[id]` `/api/mcp/[id]/refresh` | dipakai |
| `/api/mcp/oauth/start` `/api/mcp/oauth/callback` | dipakai |
| `POST /api/skills/import` | berpotensi |
| `GET /api/usage` | dipakai |
| `/api/verify` `/api/verify/[id]` | dipakai |

## Tables
| Table | Status |
|-------|--------|
| neon_auth.user | dipakai |
| user_profiles | dipakai |
| ai_connections | dipakai |
| mcp_connections | dipakai |
| api_rate_limits | dipakai |
| neftis_jobs.ai_jobs | dipakai |

Chat messages / projects / memory: belum ada tabel dedicated → **berpotensi**.

## Komponen kunci
- ChatApp, Markdown, think, panels, stream, files, artifact → dipakai / berpotensi
- WorkspaceShell, DashboardApp, UsageAnalytics, ModelLibraryPage, SettingsPage, ConnectorHub → dipakai
- ThemeProvider, LocaleProvider → dipakai
- lib/ai/engine, runner, credential-vault, mcp, meta, security/* → dipakai

## Fitur
- Auth, streaming BYOK, vault AES-GCM, model probe, rate limit, jobs, MCP+OAuth, usage, theme, i18n → **dipakai**
- Artifacts, file attach, skills, projects, memory, plugins, personality → **berpotensi**
- Command palette, virtualisasi, tema Natal → **mati** / belum ada

## Daftar uji baseline
1. Login/register/logout
2. Tambah AI connection → verify → chat stream
3. Rate limit 429
4. MCP connect + OAuth
5. Usage data asli
6. Theme switch
7. Locale id/en
8. Job create/progress/cancel
9. Artifact HTML sandbox
10. File attach

## Keputusan
Lihat `docs/KEPUTUSAN.md`.
