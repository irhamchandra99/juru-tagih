# Juru Tagih

Aplikasi web yang membantu pemilik warung menagih kasbon. Pemilik memberi satu instruksi, AI agent menyiapkan tagihan sesuai riwayat tiap pelanggan, dan pemilik memutuskan aksi yang berisiko. Dibuat untuk Tech League 2026 GDGoC IPB.

Baca `docs/PRD.md` sebelum mengerjakan fitur. PRD adalah acuan ruang lingkup, bentuk data, dan daftar API.

## Pembagian folder

Satu repo, npm workspaces, satu deployment Vercel. Tiap folder dipegang orang berbeda, jadi ubah hanya folder yang sesuai tugas.

| Folder | Package | Isi |
| --- | --- | --- |
| `frontend/` | `@juru-tagih/frontend` | Next.js: halaman, komponen, route API tipis |
| `backend-data/` | `@juru-tagih/backend-data` | Supabase, query, handler API data |
| `backend-agent/` | `@juru-tagih/backend-agent` | Gemini, AI SDK, tool, persetujuan |
| `shared/` | `@juru-tagih/shared` | Skema Zod dan tipe bersama |
| `docs/` | - | PRD, keputusan, laporan phase |

## Aturan import

- `frontend` boleh mengimpor `backend-data`, `backend-agent`, `shared`.
- `backend-agent` boleh mengimpor `backend-data`, `shared`.
- `backend-data` boleh mengimpor `shared`.
- `shared` tidak mengimpor package lain.
- Antar-package selalu lewat nama package, bukan path relatif.
- Komponen `"use client"` tidak boleh mengimpor backend, termasuk tipenya. Taruh tipe di `shared`, ambil data lewat `/api`.

Aturan ini ditegakkan rule `juru-tagih/batas-impor` di `eslint.config.mjs`. Jangan mematikannya.

## API

- Logika ditulis di `backend-data/src/api/` atau `backend-agent/src/api/`.
- File `frontend/app/api/**/route.ts` hanya mengekspor ulang handler, contoh: `export { GET } from "@juru-tagih/backend-data/api/health";`
- Konfigurasi route seperti `maxDuration` ditulis langsung di file route, karena Next.js harus bisa membacanya secara statis.

## Perintah

Jalankan dari root. Path folder mengandung spasi, jadi selalu beri tanda kutip.

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```

Pasang library dengan `npm install <nama> --workspace=@juru-tagih/<package>` dari root. Hanya boleh ada satu `package-lock.json` dan satu `.git`, keduanya di root. Jelaskan alasannya di `docs/keputusan.md` kalau menambah library.

Komponen shadcn/ui ditambah dari folder `frontend`: `npx shadcn@latest add <nama>`.

## Secret

- JANGAN menulis API key, password, atau secret di kode, dokumen, commit, atau chat. Repo ini publik.
- Nilai env hanya ada di `frontend/.env.local`. `.env.example` berisi nama variabel saja.
- Variabel berawalan `NEXT_PUBLIC_` ikut terkirim ke browser. Jangan pakai awalan itu untuk secret.
- File backend yang memegang secret wajib diawali `import "server-only";`.
- `buatClientAdmin()` melewati Row Level Security. Pakai `buatClientSesi()` kecuali benar-benar perlu.
- Jangan menulis data pribadi narasumber wawancara.

## Wajib setelah bekerja

1. Jalankan lint, typecheck, dan build sampai lolos.
2. Perbarui `docs/laporan/phase-N.md` untuk phase yang sedang berjalan. Tulis hanya yang benar-benar selesai.
3. Catat perubahan rencana di `docs/keputusan.md`.
4. Catat pemakaian AI di `docs/pemakaian-ai.md`.
