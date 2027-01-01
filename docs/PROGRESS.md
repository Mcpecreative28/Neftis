# PROGRESS — Rombak UI Neftis (Prism Aurora → Soft Prism)

Terakhir diperbarui: 2027-01-01 (WIB)
Repo: https://github.com/Mcpecreative28/Neftis

File ini catatan kerja agar aman kalau sesi/konteks terputus. Isinya: yang sudah jadi, yang belum, rencana lanjut, dan catatan teknis penting.

## Status branch & PR

| Tahap | Branch | PR | Status |
| --- | --- | --- | --- |
| Prism Aurora (overhaul visual pertama) | `design/prism-aurora` | [#146](https://github.com/Mcpecreative28/Neftis/pull/146) | MERGED (`c60d906`) |
| Soft Prism (pengerjaan lembut, ringan, kontrol, panel) | `design/soft-prism` | [#147](https://github.com/Mcpecreative28/Neftis/pull/147) | MERGED (`57ab2d6`) |
| Lanjutan Soft Prism | `design/soft-prism-2` | [#148](https://github.com/Mcpecreative28/Neftis/pull/148) | MERGED (`5ed7c5e`) |
| Layout penuh, thinking real-time, provider & auto router | `fix/full-layout-ai` | [#149](https://github.com/Mcpecreative28/Neftis/pull/149) | MERGED (`e13263e`) |
| QA mobile, fallback chat, integrasi Neon | `fix/mobile-layout-polish` | [#151](https://github.com/Mcpecreative28/Neftis/pull/151) | MERGED (`d641285`) |
| Deteksi kemampuan model & rombak mode chat | `feat/model-capabilities-chat-modes` | [#152](https://github.com/Mcpecreative28/Neftis/pull/152) | MERGED (`9eec0bf`) |
| Studio generasi, katalog Free Claude Code, rapikan chat & halaman | `feat/studio-generation-catalog` | [#153](https://github.com/Mcpecreative28/Neftis/pull/153) | OPEN — QA lokal selesai, menunggu review/merge |

Branch kerja aktif: `feat/studio-generation-catalog` (dibuat dari `main` setelah merge PR #152).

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

### Lanjutan — `fix/full-layout-ai` (layout penuh, live reasoning, provider)

- **Tema Natal dihapus total**: `HolidayTheme`, `app/holiday.css`, `lib/holiday.ts`, tes holiday, toggle di Settings, dan token/selector `.ns-holiday-*`. Boot tema hanya mengurus light/dark/system dan palet `neftis|graphite|ember|aurora|midnight`.
- **Tidak ada tombol menuju halaman yang sedang dibuka**: tautan Settings di appbar/sidebar disembunyikan saat sudah berada di `/settings`; tautan Settings di header chat dihapus; CTA Settings di overlay dihapus.
- **Shell chat responsif v3** (`components/chat/prism.css` §9):
  - Satu breakpoint sidebar di 1024px; grid desktop `276px minmax(0,1fr)` dengan tinggi `100dvh`, baris main `64px minmax(0,1fr) auto`.
  - Mobile/tablet <1024px memakai shell fixed satu kolom setinggi `--nf-visual-height` (visualViewport), drawer kiri `min(88vw,336px)` dengan scrim, tutup, fokus, dan scroll sendiri; riwayat tidak lagi terpotong karena navigasi jadi grid 2 kolom dan daftar riwayat ikut scroll drawer.
  - Header memakai kelas semantik `.nf-menu-button`, `.nf-desktop-header-controls`, `.nf-mobile-more` (bukan utility `max-md:*`), kontrol kanan tidak meluber; tombol ikon 40px di mobile, 64px bar desktop.
  - Composer dock baru `nf-composer-dock`; `soft-ui.css` lama (penyebab composer raksasa dan safe-area ganda) dihapus, impor `soft-ui.css` di `chat-layout.css` dicabut. Tinggi composer mobile 40–132px, tombol aksi 36px.
  - Aturan tambahan untuk 640/480/360px, layar pendek, dan `prefers-reduced-motion`.
- **Thinking real-time + metadata jawaban**:
  - `lib/ai/engine.ts` meneruskan reasoning delta: Anthropic `thinking_delta`, Gemini `thought: true`, OpenAI-compatible `reasoning_content`/`reasoning`.
  - `chat-runner.ts` menyimpan teks reasoning nyata (bukan penanda `'available'`) dan menandai langkah thinking; `think.tsx` menampilkan panel reasoning live dengan shimmer heading, bar streaming, auto-scroll, dan timeline langkah.
  - Di bawah jawaban selesai ada tombol metadata `.nf-response-meta`: model + provider, durasi detik, total token (tanda `≈` bila estimasi), dan detail in/out token serta langkah; kartu bekerja menampilkan elapsed live.
  - Perbaikan hidrasi `ToastProvider` (portal hanya dirender setelah mount) yang sebelumnya memunculkan error hydration di halaman publik.
- **Provider, Base URL, dan model**:
  - `lib/ai/meta.ts`: penanda format API `#format=openai|anthropic|gemini` (tidak ikut terkirim ke HTTP), normalisasi endpoint & versi host default, deteksi format dari host/path, kandidat base OpenAI-compatible.
  - `app/api/verify/route.ts`: auto-deteksi protokol (OpenAI-compatible, Anthropic Messages, Gemini) untuk host kustom maupun endpoint lokal, fallback probe model manual, menyimpan base/format terdeteksi, dan retest mempertahankan format. `baseWithKind` menangani konversi `generativelanguage.../v1beta` ↔ `/v1beta/openai`.
  - `lib/security/safe-fetch.ts`: loopback (localhost/127.0.0.1/::1) hanya diizinkan saat development atau `NEFTIS_ALLOW_LOCAL_PROVIDERS=1`; fetch publik tetap wajib HTTPS/DNS publik/port 443.
  - Preset provider (`lib/ai/free-providers.ts`): Free Claude Code lokal `http://127.0.0.1:8082/v1` (default model `nvidia_nim/nvidia/nemotron-3.5-super-vl-120b-a12b`), Groq, Google AI Studio, OpenRouter free, Cerebras, Anthropic, OpenAI, Gemini native, DeepSeek, xAI, Mistral, Together, Fireworks, Perplexity, NVIDIA NIM, FreeLLMAPI, LM Studio, llama.cpp, Ollama. UI `FreeProviderChips` memisahkan preset gratis/lokal dari dropdown provider lain, dan `ModelsPanel` punya pilihan format API Otomatis/OpenAI-compatible/Anthropic/Gemini.
  - `lib/ai/free-route.ts`: rute gratis memakai Free Claude Code lokal sebagai default saat development/self-host opt-in, atau gateway dari `NEFTIS_FREE_LLM_BASE_URL`/`NEFTIS_FREE_LLM_API_KEY`/`NEFTIS_FREE_LLM_MODEL`. Deployment Vercel tanpa env itu tidak bisa menjangkau localhost pengunjung, jadi rute gratis tidak tersedia di sana (tidak ada klaim endpoint gratis publik).
  - Router otomatis (`chat-request.ts` + `ChatApp.tsx`): opsi `Router otomatis` (default untuk pengguna login) memberi skor model terverifikasi per tugas (code/research/document/image/video/chat), fallback berurutan, dan menghormati preferensi tersimpan; memilih model manual mengunci mode manual. Tersimpan di localStorage `nf-router-mode`. Quick settings tetap menyediakan tautan ke API key & model.
  - Referensi Free Claude Code: repo resmi https://github.com/Alishahryar1/free-claude-code dan paket https://pypi.org/project/free-claude-code/ (port 8082; `/v1` untuk OpenAI-compatible, root untuk Anthropic/Gemini).
- **Tes & verifikasi**: `npx tsc --noEmit` bersih, lint 0 error (12 warning), 8 file tes / 42 test lulus, build produksi lulus, dan dua workflow GitHub Actions "Neftis CI" pada PR #149 SUCCESS. QA publik lokal: `/login` desktop 1694px dan mobile 390px tanpa overflow; log hidrasi bersih. QA halaman ber-auth (chat, settings, API keys) belum bisa dirender di browser sandbox karena butuh sesi Neon asli dan auth tidak boleh dimock; verifikasi bagian ini lewat review kode/CSS dan perlu QA manual setelah login. PR #149 sudah di-merge ke `main` (`e13263e`).

### Integrasi Vercel & Neon

- **Vercel terhubung (2027-01-01 WIB)**: CLI agen sudah login sebagai `ryoga9753-1916`; project `ryoga9753-1916s-projects/neftis` (`prj_ZV1vJulMeaeJn7DzSTA7S1HiAij8`, Node.js 26.x). Deployment Production untuk merge `e13263e` (id `9007354979`) berstatus `success`/Ready. Situs https://neftis.vercel.app membalas 200 di `/`, `/login`, `/register`; `/ai` membalas 307 ke `/login?next=%2Fai` tanpa sesi. Integrasi Git Vercel tetap aktif lewat `vercel[bot]`.
- **Env production (hanya nama)**: Vercel berisi `NEFTIS_CREDENTIAL_ENCRYPTION_KEY`, `NEFTIS_JOBS_DATABASE_URL`, `NEFTIS_JOB_ENCRYPTION_KEY`, `DATABASE_URL`, `NEFTIS_SUPERADMIN_EMAILS`, `NEFTIS_AUTH_GUARD_DATABASE_URL`, `NEON_AUTH_BASE_URL`, dan `NEON_AUTH_COOKIE_SECRET`. Nilai env tidak dicatat di repo atau catatan ini.
- **Neon terhubung (2027-01-01 WIB)**: API key Neon sudah tersimpan di kredensial sesi (tidak ditulis ke repo). Akun memiliki organisasi `KynoOoW` (`org-jolly-cake-69211111`, plan free) dan project `neftis` (`proud-thunder-74732434`, region `aws-ap-southeast-1`, PostgreSQL 18).
- **Branch Neon**: branch primary/default `br-nameless-surf-biz34s34` bernama `development` berstatus `ready`; endpoint aktifnya `ep-late-morning-bi3k2igj` (read_write, 0.25–1 CU, pooler nonaktif). Lima branch lain berstatus `archived`. Tidak ada project, branch, atau data yang dibuat/diubah pada pemeriksaan ini.
- **Neon Auth terverifikasi**: konfigurasi auth branch primary memakai provider `better_auth`, database `neftis`, path `/neftis/auth`, dan host yang cocok dengan endpoint `ep-late-morning-bi3k2igj`. `NEON_AUTH_BASE_URL` Production (env plain) juga mengarah ke host endpoint yang sama. Endpoint publik `/api/auth/ok` membalas 200 `{"ok":true}` dan `/api/auth/get-session` membalas 200 `null` tanpa cookie sesi.
- **Catatan `DATABASE_URL`**: `DATABASE_URL` di Vercel bertipe `sensitive`, sehingga nilainya tidak dapat dibaca ulang lewat CLI pull; host persisnya belum bisa dibuktikan dari sesi ini. `NEON_AUTH_BASE_URL` dan konfigurasi auth Neon sudah tervalidasi. Tidak ada Marketplace integration Vercel yang terpasang (`vercel integration installations` kosong); koneksi memakai env Vercel manual, jadi jangan memasang integrasi duplikat tanpa konfirmasi. File `.env.local` lokal masih berisi placeholder Neon; `vercel link` menambahkan token OIDC Vercel ke file lokal yang tidak di-commit.


### QA sesi Neon asli, provider lokal, dan perbaikan layout (PR #151)

- **QA dengan sesi Neon asli**: dibuat branch Neon sementara `qa-layout-20270101` (`br-weathered-lake-bixyoaan`) dari branch primary, lalu Neon Auth di branch itu diaktifkan sementara untuk pengujian. Registrasi dan login memakai akun QA asli (bukan auth mock), lalu seluruh route ber-auth diuji di browser. Branch primary `development` dan deployment Vercel tidak diubah. Branch sementara sudah dihapus setelah QA.
- **Migrasi `workspace_memories`**: `migrations/0005_workspace_memories.sql` diterapkan hanya ke branch QA sementara. Sebelum migrasi itu, `/memory` menampilkan error sinkronisasi; setelah diterapkan, halaman termuat dan penyimpanan memori lewat UI berhasil (baris `workspace_memories` terverifikasi). Branch primary/production masih belum memiliki tabel tersebut, jadi migrasi 0005 wajib diterapkan ke primary sebelum `/memory` dipakai di production.
- **Perbaikan layout mobile (PR #151)**:
  - `WorkspaceShell` kini memuat `components/dashboard/workspace-pages.css`, sehingga `/projects`, `/skills`, dan `/memory` yang dibuka langsung tidak lagi kehilangan padding/CSS.
  - Grid Connectors di layar ≤700px menjadi 2 kolom dan ≤420px menjadi 1 kolom; sebelumnya kartu dan statistik terjepit oleh grid 12 kolom.
  - Riwayat chat di drawer mobile kini punya area scroll sendiri (`flex: 1 1 160px`, `overflow-y: auto`) dengan mask lembut, tidak lagi terpotong di lipatan viewport.
- **Audit responsif**: seluruh route diuji pada 360×740, 390×844, 430×932, 1024×768, dan desktop 1280×900. Tidak ada overflow horizontal atau error konsol setelah perbaikan; heading dan kartu memiliki padding benar.
- **Provider OpenAI-compatible lokal (bukan provider eksternal)**: server stub di `127.0.0.1:3999` dipakai untuk menguji form API keys. Base URL `http://localhost:3999/v1` dengan Model ID kosong tersimpan setelah verifikasi; panel mendeteksi format OpenAI-compatible, 2 model (`qa-chat-model`, `qa-embedding-model`), dan 1 model chat terverifikasi.
- **Chat end-to-end dengan provider lokal**: pesan di `/ai` memakai koneksi lokal dan menghasilkan jawaban `Halo dari model QA.` Metadata jawaban menampilkan `qa-chat-model`, provider `localhost`, durasi model `0.9 s`, dan total `18 tokens`; kartu proses menampilkan langkah live dan total waktu selesai (3.3–4.0 s pada pengujian).
- **Fallback background job**: di lingkungan QA lokal (Node.js 20.20.2), `workflow/world-local` gagal start karena membutuhkan SQLite bawaan Node.js ≥22.13 (`node:sqlite`). `chat-runner` sekarang beralih ke stream langsung `/api/chat` saat `/api/jobs` membalas 503 dengan kode `JOBS_START_FAILED`/`JOBS_CONFIGURATION_MISSING`; fallback ini sudah diuji berhasil. Jalur durable job tetap dipakai bila runtime mendukung (Vercel production memakai Node.js 26.x).
- **Batasan QA**: provider eksternal (OpenAI/Gemini/Anthropic/Groq/OpenRouter/Cerebras) dan gateway Free Claude Code nyata belum diuji live; yang teruji hanya stub OpenAI-compatible lokal. Login dan chat di deployment Vercel production belum diuji ulang dengan sesi asli; QA sesi memakai branch Neon sementara.
- **Verifikasi PR #151**: `npm run lint` 0 error (12 warning), `npx tsc --noEmit -p tsconfig.json` bersih, 8 file / 42 test lulus, `npm run build` lulus.

### Deteksi kemampuan model & rombak mode chat (`feat/model-capabilities-chat-modes`)

- **Deteksi kemampuan dari metadata provider (heuristik, bukan uji live)**: `lib/ai/engine.ts` kini membaca metadata model dari respons `/models` (OpenAI-compatible, Anthropic, Gemini) dan mengelompokkan model ke `chat`, `image-generation`, `video-generation`, `audio`, `embedding`/`reranking`/`moderation`, atau `other`. Setiap model membawa `kind`, `capabilities` (teks, vision/foto, pembuat gambar, pembuat video, input/output audio, embedding, reranking, moderasi), `confidence` (`provider` / `name-based` / `inferred`), dan catatan singkat. Bila metadata tidak tersedia, klasifikasi memakai pola nama model dan ditandai jelas sebagai perkiraan.
- **Alur verifikasi tetap aman**: `app/api/verify/route.ts` menyimpan model non-chat dengan `ok: null` dan tidak mengirim probe chat ke model tersebut; hanya model chat yang lulus probe (`ok: true`) yang bisa dipilih sebagai model chat atau dirutekan. Model non-chat tetap tampil di inventaris kapabilitas dengan label "Non-chat" dan tidak bisa dipilih untuk chat. Kontrak `POST /api/verify`, `PATCH /api/verify/[id]`, dan `localStorage nf-model-routing` tidak diubah.
- **Perpustakaan model (`/models`) dirombak**: kartu ringkasan (model terdeteksi, chat siap, vision/gambar, media generatif), pencarian yang mencakup label kapabilitas Indonesia/Inggris, filter kapabilitas dengan jumlah (Semua, Chat, Vision/foto, Gambar, Video, Audio, Embedding & utilitas, Lainnya), lalu daftar dikelompokkan per kapabilitas (Chat & penalaran, Pembuat gambar, Pembuat video, Audio & suara, Embedding & utilitas, Lainnya). Kartu menampilkan badge kapabilitas, sumber keyakinan (metadata provider / nama model), status chat, kontrol aktif/gunakan/rutekan untuk model chat, dan catatan jujur bahwa klasifikasi berasal dari metadata atau pola nama. Model non-chat tidak menampilkan tombol "Gunakan".
- **Ringkasan kapabilitas di API keys & models**: `ModelsPanel` menampilkan chip ringkasan (Chat siap, Teks, Vision/gambar, Pembuat gambar/video, Output audio, Embedding, Reranking) dan badge kapabilitas per model beserta sumber keyakinan dan catatan, memakai helper bersama `components/chat/model-capabilities.ts`.
- **Mode chat dirombak**: 71 mode `AI_PREFIXES` dikelompokkan menjadi 7 grup di `components/chat/chat-modes.ts` (Sering dipakai, Kode & teknis, Dokumen & kerja, Belajar & latihan, Visual & desain, Audio & musik, Agen & otomasi), masing-masing mode masuk tepat satu grup (dijaga tes). `ModePicker` baru berupa menu portal dengan pencarian, tab grup, opsi "General chat", pilihan per grup, dan footer jumlah mode; bisa dibuka dari composer di desktop dan mobile. `PrefixChips.tsx` lama dan CSS baris prefix dihapus.
- **Composer & banner mode aktif**: pemicu mode kini menampilkan ikon + label ("Mode" atau nama mode aktif) dengan lebar yang benar; saat mode dipilih muncul banner ringkas berisi nama mode, grup, deskripsi, dan tombol hapus (x). Setelah pesan terkirim mode kembali ke general chat dan badge mode tampil di gelembung pesan. Aturan CSS legacy yang memaksa semua tombol kontrol selebar 34–44px ditimpa khusus pemicu mode.
- **Perbaikan layout dari QA**: kartu statistik `/models` di layar ≤420px menjadi grid 2×2 (sebelumnya kena override bento menjadi 1 kolom), strip filter dan tab grup mode memakai mask fade lembut di kedua sisi saat bisa digulir, tab grup mode membungkus rapi di desktop (tidak terpotong) dan tetap gulir horizontal dengan fade di mobile, tab aktif otomatis digulir ke area terlihat.
- **QA lokal**: branch Neon sementara `qa-models-modes-20270101` (Neon Auth aktif, migrasi 0005 diterapkan hanya di branch QA) dipakai untuk login akun QA asli dan menguji `/models`, `/providers`, `/ai` dengan stub provider OpenAI-compatible lokal 8 model (2 chat teks, 1 chat teks+vision, 1 pembuat gambar, 1 pembuat video+vision, 1 output audio, 1 embedding, 1 reranking). Hasil: `/models` desktop 1440px dan mobile 390px tanpa overflow; statistik 2×2 di mobile; filter dan kartu grup tampil; deteksi stub sesuai metadata (3 chat, 3 vision/gambar, 1 gambar, 1 video, 1 audio, 2 embedding/utilitas, 0 lainnya); `/providers` menampilkan ringkasan kapabilitas; `/ai` desktop dan mobile tanpa overflow, pemicu mode berlabel, menu mode muat di viewport, tab aktif terlihat, banner mode aktif tampil, dan pemilihan mode berfungsi. Branch QA, endpoint, auth, dan file sementara sudah dihapus/dibersihkan; branch primary Neon tidak diubah.
- **Verifikasi branch**: `npm run lint` 0 error (12 warning lama), `npm test -- --run` 9 file / 49 test lulus (termasuk tes klasifikasi kapabilitas dan kelengkapan grup mode), `npx tsc --noEmit -p tsconfig.json` bersih, `npm run build` sukses (26 halaman statis).
- **Batasan**: deteksi kapabilitas non-chat belum diuji terhadap respons provider eksternal nyata (baru stub lokal dan unit test); probe tetap hanya menguji endpoint chat sehingga `ok` hanya bermakna untuk model chat. Format metadata di luar pola umum OpenAI-compatible/Anthropic/Gemini bisa jatuh ke klasifikasi nama. Login dan chat di deployment Vercel production belum diuji ulang untuk perubahan ini.

### Studio generasi, katalog Free Claude Code, dan perapian halaman (`feat/studio-generation-catalog`)

- **Katalog provider dari Free Claude Code**: `lib/ai/free-providers.ts` kini memuat 60 preset (preset Neftis + 41 endpoint dari katalog Free Claude Code). `FreeProviderChips` dirombak menjadi katalog yang bisa dicari dan difilter (Semua 60, Gratis 4, Lokal 5, Cloud 51), dengan link docs/API key per provider. Katalog menjelaskan dengan jujur bahwa endpoint dan contoh model berasal dari katalog FCC + preset Neftis, sedangkan API key tetap milik pengguna atau lewat gateway FCC lokal (`127.0.0.1:8082/v1`); Neftis tidak membundel kunci gratis. Bug grid ditemukan saat QA (baris kartu tertekan menjadi 2px di dalam area scroll) dan diperbaiki dengan `grid-auto-rows: max-content` + `align-content: start` di `components/chat/prism.css`.
- **Studio generasi (`/studio`)**: halaman baru yang memakai koneksi dan API key pengguna, dengan 4 mode:
  - Dokumen: 15 format (`pdf`, `docx`, `xlsx`, `pptx`, `odt`, `rtf`, `md`, `txt`, `html`, `csv`, `tsv`, `json`, `xml`, `yaml`, `svg`). Model chat menulis isi, Neftis membangun file di perangkat untuk diunduh; dokumen bisa disimpan ke Artifacts.
  - Gambar: endpoint OpenAI-compatible `/images/generations` atau Gemini native/Imagen, pilihan rasio aspek, pratinjau, unduh.
  - Video: job async OpenAI-compatible `/videos` atau Gemini Veo (`predictLongRunning`), polling status setiap 5 detik (maks. 10 menit), pratinjau, unduh.
  - Audio: TTS lewat `/audio/speech` (MP3/WAV/Opus) atau Gemini TTS, plus musik WAV 16-bit yang disintesis lokal di browser dari skor nada yang ditulis model chat. Musik bisa disimpan ke Artifacts.
- **API & keamanan**: `app/api/generate/route.ts` (`runtime = nodejs`, `maxDuration = 60`) hanya menerima sesi login, memakai ulang vault kredensial terenkripsi (`resolveAiConnectionForGeneration`), membatasi body 64 KB, rate limit `studio` 30/jam dan `studio-video` 180/jam, serta tidak pernah mengirim API key ke browser. Respons media inline dibatasi 3 MB; error provider ditampilkan apa adanya tanpa membuat sukses palsu. Model non-chat atau provider yang tidak mendukung endpoint media (termasuk Anthropic) ditolak dengan pesan jelas.
- **Format & validasi file**: `components/chat/artifacts.ts` mendapat pembangun PPTX/ODT/RTF, dan tombol Unduh di halaman Artifacts kini memakai `makeFile` sesuai format (termasuk artefak lama). Validasi lokal membuka PPTX dengan python-pptx (2 slide), DOCX dengan python-docx, serta memeriksa zip/XML ODT/PPTX/DOCX/XLSX, header RTF, PDF `%PDF-1.4`, dan WAV RIFF/WAVE.
- **Navigasi & halaman**: Studio ditambahkan ke sidebar workspace, sidebar chat, command palette, app shell, dashboard, dan empty state Artifacts (tautan ke Studio/AI). Halaman Artifacts menangani unduhan async dengan status `Menyiapkan…`, error alert, filter item rusak, ikon jenis berkas, dan ringkasan yang dinormalisasi. `/studio` masuk daftar route ber-auth.
- **Mobile chat**: tombol tiga titik (More) dipindah ke sisi kanan header mobile dan tidak lagi berada di tengah; kontrol kanan memakai `.nf-header-actions` dengan lebar otomatis dan gap rapat. Drawer mobile menampilkan riwayat chat penuh dengan scroll dan fade lembut (tidak terpotong).
- **Tes baru**: `tests/lib/ai/studio.test.ts` (format katalog, `stripFence`, `extractInlineMedia`, `pcmToWav`, validasi `SAFE_MODEL` termasuk penolakan `../secret`) dan `tests/chat/studio-artifacts.test.ts` (MIME/ekstensi docx/xlsx/pptx/odt/rtf/teks, sintesis WAV, penjaga XML paragraf PPTX). Total suite menjadi 11 file / 66 tes lulus; `npm run lint` 0 error (13 warning lama/baru), `npx tsc --noEmit -p tsconfig.json` bersih, `npm run build` lulus.
- **QA lokal dengan sesi Neon asli**: branch Neon sementara `qa-studio-20270101` (`br-winter-sea-bilsul3e`, endpoint `ep-summer-dawn-bihoq9y8`) dipakai dengan Neon Auth aktif dan migrasi 0005; branch primary tidak diubah. Akun QA asli dibuat lewat halaman register; karena email dummy tidak punya inbox, `emailVerified` akun QA ditandai `true` hanya di branch sementara agar login bisa diuji (bukan mock auth, bukan perubahan production). Provider diuji memakai stub OpenAI-compatible lokal `http://localhost:3999/v1` dengan 8 model dan 3 model chat terverifikasi.
- **Hasil QA browser**: login berhasil; `/providers` mendeteksi 8 model (3 chat, 1 gambar, 1 video, 3 audio/utilitas); katalog 60 preset bisa dicari dan tampil benar di desktop 1440×900 dan mobile 390×844; `/studio` menghasilkan PDF (`QA Brief.pdf`), PNG, MP3, WAV musik, dan MP4 video dengan polling job; unduhan Studio, unduhan Artifacts, dan simpan ke Artifacts bekerja. Respons chat menampilkan model `qa-chat-model`, provider lokal, durasi, token, dan detail langkah. Semua route (`/dashboard`, `/ai`, `/studio`, `/activity`, `/projects`, `/artifacts`, `/providers`, `/models`, `/personality`, `/connectors`, `/skills`, `/plugins`, `/memory`, `/settings`) dicek tanpa overflow horizontal di 390×844 dan 1440×900; drawer mobile dan header tiga titik rapi.
- **Batasan**: hanya stub OpenAI-compatible lokal yang diuji live; provider eksternal dan gateway Free Claude Code nyata belum diuji. Format dokumen mencakup 15 format umum, bukan seluruh format yang ada di dunia. Hasil media tidak disimpan ke Artifacts (hanya dokumen dan musik) dan dibatasi 3 MB per respons inline. PDF dibuat sebagai PDF teks sederhana, bukan mesin tata letak penuh; file Office dibuat dari teks markdown model sehingga kompleksitas dokumen terbatas. Branch QA, endpoint, auth, dan file sementara dibersihkan setelah QA; branch primary Neon tetap belum menerapkan migrasi 0005.

## Belum dikerjakan / belum diverifikasi

- Terapkan `migrations/0005_workspace_memories.sql` ke branch primary Neon (production) setelah review/approval; saat ini tabel `workspace_memories` hanya ada di branch QA sementara yang sudah dihapus, sehingga `/memory` di production akan error sampai migrasi diterapkan.
- Host persis `DATABASE_URL` Production belum bisa dibaca karena env bertipe `sensitive`; login dan chat di deployment production belum diuji ulang dengan sesi Neon asli. QA sesi asli sejauh ini memakai branch Neon sementara.
- Provider eksternal (OpenAI-compatible cloud, Anthropic Messages, Gemini native, Groq, OpenRouter, Cerebras) dan gateway Free Claude Code nyata belum diuji live; hanya stub OpenAI-compatible lokal yang teruji, termasuk untuk Studio (gambar, video, TTS, musik).
- Studio belum diuji dengan endpoint media nyata; kualitas/kompatibilitas `/images/generations`, `/videos`, `/audio/speech`, Gemini TTS/Veo, dan batas ukuran respons 3 MB bisa berbeda per provider. Format dokumen mencakup 15 format; format lain di luar daftar belum didukung.
- Dua shell aplikasi masih dipakai: `WorkspaceShell` (dashboard, activity, projects, artifacts, models, skills, memory, settings) dan `nf-app-shell` (ai, providers, connectors, personality, plugins). Sebagian tautan sidebar memakai `<a href>` biasa sehingga memicu full reload; belum disatukan.
- Fallback `/api/chat` hanya berjalan selama batas waktu request langsung (±52 detik) dan tidak dapat dilanjutkan setelah reload; jalur durable job membutuhkan runtime dengan dukungan Workflow (Node.js ≥22.13 atau Vercel).
- QA keyboard walkthrough (Tab, Esc, panah dropdown/palette) dan screenshot regression otomatis belum dibuat.
- Audit sisa CSS legacy di `components/chat/extras.css`, `chat.css`, `chat-layout.css` dan hard-code warna di component yang belum memakai token.
- Validasi respons metadata provider eksternal nyata (OpenAI, Gemini, Anthropic, Groq, OpenRouter, Cerebras) untuk memastikan klasifikasi kapabilitas sesuai; saat ini baru diuji dengan stub OpenAI-compatible lokal dan unit test.
- `app/workspace.css` belum diimpor di mana pun (CSS mati) dan perlu diputuskan apakah dihapus atau dipakai.

## Rencana lanjut (urutan prioritas)

1. Review dan merge PR `feat/studio-generation-catalog`; setelah merge, buka `/studio` dan katalog provider di deployment Vercel.
2. Terapkan `migrations/0005_workspace_memories.sql` ke branch primary Neon (production) agar `/memory` berfungsi; branch QA sudah dibersihkan.
3. Verifikasi login dan chat di production Vercel dengan sesi Neon asli, serta cek `DATABASE_URL` production mengarah ke endpoint yang benar.
4. Uji live minimal satu provider OpenAI-compatible cloud dan satu provider native (Anthropic/Gemini), plus gateway Free Claude Code jika tersedia; lanjutkan uji endpoint media Studio (gambar/video/TTS) dan catat hasil tanpa mengklaim yang belum diuji.
5. Satukan shell aplikasi atau minimal ganti tautan sidebar `<a>` menjadi navigasi client agar berpindah halaman tanpa full reload.
6. Keyboard walkthrough, bereskan CSS legacy/mati, dan pertimbangkan screenshot regression test.
7. Update `AGENT_CONTINUITY.md` / `DESIGN.md` bila ada keputusan baru; buka PR lanjutan dengan trailer `Co-authored-by: Perplexity <noreply@perplexity.ai>`.

## Perintah & catatan teknis

- Dev server QA: `(set -m; npx next dev -p 3101 > /tmp/neftis-dev2.log 2>&1 &)` lalu buka `http://localhost:3101`.
- Sebelum commit: `pkill -f "next dev -p 3101"`; `git checkout -- AGENTS.md .gitignore next-env.d.ts 2>/dev/null || true; rm -f package-lock.json tsconfig.tsbuildinfo`; jangan pernah commit `.env.local`.
- Cek wajib sebelum PR: `npm run lint` (baseline 0 error), `npm test -- --run` (11 file / 66 test), `npx tsc --noEmit -p tsconfig.json`, `npm run build`.
- localStorage QA: `neftis:theme:v1` (`dark`/`light`), `neftis:palette:v1` (`neftis`), riwayat chat `nf-chats` (field `updatedAt` ms), mode router `nf-router-mode` (`auto`/`manual`). Tema Natal sudah dihapus.
- Halaman `/providers`, `/plugins`, `/personality`, `/connectors`, `/` bisa diakses anonim; `/dashboard`, `/models`, `/projects`, `/memory`, `/settings`, `/activity`, `/artifacts`, `/skills`, `/studio` redirect ke `/login` tanpa sesi Neon asli.
- View yang dirender lewat state ChatApp (Skills/Plugins/Personality/Connectors/API keys) memakai scroll container `.nf-settings-page`, bukan window.
- Jangan ubah kontrak: auth, vault BYOK terenkripsi, route verify, skema DB, streaming chat. Perubahan visual/additive saja.
