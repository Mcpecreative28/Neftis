# Log Rombak Neftis (progress)

Rencana induk: instruksi "Rombak Total Neftis". Perubahan dilakukan bertahap melalui PR; merge ke `main` setelah pemeriksaan CI berhasil.

## Status tahap

| Tahap | PR | Status |
| --- | --- | --- |
| 1. Audit | [#106](https://github.com/Mcpecreative28/Neftis/pull/106) | selesai, merge |
| 2. Token dan komponen dasar | [#107](https://github.com/Mcpecreative28/Neftis/pull/107) | selesai, merge |
| 3. Shell dan refactor chat | [#118](https://github.com/Mcpecreative28/Neftis/pull/118)–[#136](https://github.com/Mcpecreative28/Neftis/pull/136) | rangkaian refactor chat sudah merge; audit integrasi dan QA visual masih perlu dilakukan |
| 4. Halaman lain | — | belum dimulai sebagai rangkaian implementasi menyeluruh |
| 5. Provider (BYOK) | [#109](https://github.com/Mcpecreative28/Neftis/pull/109) | lapisan adapter dan tes tersedia; integrasi runtime tetap perlu diverifikasi. Perubahan skema untuk header tambahan belum disetujui |
| 6. Fitur AI | — | audit lanjutan diperlukan |
| 7. Tema Natal | [#108](https://github.com/Mcpecreative28/Neftis/pull/108) | selesai; aktif pada jendela 1 Desember–6 Januari |
| 8. Tes, performa, dokumentasi | [#109](https://github.com/Mcpecreative28/Neftis/pull/109), #118–#136 | lint, unit tests, dan production build lulus pada rangkaian PR; browser QA belum diverifikasi |

## Temuan penting

- `app/globals.css` mengimpor `../styles/tokens.css`; file token dibuat pada tahap 2 agar impor valid.
- Kandidat modul mati: `components/connectors/ConnectorHub.tsx`, `lib/connectors/catalog.ts` (lihat `docs/AUDIT.md`). Jangan hapus sebelum seluruh import dan barrel consumer diperiksa.
- Implementasi panel Models, MCP, Skills, Personality, dan Plugins berada di `components/chat/panels/`; `panels.tsx` dipertahankan sebagai facade re-export.
- ChatApp sudah dipecah ke komponen presentasi, runner/request/context, persistence, state UI, voice, attachments, serta action hooks. Pemecahan ini adalah refactor struktur, bukan bukti bahwa seluruh UI sudah mengalami redesign visual.
- Work + MCP contract, FreeLLMAPI environment/routing, localhost provider URLs, dan persistensi lintas perangkat masih merupakan area audit fungsional terpisah.
- Browser QA pada viewport PRD belum dijalankan; jangan menyatakan tampilan sudah lolos verifikasi visual.

## Catatan tahap 2

- `styles/tokens.css`: sumber token warna peran, tipografi, spasi, radius, bayangan, durasi, tema terang/gelap, pemetaan `@theme inline` Tailwind 4, dan aturan `prefers-reduced-motion`.
- `app/design-system.css` menjadi baseline elemen; definisi token dipindahkan ke sumber tunggal.
- Komponen dasar: `components/ui/button.tsx`, `icon-button.tsx`, `field.tsx` (TextField, TextAreaField, SelectField), dan `badge.tsx`.

## Catatan tahap tema Natal

- `lib/holiday.ts`: logika murni jendela 1 Desember–6 Januari dan keputusan tema.
- `components/theme/HolidayTheme.tsx`: atribut `data-holiday="xmas"`, salju ringan pada layar awal, dukungan reduced motion/perangkat rendah, dan preferensi untuk mematikan tema melalui localStorage.
- `app/holiday.css`: override token dan animasi salju.
- `app/layout.tsx`: boot script untuk mencegah kedipan tema.
- Setelah 6 Januari, tema kembali normal secara otomatis tanpa redeploy.

## Catatan provider dan pengujian

- `lib/ai/adapters.ts`: adapter untuk OpenAI-compatible, Anthropic, Gemini, serta base URL kustom. Keberadaan adapter dan unit test tidak otomatis membuktikan semua jalur runtime sudah menggunakannya.
- Tes Vitest mencakup metadata/engine AI, safe fetch, dan holiday logic.
- CI menjalankan install, ESLint, unit tests, dan production build.
- Kolom header tambahan per koneksi memerlukan perubahan skema `ai_connections`; jangan mengubah skema tanpa persetujuan.

## Insiden CI

- PR #107 memperkenalkan type error karena prop `size` tidak tersedia pada `Spinner`; masalah diperbaiki melalui PR [#110](https://github.com/Mcpecreative28/Neftis/pull/110).
- Pada rangkaian refactor chat, setiap PR yang digabung telah melewati pemeriksaan lint, unit tests, dan production build.
- Main CI setelah merge PR #136: run [52993461832](https://github.com/Mcpecreative28/Neftis/actions/runs/52993461832), commit `56909b5bcea9b90d1e17f25bba37c1b576008a77`, conclusion `success`.

## Tahap 3 — progres pemecahan chat

- PR #118: fondasi UX P0 chat — mode composer, header mobile, quick settings, response details, status offline/fallback, dan pemulihan draft.
- PR #119: panel Models, MCP, Skills, Personality, Plugins dipisah; facade kompatibilitas dipertahankan.
- PR #120: sidebar dipindah ke `ChatSidebar.tsx`.
- PR #121: empty state dan renderer percakapan dipindah ke `EmptyState.tsx` dan `ConversationMessages.tsx`.
- PR #122: composer dan alur lampiran/interaksi dipindah ke `ChatComposer.tsx`.
- PR #123: metadata prefix, preset, navigasi, dan saran dipindah ke konfigurasi bersama.
- PR #124: quick settings dan response detail dipindah ke `ChatOverlays.tsx`.
- PR #125: orkestrasi chat/Work dipindah ke `chat-runner.ts`; polling, progress, cancellation, dan pemulihan draft dipertahankan.
- PR #126: pemetaan task, pemilihan route BYOK, serialisasi pesan/lampiran, dan request body dipindah ke `chat-request.ts`; tes ditambahkan.
- PR #127: hidrasi dan persistensi state chat dipindah ke `useChatPersistence.ts`; storage keys, URL selection, batas 50 chat, dan metadata lampiran dipertahankan.
- PR #128: builder system context dipindah ke `chat-system-context.ts`; preset, profil, proyek aktif, prefix, Cognee, waktu/bahasa, local memory, dan skill aktif dipertahankan.
- PR #129: transient UI state, refs, listener online/offline, dan lifecycle clock dipindah ke `useChatUiState.ts`.
- PR #130: pengenalan mikrofon dan speech playback dipindah ke `useChatVoice.ts`.
- PR #131: ingestion lampiran, validasi ukuran, remove/reset, dan state lampiran dipindah ke `useChatAttachments.ts`.
- PR #132: submit, retry, regenerate, edit-save, dan skill-add actions dipindah ke `useChatConversationActions.ts`.
- PR #133: navigasi chat, open view, dan delete/undo dipindah ke `useChatNavigationActions.ts`.
- PR #134: penghentian generasi dan pembatalan Work job dipindah ke `useChatStopAction.ts`.
- PR #135: copy clipboard dan unduh Markdown dipindah ke `useChatMessageActions.ts`.
- PR #136: import repository skill dan filter duplikat dipindah ke `chat-skill-import.ts`, dengan unit tests.

### Langkah berikutnya

1. Audit import dan penggunaan komponen lama `Composer.tsx`, `MessageList.tsx`, `ChatHistory.tsx`, dan `ChatLayout.tsx`. Hapus hanya jika tidak ada consumer.
2. Periksa handler yang tersisa di `ChatApp.tsx`; ekstrak hanya jika batas dependency dan lifecycle jelas.
3. Audit kontrak Work + MCP end-to-end, termasuk resolusi konfigurasi MCP di sisi server.
4. Audit FreeLLMAPI env, routing provider lokal/loopback, SSRF guard, dan integrasi adapter pada jalur runtime.
5. Tentukan migrasi persistensi lintas perangkat untuk Memory, Projects, Skills, dan chat history tanpa merusak data lokal.
6. Konsolidasikan stylesheet setelah pemetaan selector/import dan pemeriksaan regresi.
7. Jalankan browser QA nyata pada viewport 320, 360, 390, 430, 768, 1024, dan 1440 px serta keyboard walkthrough. Status saat ini: NOT VERIFIED.
