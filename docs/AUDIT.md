# Audit Neftis (Tahap 1)

Tanggal audit: 29 Desember 2026. Basis: branch `main`.
Status: **dipakai** (dirender/dipanggil dari kode yang aktif), **berpotensi** (siap dipakai tetapi belum tersambung penuh ke UI), **mati** (tidak ada jalur impor/eksekusi), **perlu verifikasi** (tidak dapat dipastikan tanpa uji runtime).

## 1. Halaman

| Rute | Komponen | Status | Catatan |
| --- | --- | --- | --- |
| `/` | `ChatApp` | dipakai | Beranda chat. Tidak dilindungi proxy (publik). |
| `/ai` | `ChatApp` | dipakai | Entri chat yang sama, dilindungi `proxy.ts`. Duplikat rute dengan `/`. |
| `/login`, `/register` | `AuthForm` | dipakai | Neon Auth, mendukung `?next=`. |
| `/dashboard` | `DashboardApp` | dipakai | |
| `/activity` | `WorkspacePages.ActivityPage` | dipakai | |
| `/artifacts` | `WorkspacePages.ArtifactsPage` | dipakai | |
| `/projects` | `WorkspacePages.ProjectsPage` | dipakai | |
| `/memory` | `MemoryNetworkPage` | dipakai | |
| `/models` | `ModelLibraryPage` | dipakai | |
| `/settings` | `SettingsPage` | dipakai | |
| `/providers` | `ChatApp initialView='models'` | dipakai | Masuk ke panel penyedia di dalam chat. |
| `/skills` | `ChatApp initialView='skills'` | dipakai | |
| `/personality` | `ChatApp initialView='personality'` | dipakai | |
| `/plugins` | `ChatApp initialView='plugins'` | dipakai | |
| `/connectors` | `ChatApp initialView='connectors'` | dipakai | |

Temuan: rute `/ai` dan `/` merender hal yang sama. Rute `/providers`, `/skills`, `/personality`, `/plugins`, `/connectors` hanya membuka panel di dalam `ChatApp`; ini bukan halaman mandiri dan harus tidak diindeks sebagai halaman berbeda.

## 2. API route

| Rute | Status | Catatan |
| --- | --- | --- |
| `POST /api/chat` | dipakai | Streaming NDJSON, fallback multi-koneksi, free pool terbatas. |
| `ALL /api/auth/[...path]` | dipakai | Passthrough Neon Auth. |
| `GET/POST /api/jobs`, `GET /api/jobs/[id]` | dipakai | Pekerjaan tahan lama via `workflows/chat.ts`. |
| `/api/mcp`, `/api/mcp/[id]`, `/api/mcp/[id]/refresh` | dipakai | Koneksi MCP + penyegaran token. |
| `/api/mcp/oauth/start`, `/api/mcp/oauth/callback` | dipakai | OAuth MCP. |
| `/api/skills/import` | berpotensi | Impor skill; perlu dicek alur UI yang memanggilnya. |
| `GET /api/usage` | dipakai | Data pemakaian untuk dashboard/analitik. |
| `POST /api/verify`, `GET /api/verify/[id]` | dipakai | Verifikasi koneksi provider (tes key, daftar model, probe). |

## 3. Fitur

| Fitur | Status | Catatan |
| --- | --- | --- |
| Chat streaming (teks, thinking, tool) | dipakai | ``lib/ai/engine.ts`` + ``runner.ts``. |
| BYOK: simpan key terenkripsi, daftar model, probe, saldo | dipakai | ``lib/ai/credential-vault.ts``, ``lib/ai/meta.ts``, ``engine.probe``, ``balanceOf``. |
| Deteksi provider dari Base URL / format key | dipakai | ``hostKind``, ``resolveBaseUrl``. |
| Base URL kustom + SSRF guard | dipakai | ``lib/security/safe-fetch.ts``: wajib HTTPS, blokir IP privat, tanpa redirect, tanpa kredensial di URL. |
| Fallback multi-koneksi + free pool | dipakai | ``app/api/chat/route.ts``, ``lib/ai/free-route.ts``. |
| MCP (koneksi, tool call, OAuth) | dipakai | ``lib/mcp/vault.ts``, ``lib/ai/mcp.ts``. |
| Pekerjaan tahan lama (Work/jobs) | dipakai | ``workflows/chat.ts`` + ``lib/jobs``. |
| Plugin bawaan (tool `neftis_*`) | dipakai | ``lib/ai/plugins.ts``. |
| Lampiran (gambar/PDF/teks) | dipakai | ``components/chat/files.ts``, dukungan tergantung provider. |
| Tema (mode terang/gelap, 5 palet, aksen) | dipakai | ``ThemeProvider``, ``app/themes.css``. |
| Dua bahasa (ID/EN) | dipakai | ``LocaleProvider``, ``components/chat/i18n.ts``. |
| Dashboard + analitik pemakaian | dipakai | ``DashboardApp``, ``UsageAnalytics``. |
| Memori (jaringan memori) | berpotensi | ``MemoryNetworkPage`` ada, sumber data memori persisten per akun belum tersambung penuh. |
| Rate limit DB | dipakai | ``lib/security/rate-limit.ts``, migrasi 0004. |
| Skill impor | berpotensi | Route ada; perlu verifikasi alur. |

## 4. Modul yang diduga mati atau setengah jadi (perlu verifikasi sebelum diubah)

- `components/connectors/ConnectorHub.tsx` + `connectors.css`: rute `/connectors` saat ini merender `ChatApp`, bukan `ConnectorHub`. Tidak ditemukan impor dari halaman. Kandidat mati.
- `lib/connectors/catalog.ts`: kemungkinan hanya dipakai `ConnectorHub`. Kandidat mati bila itu mati.
- `lib/use-remembered-state.ts`: pemakaian tersebar, perlu verifikasi.
- Gaya lama: `app/workspace.css` (29 KB), `app/auth-controls.css`, `app/chat-header.css`, `components/chat/chat-layout.css`, `chat.css`, `extras.css`, `components/dashboard/dashboard.css`, `settings-page.css`, `workspace-pages.css`, `components/workspace/workspace-shell.css`. Akan diganti bertahap oleh sistem token; tidak ditimpa di atasnya.

## 5. Kontrak yang wajib dipertahankan (sesuai AGENTS.md)

- Alur BYOK: Base URL + API key -> deteksi -> katalog model -> filter kompatibilitas -> probe -> pilihan model.
- Key tersimpan terenkripsi server-side (`secret_ciphertext/iv/tag`, `key_version`); tidak pernah dikirim balik utuh ke klien.
- Free pool hanya untuk akun tanpa koneksi tersimpan; kuota 20 permintaan/24 jam.
- Same-origin check + rate limit pada mutasi.
- Skema database tidak diubah tanpa persetujuan; migrasi harus aman untuk data lama.

## 6. Keputusan tahap 1

1. Tidak ada halaman atau API route yang dihapus pada tahap ini.
2. Kandidat mati (`ConnectorHub`, `catalog.ts`) tidak dihapus dulu; akan dikonfirmasi lewat grep impor pada tahap 3 (pemecahan `ChatApp.tsx` dan `panels.tsx`) lalu disembunyikan atau diselesaikan.
3. Rute duplikat `/` vs `/ai` dipertahankan; konsolidasi akan diusulkan terpisah.
