<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Frontend Juru Tagih

Aturan untuk AI dan manusia yang mengerjakan folder `frontend/`. Aturan seluruh repo ada di `CLAUDE.md` di root dan tetap berlaku.

## Baca dulu

1. `CLAUDE.md` di root: pembagian folder, aturan import, secret.
2. `frontend/DESIGN.md`: warna, komponen, layar, gerak, bahasa.
3. `docs/desain/<layar>.png`, lalu `.html` pasangannya untuk ukuran dan SVG.
4. `docs/api.md` dan `docs/api-agent.md`: bagian endpoint yang dipakai saja.

## Batas kerja

- Ubah hanya `frontend/`, ditambah `docs/laporan/`, `docs/keputusan.md`, dan `docs/pemakaian-ai.md`.
- Jangan mengubah `backend-data/`, `backend-agent/`, `shared/`, atau `frontend/app/api/`. Kalau ada yang kurang di sana, berhenti dan tulis permintaan untuk pemegangnya: Irham (data) atau Rafif (agent).
- Jangan menambah library tanpa bertanya. Animasi memakai CSS.
- Jangan membuat tombol yang tidak berfungsi, dan jangan menampilkan data contoh seolah-olah data asli.

## Struktur

```text
frontend/
  app/
    page.tsx                  Masuk
    tagihan/[token]/page.tsx  Publik, tanpa login dan tanpa menu
    (warung)/layout.tsx       Cek sesi, menu bawah, menu samping
    (warung)/beranda|catat|pelanggan|agent|izin|pembeli/
  components/                 Komponen bersama, lihat DESIGN.md
  components/ui/              Bawaan shadcn, ubah seperlunya
  lib/api.ts                  Satu-satunya pembungkus fetch untuk client
  lib/agent.ts                Pembaca stream SSE
  lib/format.ts               Rupiah, tanggal, hari telat
```

## Cara mengambil data

- Halaman yang hanya membaca memakai Server Component dan fungsi dari `@juru-tagih/backend-data/queries/*` dengan `buatClientSesi()`. Jangan `fetch` ke `/api` sendiri dari server.
- `@juru-tagih/backend-agent` hanya mengekspor `./api/*`. Untuk draf dan tugas agent, ambil dari client lewat `/api/draf` dan `/api/agent`.
- Aksi dan data yang berubah memakai Client Component dan `lib/api.ts`. Periksa respons dengan skema Zod dari `@juru-tagih/shared`.
- `lib/api.ts` mengembalikan `data`, atau melempar error yang membawa `kode` dan `pesan`. Tampilkan `pesan`, dan pakai `kode` untuk logika.
- `GET /api/pelanggan` tidak memuat hari telat. Ambil lewat `ambilRiwayatPelanggan`, secara paralel, hanya untuk pelanggan dengan `total_sisa` lebih dari 0.
- Setelah menyimpan, membayar, memutuskan draf, atau reset, segarkan halaman dengan `router.refresh()` dan ambil ulang data client.
- Setelah reset demo, semua `id` dan token berubah. Kembali ke `/beranda` dan buang `id` lama.

## Keamanan

- Jangan membaca, mencetak, atau menyalin isi `frontend/.env.local`.
- `token_tagihan` seperti kata sandi. Jangan masuk `console.log`, dan kirim ke Client Component hanya kalau dipakai untuk membuka link tagihan.
- Teks dari AI dan pengguna ditampilkan sebagai teks biasa. Jangan pakai `dangerouslySetInnerHTML`.
- Pemeriksaan sesi di layout hanya untuk kenyamanan. Perlindungan datanya tetap di server dan RLS.

## Selesai berarti

1. `npm run lint`, `npm run typecheck`, dan `npm run build` lolos dari root.
2. Sudah dilihat di browser pada lebar 360, 390, dan 1280 px, lalu dibandingkan dengan gambar di `docs/desain/`.
3. Keadaan memuat, kosong, dan gagal sudah dicoba.
4. `docs/laporan/phase-N.md` bagian FE dan `docs/pemakaian-ai.md` diperbarui. Tulis hanya yang benar-benar selesai.
5. Laporkan apa yang belum diuji. Jangan menulis "berhasil" untuk yang tidak dijalankan.

Commit kecil per layar, dengan awalan `feat(fe):` atau `fix(fe):`. Jangan push atau merge tanpa diminta.
