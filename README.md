# Juru Tagih

Aplikasi web yang membantu pemilik warung menagih kasbon. Pemilik memberi satu instruksi, AI agent menyiapkan tagihan yang disesuaikan dengan riwayat tiap pelanggan, dan pemilik memutuskan aksi yang berisiko.

Dibuat untuk Tech League 2026 GDGoC IPB, cabang Software Development.

- Status: tahap setup, fitur utama belum tersedia
- Link aplikasi: belum tersedia
- Video demo: belum tersedia
- Tim: belum tersedia

## Key Features

Semua fitur di bawah ini direncanakan dan **belum tersedia**:

- Catat kasbon dan data pelanggan
- Ruang kerja agent, termasuk log langkahnya
- Kotak persetujuan
- Halaman tagihan pelanggan
- Layar simulasi HP pelanggan

Rinciannya ada di [docs/PRD.md](docs/PRD.md).

## Tech Stack

| Bagian | Teknologi | Versi |
| --- | --- | --- |
| Framework | Next.js (App Router) | 16.5.3 |
| UI library | React | 19.3.1 |
| Bahasa | TypeScript | 6.0.3 |
| Tampilan | Tailwind CSS | 4.3.5 |
| Komponen | shadcn/ui (CLI `shadcn`) | 4.24.1 |
| Komponen dasar | Base UI (`@base-ui/react`) | 1.10.0 |
| AI agent | Vercel AI SDK (`ai`) | 7.1.20 |
| Penyedia model | `@ai-sdk/google` (Gemini API) | 4.0.149 |
| Validasi | Zod | 4.6.7 |
| Database dan login | `@supabase/supabase-js` | 2.121.0 |
| Sesi Supabase | `@supabase/ssr` | 0.12.7 |
| Pemeriksa kode | ESLint | 9.39.5 |
| Hosting | Vercel | belum tersedia |

Struktur repo:

```text
frontend/       Next.js: halaman, komponen, route API tipis
backend-data/   Supabase, query, handler API data
backend-agent/  Gemini, AI SDK, tool, persetujuan
shared/         skema Zod dan tipe bersama
docs/           PRD, keputusan, laporan
```

## System Prerequisites

- Node.js 22.13 atau lebih baru (setup diuji dengan 24.11.1)
- npm (setup diuji dengan 11.14.1)
- Koneksi internet saat build, karena font Geist diambil dari Google Fonts
- Project Supabase dan API key Gemini, baru dibutuhkan saat fiturnya tersedia

## Environment Variables

| Nama | Dipakai untuk | Rahasia |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Alamat project Supabase | Tidak |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Kunci publik Supabase, dibatasi Row Level Security | Tidak |
| `SUPABASE_SECRET_KEY` | Client admin di server, melewati Row Level Security | Ya |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Akses Gemini API | Ya |
| `GEMINI_MODEL` | Nama model Gemini | Tidak |
| `DEMO_EMAIL` | Email akun demo, untuk seed dan tombol masuk demo | Ya |
| `DEMO_PASSWORD` | Password akun demo, hanya dibaca di server | Ya |

Letakkan `.env.local` di folder **`frontend/`**, bukan di root, karena Next.js membaca env dari folder tempat aplikasinya berada:

```bash
cp .env.example frontend/.env.local
```

Isi nilainya di `frontend/.env.local`. File itu diabaikan Git dan tidak boleh di-commit. Aplikasi tetap bisa build dan jalan walaupun env masih kosong.

## Getting Started

Jalankan dari root repo. Beri tanda kutip kalau path foldernya mengandung spasi.

```bash
npm install
npm run dev
```

Buka <http://localhost:3000>.

Perintah lain:

```bash
npm run lint
npm run typecheck
npm run build
```

## Usage Example

Alur penagihan belum tersedia. Yang bisa dicoba sekarang adalah endpoint pemeriksaan:

```bash
curl http://localhost:3000/api/health/data
# {"package":"@juru-tagih/backend-data","envTerisi":false}

curl http://localhost:3000/api/health/agent
# {"package":"@juru-tagih/backend-agent","envTerisi":false}
```

`envTerisi` bernilai `true` kalau semua env milik package itu sudah diisi.

## Demo Credentials

Belum tersedia.

## License & Acknowledgments

- Lisensi: belum tersedia
- Dibangun dengan Next.js, Tailwind CSS, shadcn/ui, Vercel AI SDK, dan Supabase
- Pemakaian AI dicatat di [docs/pemakaian-ai.md](docs/pemakaian-ai.md)
