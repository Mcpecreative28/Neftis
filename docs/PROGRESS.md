# PROGRESS — Rombak UI Neftis (Prism Aurora → Soft Prism)

Terakhir diperbarui: 2027-01-01 (WIB)
Repo: https://github.com/Mcpecreative28/Neftis

File ini catatan kerja agar aman kalau sesi/konteks terputus. Isinya: yang sudah jadi, yang belum, rencana lanjut, dan catatan teknis penting.

## Status branch & PR

| Tahap | Branch | PR | Status |
| --- | --- | --- | --- |
| Prism Aurora (overhaul visual pertama) | `design/prism-aurora` | [#146](https://github.com/Mcpecreative28/Neftis/pull/146) | MERGED (`c60d906`) |
| Soft Prism (pengerjaan lembut, ringan, kontrol, panel) | `design/soft-prism` | [#147](https://github.com/Mcpecreative28/Neftis/pull/147) | MERGED (`57ab2d6`) |
| Lanjutan Soft Prism | `design/soft-prism-2` | siap dibuka | sedang dikerjakan |

Branch kerja aktif: `design/soft-prism-2` (dibuat dari `main` setelah merge PR #147).

## Sudah dikerjakan

### PR #146 — Prism Aurora
- Token & palet baru (`styles/tokens.css`, `app/themes.css`): default `neftis`, plus `graphite`, `ember`, `aurora`, `midnight`.
- Efek bernama di `styles/effects.css`: `.fx-aurora-mesh`, `.fx-grain`, `.fx-glass`, `.fx-specular-edge`, `.fx-spotlight`, `.fx-conic-beam`, `.fx-orb`, `.fx-text-prism`, `.fx-reveal`, dll.
- Skin aplikasi `styles/prism.css` dan skin chat `components/chat/prism.css`.
- Shell workspace & chat bergaya kaca, hero serif, kartu saran, composer kapsul.

### PR #147 — Soft Prism
- Aurora statis (tanpa loop animasi/blur filter); drift hanya opt-in via `.fx-aurora-drift`.
- Token lebih kalem: `--gradient-action`, `--line-soft`, `--line-hairline`, `--surface-tint`, `--shadow-soft`, `--edge-fade: 22px`.
- Glass lebih ringan (`--glass-blur: 12px`, `--glass-saturate: 140%`), backdrop blur dilepas di mobile.
- Fade tepi pakai `mask-image` di `.nf-history-list` dan `.nf-conversation-scroll` (tidak lagi terpotong keras).
- Riwayat chat dikelompokkan per waktu (Hari ini / Kemarin / 7 hari terakhir / Lebih lama) dengan `updatedAt` di tipe `Chat` dan `chat-runner`.
- Sidebar di layar pendek/mobile: nav selalu terlihat, riwayat punya jendela scroll sendiri, bucket `flex: none` agar tidak tumpang tindih.
- `Dropdown` jadi pill dengan pencarian (muncul untuk 9+ opsi), `Switch` 22px, `IconBtn` bulat, `ToastStack` pill.
- `CommandPalette` dibangun ulang: grup, hint keyboard, empty state, `aria-activedescendant`, reset query saat tutup; z-index dialog diperbaiki ke `z-[1000]` agar di atas app shell.
- Panel API keys, Skills, Plugins, Personality, Connectors dirombak di `components/chat/prism.css` §5b & §7b; kartu plugin 2 kolom, baris import skill satu baris, kartu max-out output limit.
- `models`, `icons`, `ChatHeader`, `ChatComposer`, `ChatOverlays`, `FreeProviderChips`, `ModelsPanel`, `WorkspaceShell` ikut dirapikan.
- `DESIGN.md` bagian "Soft Prism pass" ditambahkan.
- Verifikasi PR #147: lint 0 error (16 warning), 9 file / 43 test lulus, build lulus. QA visual desktop dark/light + mobile 390px untuk landing chat, sidebar, API keys, Skills, Plugins, Personality, Connectors.

### Lanjutan — `design/soft-prism-2`
- QA visual publik: `/login`, `/register`, `/ai` (redirect ke `/login`), `/connectors/github` di desktop light + mobile 390.
- Select bahasa di `/login` & `/register` diganti pill Soft Prism (bukan select native), nomor modul intro diperbaiki (`03 / CONNECTORS`).
- Lebar 320px: modul intro jadi 1 kolom di bawah 380px agar tidak sempit; 768px aman.
- `components/ui` (Button, Input, Select, Field, Switch) di-upgrade ke token Soft Prism: tombol pill + `--gradient-action`, input/textarea 14px radius dengan focus ring lembut, switch 22px.
- `ProjectsManager`, `SkillsManager`, `MemoryManager` dipindah dari `AppShell` lama ke `WorkspaceShell` + `WorkspacePageHeader`; konten memakai kelas `.nf-wm-*` (kartu kaca lembut, form lembut, empty state dashed).
- `deleteMemory` yang tidak terpakai dihapus dari import.

## Belum dikerjakan / belum diverifikasi

- QA visual halaman yang butuh sesi Neon asli: `/dashboard`, `/models`, `/projects`, `/memory`, `/settings`, `/activity`, `/artifacts`, `/skills` (manager). Tidak boleh pakai auth mock; perlu sesi asli atau review statis component/CSS.
- QA visual `/login`, `/register`, `/ai` sudah dicek (lihat bagian lanjutan di atas).
- QA visual detail konektor `/connectors/github` sudah dicek; form tambah konektor belum.
- QA responsif baru sebagian: 320 & 768 untuk auth, 390 untuk connector. Sisa 360 / 430 / 1024 dan keyboard walkthrough (Tab, Esc, panah di dropdown/palette).
- Audit sisa CSS legacy di `components/chat/extras.css`, `chat.css`, `chat-layout.css` dan hard-code warna di component yang belum memakai token.
- Halaman workspace manager sudah dimigrasikan; QA visualnya tetap butuh sesi Neon asli (belum bisa dilihat tanpa login).
- `README.md` belum menyebut putaran desain terbaru (opsional, tidak wajib).
- Belum ada screenshot regression test otomatis.

## Rencana lanjut (urutan prioritas)

1. QA visual halaman publik yang sudah selesai; tinggal form tambah konektor dan pengecekan keyboard.
2. QA visual halaman ber-auth (Memory, Projects, Skills manager, Activity, Artifacts, Dashboard, Model library, Settings) dengan sesi Neon asli; perbaiki bila ada yang belum seragam.
3. QA responsif sisa (360/430/1024) + keyboard walkthrough; perbaiki overflow/tabrakan.
4. Cek sisa CSS legacy yang masih menimpa skin Prism; kurangi `!important` baru bila memungkinkan.
5. Update `AGENT_CONTINUITY.md` / `DESIGN.md` bila ada keputusan baru; buka PR lanjutan dengan trailer `Co-authored-by: Perplexity <noreply@perplexity.ai>`.

## Perintah & catatan teknis

- Dev server QA: `(set -m; npx next dev -p 3101 > /tmp/neftis-dev2.log 2>&1 &)` lalu buka `http://localhost:3101`.
- Sebelum commit: `pkill -f "next dev -p 3101"`; `git checkout -- AGENTS.md .gitignore next-env.d.ts 2>/dev/null || true; rm -f package-lock.json tsconfig.tsbuildinfo`; jangan pernah commit `.env.local`.
- Cek wajib sebelum PR: `npm run lint` (baseline 0 error), `npm test` (9 file / 43 test), `npm run build`.
- localStorage QA: `neftis:theme:v1` (`dark`/`light`), `neftis:palette:v1` (`neftis`), `neftis:holiday:v1` (`off`), riwayat chat `nf-chats` (field `updatedAt` ms).
- Halaman `/providers`, `/plugins`, `/personality`, `/connectors`, `/` bisa diakses anonim; `/dashboard`, `/models`, `/projects`, `/memory`, `/settings`, `/activity`, `/artifacts`, `/skills` redirect ke `/login` tanpa sesi Neon asli.
- View yang dirender lewat state ChatApp (Skills/Plugins/Personality/Connectors/API keys) memakai scroll container `.nf-settings-page`, bukan window.
- Jangan ubah kontrak: auth, vault BYOK terenkripsi, route verify, skema DB, streaming chat. Perubahan visual/additive saja.
