# Laporan Phase 1: Fondasi (26–27 Des)

Terakhir diperbarui: 2026-12-26

## BE Data

### Selesai

- Package `@juru-tagih/backend-data` beserta struktur foldernya, client Supabase sesi dan admin, serta `GET /api/health/data`.
- Delapan tabel PRD, index, hak akses, dan Row Level Security sudah terpasang di project Supabase online.
- Level pelanggan dihitung di SQL lewat view `ringkasan_pelanggan`.
- Data demo lewat `npm run seed:demo`: satu akun, satu warung, 5 pelanggan, 15 kasbon, 10 pembayaran.
- Skema Zod dan tipe untuk pelanggan, kasbon, dan bentuk error di `shared/`.
- `GET /api/pelanggan`, `POST /api/demo/masuk`, dan `frontend/proxy.ts` untuk menyegarkan sesi.

### Belum

- API lain di PRD. Jadwalnya phase 2 dan 3.
- Pembayaran belum otomatis mengurangi `kasbon.sisa`. Dikerjakan bersama API bayar simulasi.
- Belum diuji di Vercel, karena web belum di-deploy.

### Masalah

- Tidak ada yang menghambat.
- `DEMO_EMAIL` dan `DEMO_PASSWORD` belum ditulis di tabel env README.

### Bukti

Diuji 2026-12-26 dari laptop ke project Supabase online:

- Seed dijalankan dua kali, jumlah data tetap sama dan data warung lain tidak terhapus.
- Bu Sari level 1, Pak Budi level 2, Pak Joko level 3, Bu Rina dan Pak Dedi level 0.
- User kedua tidak bisa membaca data warung demo di semua tabel, dan percobaan mengubah atau menambah datanya gagal. User tes sudah dihapus.
- Tanpa login, semua tabel dan view menolak akses, dan `GET /api/pelanggan` membalas 401.
- Setelah masuk akun demo, `GET /api/pelanggan` mengembalikan 5 pelanggan. Sesi tetap ada di request berikutnya, juga setelah token kedaluwarsa disegarkan.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

### Langkah berikutnya

- Phase 2: API tambah pelanggan, detail pelanggan, tambah kasbon, dan rincian tagihan.
- Isi env yang sama di Vercel saat deploy.

## BE Agent

### Selesai

- Package `@juru-tagih/backend-agent` beserta struktur foldernya.
- Pemilihan model AI di `backend-agent/src/agent/model.ts` dan `GET /api/health/agent`: mempertahankan default Gemini (`GOOGLE_GENERATIVE_AI_API_KEY` + `GEMINI_MODEL`) serta menambah dukungan opsional OpenAI-compatible (`AI_BASE_URL` + `AI_API_KEY` + `AI_MODEL` via `@ai-sdk/openai-compatible` 3.0.112). Variabel opsional dicatat di `.env.example` dan `docs/keputusan.md`.
- Skema Zod dan tipe bersama di `shared/src/agent.ts`, `shared/src/draf.ts`, serta tambahan kode error `kuota_ai_habis` dan `ai_gagal` di `shared/src/error.ts`.
- Sanitasi privasi (`backend-agent/src/tools/sanitasi.ts`) dan tool pertama `cariKasbonTelat` (`backend-agent/src/tools/cari-kasbon-telat.ts`) yang memanggil `ambilKasbonTelat(supabase)` lalu membuang `token_tagihan` sebelum dikirim ke model AI.
- Versi awal `POST /api/agent` (`backend-agent/src/api/agent.ts`) dan route tipis `frontend/app/api/agent/route.ts` (`export const maxDuration = 60;`).

### Belum

- Pengujian live pemanggilan model AI terhadap `POST /api/agent` (menunggu env API key & model AI diisi di `frontend/.env.local`).
- Lima tool lain, kalkulator cicilan & pemeriksa etika, streaming SSE, penyimpanan `tugas_agent`/`langkah_agent`, dan `GET /api/draf` (jadwal Phase 2).

### Masalah

- Variabel AI (`GOOGLE_GENERATIVE_AI_API_KEY` + `GEMINI_MODEL` atau `AI_BASE_URL` + `AI_API_KEY` + `AI_MODEL`) di `frontend/.env.local` belum diisi, sehingga uji live baru memverifikasi autentikasi, validasi input, pembacaan data demo Supabase, dan balasan `503 layanan_belum_siap`.

### Bukti

Diuji 2026-12-26 secara lokal terhadap project Supabase online:

- `npm run lint` (0 warning), `npm run typecheck` (4 workspace), dan `npm run build` lolos, termasuk saat env kosong (`frontend/.env.local` dinonaktifkan sementara).
- `GET /api/health/data` membalas 200 (`envTerisi: true`) dan `GET /api/health/agent` membalas 200 (`envTerisi: false`).
- `POST /api/agent` tanpa login membalas 401 `belum_masuk`.
- Setelah `POST /api/demo/masuk`, `GET /api/pelanggan` membalas 200 (5 pelanggan demo terbaca).
- `POST /api/agent` dengan instruksi kosong atau key asing membalas 400 `input_tidak_valid`, dan dengan input valid saat env AI kosong membalas 503 `layanan_belum_siap`.

### Langkah berikutnya

- Isi kredensial AI di `frontend/.env.local` lalu uji live `POST /api/agent` agar model AI benar-benar memanggil `cariKasbonTelat` terhadap data demo.
- Lanjut ke Phase 2: 6 tool lengkap, streaming SSE, log tahan reload (`GET /api/agent`, `GET /api/agent/:id`), dan `GET /api/draf`.

## FE

### Selesai

- Next.js, TypeScript strict, Tailwind CSS, dan shadcn/ui (button, card, input, badge).
- Halaman `/` sederhana bertuliskan "Juru Tagih".
- Route tipis untuk kedua endpoint health.
- Aturan arah import di ESLint.

### Belum

- Kerangka halaman lain.
- Deploy ke Vercel.

### Masalah

- Tidak ada.

### Bukti

- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos dengan env kosong.
- Halaman `/` di dev server lokal membalas 200.

### Langkah berikutnya

- Buat kerangka halaman sesuai PRD, lalu deploy ke Vercel.
