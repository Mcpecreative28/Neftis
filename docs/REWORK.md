# Log Rombak Neftis (progress)

Rencana induk: instruksi "Rombak Total Neftis". Satu PR per tahap, merge ke main setelah CI.

## Status tahap

| Tahap | PR | Status |
| --- | --- | --- |
| 1. Audit | [#106](https://github.com/Mcpecreative28/Neftis/pull/106) | selesai, merge |
| 2. Token dan komponen dasar | [#107](https://github.com/Mcpecreative28/Neftis/pull/107) | selesai, merge |
| 3. Shell dan chat | [#118](https://github.com/Mcpecreative28/Neftis/pull/118)–[#131](https://github.com/Mcpecreative28/Neftis/pull/131) | berjalan; fondasi UX, komponen, job runner, request context, persistence, dan transient UI state sudah merge |
| 4. Halaman lain | - | belum |
| 5. Provider (BYOK) | [#109](https://github.com/Mcpecreative28/Neftis/pull/109) | sebagian (lapisan adapter + tes; kolom header tambahan butuh persetujuan skema) |
| 6. Fitur AI | - | belum |
| 7. Tema Natal | PR ini | selesai (dimajukan, mandiri) |
| 8. Tes, performa, dokumentasi | [#109](https://github.com/Mcpecreative28/Neftis/pull/109) | sebagian (unit tes adapter, URL, tema) |

## Temuan penting

- `app/globals.css` mengimpor `../styles/tokens.css` yang belum ada; tahap 2 membuat file itu sehingga impor kembali valid.
- Kandidat modul mati: `components/connectors/ConnectorHub.tsx`, `lib/connectors/catalog.ts` (lihat `docs/AUDIT.md`).
- `ChatApp.tsx` sudah mulai dipecah: sidebar, composer, empty state, dan renderer pesan dipindah ke komponen khusus; registri prefix/preset dipakai ulang dari modul yang sudah ada.
- `panels.tsx` sekarang menjadi facade re-export; implementasi Models, MCP, Skills, Personality, dan Plugins berada di `components/chat/panels/`.
- Setelah PR #131, `ChatApp.tsx` sekitar 22.3 KB / 456 baris (sebelumnya sekitar 81 KB / 1.172 baris). Request routing/payload, system context, persistent state, transient UI state, online/clock lifecycle, voice input/playback, dan attachment ingestion sudah dipindah ke modul khusus. Event handler tingkat fitur masih perlu dipisah secara selektif.

## Catatan tahap 2

- `styles/tokens.css`: sumber tunggal token (warna peran, tipografi, spasi, radius, bayangan, durasi 150-250 ms), tema terang/gelap, peta `@theme inline` untuk Tailwind 4, klem global `prefers-reduced-motion`.
- `app/design-system.css` tinggal baseline elemen; definisi token dipindah, tidak ditimpa.
- Komponen dasar baru: `components/ui/button.tsx`, `icon-button.tsx`, `field.tsx` (TextField, TextAreaField, SelectField), `badge.tsx`. Tanpa warna hard-coded, tanpa !important.

## Catatan tahap tema Natal (dimajukan)

- `lib/holiday.ts`: logika murni jendela 1 Des-6 Jan + keputusan tema (mudah diuji).
- `components/theme/HolidayTheme.tsx`: memasang `data-holiday="xmas"`, salju ringan (26 butir, 12 detik, hanya layar awal), mati otomatis di perangkat lemah (`saveData`, RAM/cores rendah) dan `prefers-reduced-motion`, tombol "Matikan tema Natal" yang tersimpan di localStorage.
- `app/holiday.css`: hanya override token (hijau pinus, merah tua, emas) + animasi salju transform/opacity.
- `app/layout.tsx`: boot script mencegah kedipan tema; `HolidayTheme` dipasang di root layout.
- Setelah 6 Januari atribut dilepas otomatis; tema normal kembali tanpa redeploy.

## Catatan tahap provider + pengujian

- `lib/ai/adapters.ts`: lapisan adapter seragam (openai-compatible, anthropic, gemini; base URL kustom default openai-compatible). Integrasi adapter ke jalur eksekusi provider harus tetap diaudit terpisah; jangan menganggap adapter aktif hanya karena modul dan tes tersedia.
- Tes vitest murni (tanpa jaringan): ``tests/lib/ai/meta.test.ts``, ``tests/lib/ai/engine.test.ts``, ``tests/lib/security/safe-fetch.test.ts``, ``tests/lib/holiday.test.ts``.
- `ci.yml`: menambah langkah `npm test`.
- Kolom "header tambahan" per koneksi memerlukan perubahan skema (`ai_connections`); tidak dilakukan tanpa persetujuan. Tes koneksi sudah ada (`probe`, `/api/verify`), pesan error 401/402/403/429 sudah ada.

## Insiden CI dan perbaikan

- PR #107 memperkenalkan type error: `Spinner` dipanggil dengan prop `size` yang tidak ada; `next build` gagal dan CI merah pada #107, #108, #109, serta push main berikutnya.
- Perbaikan di PR [#110](https://github.com/Mcpecreative28/Neftis/pull/110) (merge). CI pada rangkaian refactor chat terbaru sudah diperiksa langsung: lint, unit tests, dan production build lulus pada PR yang digabung.

## Tahap 3 — progres pemecahan chat

- PR #118: fondasi UX P0 chat (mode composer, header mobile, quick settings, response details, status offline/fallback, pemulihan draft) — merge; CI lint/test/build lulus.
- PR #119: panel Models, MCP, Skills, Personality, Plugins dipisah menjadi modul; `panels.tsx` dipertahankan sebagai facade kompatibilitas — merge; CI lulus.
- PR #120: sidebar workspace dan riwayat chat dipindah ke `ChatSidebar.tsx` — merge; CI lulus.
- PR #121: empty state dan renderer percakapan dipindah ke `EmptyState.tsx` dan `ConversationMessages.tsx` — merge; CI lulus.
- PR #122: composer, lampiran, mode chips, textarea, send/stop/mic, drag/drop dan paste dipindah ke `ChatComposer.tsx` — merge; CI lulus.
- PR #123: registri prefix AI, preset personality, navigasi, dan suggestion config tidak lagi diduplikasi di ChatApp — merge; CI lulus.
- PR #124: response details dan quick settings dipindah ke `ChatOverlays.tsx` — merge; CI lulus.
- PR #125: loop job chat/Work, polling, progress events, cancellation, dan recovery draft dipindah ke `chat-runner.ts`; event reader memakai `stream.ts` — merge; CI lint/test/build lulus.\n- PR #126: task mapping, BYOK route selection, message/attachment serialization, dan request body dipindah ke `chat-request.ts`; tes routing dan payload ditambahkan — merge; CI lulus.\n- PR #127: state persisten chat/proyek/skill/preferences/level, active selection, hidrasi dan persistensi localStorage dipindah ke `useChatPersistence.ts`; storage keys, URL selection, batas 50 chat, dan attachment metadata dipertahankan — merge; CI lulus.\n- PR #128: system context builder dipindah ke `chat-system-context.ts`; preset, profil, proyek aktif, AI prefix, Cognee, waktu/bahasa, local memory, dan skill aktif dipertahankan — merge; CI lulus.\n- PR #129: transient UI state, refs, online/offline listener, dan clock lifecycle dipindah ke `useChatUiState.ts`; voice recognition, abort ref, toast, overlay, dan job pause state tetap berada pada lifecycle ChatApp yang sama — merge; CI lulus.\n- PR #130: microphone recognition dan speech playback dipindah ke `useChatVoice.ts`; transkrip interim/final, locale Indonesia, error permission/network/audio, one-shot recognition, dan playback toggle dipertahankan — merge; CI lint/test/build lulus.

### Langkah berikutnya

1. Pisahkan state dan request-context dari `ChatApp.tsx` tanpa mengubah kontrak BYOK, payload, localStorage, dan auth.
2. Audit komponen lama `Composer.tsx`, `MessageList.tsx`, `ChatHistory.tsx`, `ChatLayout.tsx`. Hapus hanya setelah seluruh repo membuktikan tidak ada import langsung maupun barrel consumer.
3. Audit event handler yang masih tertinggal di \`ChatApp.tsx\`; pindahkan hanya jika batas dependensi dan lifecycle-nya jelas.
4. Konsolidasikan stylesheet chat sesuai `DESIGN.md` setelah pemetaan selector/import dan regresi visual; jangan hapus CSS hanya berdasarkan nama file.
5. Jalankan browser QA nyata pada viewport PRD (320, 360, 390, 430, 768, 1024, 1440) dan keyboard walkthrough. Sampai dijalankan, hasil tersebut tetap NOT VERIFIED.
