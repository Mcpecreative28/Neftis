# AGENT_CONTINUITY — Neftis V2

> Catatan progres rombak UI terbaru (Prism Aurora / Soft Prism, PR #146–#147 dan lanjutannya) ada di [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Status (2026-12-31)

- Repository: https://github.com/Mcpecreative28/Neftis
- Branch utama: `main`.
- Rombak mengikuti PRD/master prompt Neftis V2. Log tahap dan rincian PR: `docs/REWORK.md`; audit awal: `docs/AUDIT.md`.
- PR #106–#110: audit, token/UI primitives, holiday theme, AI adapter/test foundation, dan perbaikan CI sudah merge.
- PR #118–#136: rangkaian fondasi UX dan pemecahan modul ChatApp sudah merge. Rinciannya ada di `docs/REWORK.md`.
- Main CI untuk merge PR #136: run [52993461832](https://github.com/Mcpecreative28/Neftis/actions/runs/52993461832), commit `56909b5bcea9b90d1e17f25bba37c1b576008a77`, status SUCCESS (install, ESLint, unit tests, production build).
- Rangkaian refactor chat mengurangi tanggung jawab dalam ChatApp dengan memindahkan komponen, runner/request/context, persistence, voice, attachments, dan action hooks ke modul terpisah.
- Refactor struktural belum sama dengan redesign visual menyeluruh. Jangan menyatakan semua halaman sudah dirombak atau browser QA sudah lolos tanpa pengujian langsung.
- Belum ada verifikasi browser QA pada viewport PRD (320, 360, 390, 430, 768, 1024, 1440 px) dan keyboard walkthrough.

## Struktur chat setelah PR #136

```text
components/chat/
├── ChatApp.tsx
├── chat-runner.ts
├── chat-request.ts
├── chat-system-context.ts
├── chat-skill-import.ts
├── useChatPersistence.ts
├── useChatUiState.ts
├── useChatVoice.ts
├── useChatAttachments.ts
├── useChatConversationActions.ts
├── useChatNavigationActions.ts
├── useChatStopAction.ts
├── useChatMessageActions.ts
├── stream.ts
├── ChatSidebar.tsx
├── ChatComposer.tsx
├── ChatHeader.tsx
├── ChatOverlays.tsx
├── ConversationMessages.tsx
├── EmptyState.tsx
└── panels/
```

## Area audit terbuka

1. Work + MCP contract: pastikan job route dan workflow menyelesaikan konfigurasi MCP melalui sumber server-side yang aman; jangan mengandalkan config client yang tidak lengkap.
2. FreeLLMAPI: periksa env `NEFTIS_FREE_LLM_BASE_URL`, `NEFTIS_FREE_LLM_API_KEY`, dan `NEFTIS_FREE_LLM_MODEL` pada environment deploy, lalu verifikasi alur routing.
3. Provider lokal: preset Ollama/loopback tidak dapat diasumsikan bisa diakses dari server Vercel. Pertahankan SSRF protection dan desain jalur lokal yang benar.
4. Adapter AI: pastikan adapter benar-benar terhubung ke jalur eksekusi runtime, bukan hanya tersedia sebagai modul.
5. Persistensi: Memory, Projects, Skills, dan sebagian chat state masih menggunakan localStorage; audit opsi sinkronisasi lintas perangkat sebelum migrasi.
6. Komponen lama: audit `Composer.tsx`, `MessageList.tsx`, `ChatHistory.tsx`, dan `ChatLayout.tsx` beserta seluruh barrel/import sebelum menghapus.
7. Docs lain: cek konsistensi `docs/REWORK.md`, `docs/AUDIT.md`, dan dokumen desain saat scope implementasi berubah.

## Aturan kerja

- Ikuti PRD dan keputusan pengguna; jangan mengganti arah produk atau menghapus fitur tanpa alasan dan verifikasi.
- Pertahankan auth, BYOK, data pengguna, request payload, dan kontrak API kecuali ada audit serta tes khusus.
- Kerjakan perubahan melalui branch dan PR. Squash merge hanya setelah PR terbuka, bukan draft, mergeable, head SHA terverifikasi, dan seluruh CI checks lulus.
- Setelah merge, cek workflow CI yang berjalan pada `main`; jika gagal, baca log, perbaiki, dan verifikasi ulang sebelum melanjutkan.
- Jangan mengklaim deployment production atau visual QA berhasil tanpa bukti aktual.
- Hindari menghapus komponen/CSS berdasarkan nama file saja; cari seluruh consumer dan selector terlebih dahulu.
- Perubahan skema database atau perilaku yang berdampak pada data memerlukan persetujuan pengguna.
- User bekerja dari perangkat mobile; berikan instruksi file/lokasi yang presisi jika perlu langkah manual.

## Urutan kerja berikutnya

1. Selesaikan audit komponen legacy dan handler sisa ChatApp.
2. Audit kontrak Work/MCP, provider adapter, FreeLLMAPI, dan provider loopback.
3. Rencanakan persistensi lintas perangkat untuk fitur yang masih localStorage.
4. Lanjutkan redesign visual per area sesuai PRD, bukan sekadar refactor file.
5. Jalankan browser QA responsif dan keyboard walkthrough sebelum menyatakan siap.
