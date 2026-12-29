# AGENT_CONTINUITY — Rebuild Neftis v2

## Status (2026-12-29, sesi rombak total #2)
- Rombak total mengikuti instruksi "Rombak Total Neftis"; log lengkap per tahap: docs/REWORK.md, audit: docs/AUDIT.md.
- PR #106 merged: Tahap 1 audit (docs/AUDIT.md).
- PR #107 merged: Tahap 2 token (styles/tokens.css, sumber tunggal token + @theme inline Tailwind 4) dan komponen ui dasar (components/ui/button.tsx, icon-button.tsx, field.tsx, badge.tsx). design-system.css kini baseline elemen saja.
- PR #108 merged: Tema Natal (tahap 7 dimajukan): lib/holiday.ts (jendela 1 Des-6 Jan), components/theme/HolidayTheme.tsx (salju ringan layar awal 12 dtk, tombol mati, mati di perangkat lemah/reduced motion), app/holiday.css, boot script anti-kedip di app/layout.tsx.
- PR #109 merged: lapisan adapter lib/ai/adapters.ts + unit tes vitest (tests/lib/**) + langkah npm test di CI.
- PR #110 merged: perbaikan type error Spinner di components/ui/button.tsx (penyebab CI merah sejak #107).
- Insiden CI: run sebelum perbaikan gagal; status run terbaru di main belum terbaca dari lingkungan kerja (halaman Actions ter-cache). Verifikasi dulu sebelum kerja lanjut.
- File progres lokal sesi: /home/user/progress.md ( lingkungan agent, bukan repo).
- Kandidat mati belum dihapus: components/connectors/ConnectorHub.tsx, lib/connectors/catalog.ts (lihat AUDIT.md bagian 4).
- Next: tahap 3 pecah ChatApp.tsx (74 KB) & panels.tsx (62 KB) ke components/chat/*, integrasi AppShell (rencana lama di bawah masih relevan), lalu tahap 4 halaman.
- Kolom "header tambahan" BYOK menunggu persetujuan perubahan skema ai_connections.

## Status sebelumnya (2026-12-29)
- PR #103 merged to main (Tahap 1 + 2); rebuild/v2-shell: Tahap 3 Shell IN PROGRESS (app-shell.tsx 100dvh, sidebar collapsible, drawer, command palette Ctrl/Cmd+K, ToastProvider).

## User authorization
- May touch main, open PR, merge
