# Keputusan Rebuild Neftis v2

Branch: rebuild/v2 | Mulai: 2026-12-29

1. Stack tetap: Next.js 16, React 19, TS, Tailwind 4, Drizzle+Neon, Neon Auth, Workflow.
2. Branch: rebuild/v2 dari main. Satu PR di akhir. Tidak merge, tidak force-push.
3. Data vault (ai_connections, mcp_connections, ai_jobs, user_profiles) tidak dihapus.
4. CSS diganti total via tokens. Tidak ada !important. File >300 baris dipecah.
5. UI primitives di components/ui dulu.
6. Chat messages belum punya tabel → client-side + jobs sementara.
7. Adapter tunggal: listModels, chat stream, capabilities, testConnection.
8. Tema Natal: aksen + partikel ringan, 1 Des–6 Jan, bisa dimatikan.
9. i18n: satu kamus ID+EN.
10. Tidak sentuh main/produksi.

11. Chat Tahap 4: windowing pesan (48 terakhir + show earlier), layout 100dvh, komponen modular ChatHistory/MessageList/Composer/ChatLayout.
12. AppShell mendukung `sidebarContent` untuk riwayat chat.
