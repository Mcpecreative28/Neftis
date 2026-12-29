# Log Rombak Neftis (progress)

Rencana induk: instruksi "Rombak Total Neftis". Satu PR per tahap, merge ke main setelah CI.

## Status tahap

| Tahap | PR | Status |
| --- | --- | --- |
| 1. Audit | [#106](https://github.com/Mcpecreative28/Neftis/pull/106) | selesai, merge |
| 2. Token dan komponen dasar | tahap ini | berjalan |
| 3. Shell dan chat | - | belum |
| 4. Halaman lain | - | belum |
| 5. Provider (BYOK) | - | belum |
| 6. Fitur AI | - | belum |
| 7. Tema Natal | PR ini | selesai (dimajukan, mandiri) |
| 8. Tes, performa, dokumentasi | - | belum |

## Temuan penting

- `app/globals.css` mengimpor `../styles/tokens.css` yang belum ada; tahap 2 membuat file itu sehingga impor kembali valid.
- Kandidat modul mati: `components/connectors/ConnectorHub.tsx`, `lib/connectors/catalog.ts` (lihat `docs/AUDIT.md`).
- ``ChatApp.tsx`` (±74 KB) dan ``panels.tsx`` (±62 KB) akan dipecah di tahap 3.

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
