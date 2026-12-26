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
- Pemilihan model Gemini dari env `GEMINI_MODEL` (`model.ts`). Baru lolos typecheck, belum dicoba memanggil Gemini.
- `GET /api/health/agent`.

### Belum

- Gemini memanggil 1 tool.

### Masalah

- API key Gemini dan nama model belum ditentukan.

### Bukti

- `GET /api/health/agent` di dev server lokal membalas 200: `{"package":"@juru-tagih/backend-agent","envTerisi":false}`.

### Langkah berikutnya

- Siapkan API key, pilih model, lalu buat satu tool percobaan.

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
