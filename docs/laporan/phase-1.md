# Laporan Phase 1: Fondasi (26–27 Des)

Terakhir diperbarui: 2026-12-26

## BE Data

### Selesai

- Package `@juru-tagih/backend-data` beserta struktur foldernya.
- Kode client Supabase untuk sesi pengguna (`sesi.ts`) dan client admin khusus server (`admin.ts`). Baru lolos typecheck, belum dicoba ke project Supabase.
- `GET /api/health/data`.

### Belum

- Tabel, Row Level Security, data dummy, dan akun demo.
- Penyegaran sesi login lewat `proxy.ts`.

### Masalah

- Project Supabase belum ada, jadi koneksi belum bisa diuji.

### Bukti

- `GET /api/health/data` di dev server lokal membalas 200: `{"package":"@juru-tagih/backend-data","envTerisi":false}`.

### Langkah berikutnya

- Buat project Supabase, lalu tulis migration tabel sesuai PRD.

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
