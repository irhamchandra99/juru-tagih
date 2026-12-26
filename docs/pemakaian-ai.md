# Pemakaian AI

| Tanggal | Alat AI | Dipakai untuk apa | Bagian mana | Diperiksa siapa |
| --- | --- | --- | --- | --- |
| 2026-12-26 | Claude Code (Claude Opus 5.6) | Menyiapkan struktur folder, konfigurasi stack, aturan ESLint, endpoint health, halaman awal, dokumen awal, dan salinan PRD ke Markdown | Seluruh repo | |
| 2026-12-26 | Claude Code (Claude Opus 5.6) | Menulis dan menguji migration, RLS, hitungan level, seed demo, skema bersama, API pelanggan, login demo, dan penyegaran sesi | BE Data, `shared/`, `frontend/app/api/`, `frontend/proxy.ts` | |
| 2026-12-26 | Claude Code (Claude Opus 5.6) | Menulis dan menguji pembayaran atomik, API pelanggan, kasbon, dan tagihan, query untuk BE Agent, serta dokumentasi API | BE Data, `shared/`, `frontend/app/api/`, `docs/api.md`, baris env di README | |
| 2026-12-26 | Claude Code (Claude Opus 5.6) | Menulis dan menguji pengiriman pesan, reset demo, API pesan, fungsi untuk BE Agent, dan dokumentasinya | BE Data, `shared/`, `frontend/app/api/`, `docs/api.md` | |
| 2026-12-26 | Antigravity | Menyusun rencana Phase 1–4, mengimplementasikan fondasi BE Agent Phase 1 (pemilihan model Gemini & OpenAI-compatible, skema shared agent/draf, sanitasi privasi & tool `cariKasbonTelat`, `POST /api/agent` awal), dan menjalankan verifikasi lokal | BE Agent, `shared/`, `frontend/app/api/agent/`, `.env.example`, `docs/` | |
| 2026-12-26 | Antigravity | Mengimplementasikan dan memverifikasi BE Agent Phase 2 (6 tool AI SDK, modul cicilan & etika deterministik, system prompt & orkestrator streaming SSE `streamText`, query serta endpoint baca `GET /api/agent`, `GET /api/agent/:id`, `GET /api/draf`, dan dokumentasi `docs/api-agent.md`) | BE Agent, `frontend/app/api/agent/`, `frontend/app/api/draf/`, `docs/` | |
| 2026-12-26 | Antigravity | Mengimplementasikan dan memverifikasi BE Agent Phase 3 (`backend-agent/src/approval/proses-draf.ts`, endpoint `PATCH /api/draf/:id`, finalisasi `docs/api-agent.md`, serta pengujian penuh jalur persetujuan dan 5 tindakan Level 3) | BE Agent, `frontend/app/api/draf/`, `docs/` | |
