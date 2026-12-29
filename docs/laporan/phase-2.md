# Laporan Phase 2: Fitur inti (28–30 Des)

Terakhir diperbarui: 2026-12-26

## BE Data

### Selesai

- `POST /api/pelanggan`, `GET /api/pelanggan/:id`, `POST /api/kasbon`, `GET /api/tagihan/:token`, dan `POST /api/tagihan/:token/bayar`. Bayar simulasi dijadwalkan di phase 3, tetapi sudah dikerjakan sekarang.
- Pembayaran atomik lewat fungsi SQL `bayar_tagihan`. Migration-nya sudah terpasang di project Supabase online.
- Query untuk BE Agent: `ambilKasbonTelat` dan `ambilRiwayatPelanggan` di `backend-data/src/queries/`.
- Dokumentasi untuk FE di `docs/api.md`.
- `DEMO_EMAIL` dan `DEMO_PASSWORD` sudah ada di tabel env README.

### Belum

- `GET /api/pesan` dan `POST /api/demo/reset`.
- Belum diuji di web online.

### Masalah

- Token tagihan ada di alamat halaman, jadi tetap terlihat di log permintaan milik hosting. Log aplikasi sendiri tidak mencatatnya.
- Batas kasbon hanya ditegakkan lewat `POST /api/kasbon` atau fungsi `tambah_kasbon`. Rinciannya ada di `docs/keputusan.md`.

### Bukti

Diuji 2026-12-26 dari laptop ke project Supabase online:

- Cicilan mengurangi sisa. Pelunasan mengubah status menjadi `lunas` dan mengisi `selesai_pada`.
- Bayar melebihi sisa, 0, negatif, dan pecahan dibalas 400 tanpa mengubah data.
- Dua pelunasan bersamaan, diulang 3 kali: selalu satu 200 dan satu 409, sisa 0.
- Dua kasbon bersamaan mendekati batas, diulang 3 kali: selalu satu 201 dan satu 409.
- Akun pemilik bisa menambah kasbon lewat `tambah_kasbon` dan mengikhlaskan kasbon, tetapi ditolak saat menjalankan `bayar_tagihan`, menambah pembayaran, atau mengubah sisa.
- User kedua mendapat 404 untuk pelanggan warung demo dan saat menambah kasbon ke sana. User tes sudah dihapus.
- Tagihan terbuka tanpa login dan hanya berisi field yang boleh dilihat. Token salah dibalas 404.
- Endpoint yang butuh login membalas 401 tanpa login.
- Data demo sudah dikembalikan dengan `npm run seed:demo`.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

### Langkah berikutnya

- Phase 3: reset demo dan isi layar HP pelanggan, lalu membantu FE.

## BE Agent

### Selesai

- Modul logika deterministik di `backend-agent/src/agent/`:
  - `cicilan.ts`: `hitungOpsiCicilan` (2–3 opsi cicilan mingguan dengan jumlah tepat sama dengan `sisa` dan tanggal `Asia/Jakarta`).
  - `etika.ts`: `cekBukanJson` dan `cekEtikaPesan` (menolak teks JSON, kata kasar/ancaman, dan penyebutan pihak ketiga/media sosial).
  - `prompt.ts`: `buatSystemPrompt()` berbahasa Indonesia untuk pemecahan tugas (`Rencana:`), pemanggilan tool paralel, kebijakan 3 level, dan aturan etika.
  - `jalankan.ts`: `buatStreamAgent` memakai Vercel AI SDK `streamText` (`stepCountIs(15)`, tanpa hardcode `temperature`), mengirim 6 event SSE (`tugas_dibuat`, `rencana`, `tool_mulai`, `tool_selesai`, `selesai`, `error` termasuk klasifikasi `kuota_ai_habis` vs `ai_gagal`) yang seluruhnya disanitasi dari `token_tagihan`/`nomor_wa`, serta memperbarui status `tugas_agent`.
- Enam tool AI SDK lengkap di `backend-agent/src/tools/` (`cariKasbonTelat`, `ambilRiwayat`, `hitungCicilan`, `simpanDraf`, `kirimPesan`, `ubahStatusPelanggan`) serta `tools/index.ts` (`buatSemuaTool`) dengan pencatatan langkah atomik ke `langkah_agent` (aman saat pemanggilan paralel), sanitasi field rahasia, deduplikasi draf `menunggu`, penanganan otomatis `JT414` (`di_luar_jam_kirim`) ke draf level 1 (`pengingat_jam_tutup`), dan penolakan selalu pada `ubahStatusPelanggan`. Tidak ada tool yang mengubah `draf_aksi.status`.
- Modul query baca/tulis (`backend-agent/src/queries/agent.ts` dan `draf.ts`) serta handler & route API:
  - `POST /api/agent` (streaming SSE) dan `GET /api/agent` (`backend-agent/src/api/agent.ts`, `frontend/app/api/agent/route.ts` dengan `maxDuration = 60`).
  - `GET /api/agent/:id` (`backend-agent/src/api/agent-detail.ts`, `frontend/app/api/agent/[id]/route.ts`).
  - `GET /api/draf` dengan filter `?status=menunggu|disetujui|ditolak|dijalankan|semua`, `peringatan_jam`, `kasbon`, dan `kasbon_belum_lunas` (`backend-agent/src/api/draf.ts`, `frontend/app/api/draf/route.ts`).
- Dokumentasi kontrak API BE Agent untuk FE di `docs/api-agent.md` (termasuk contoh pembaca SSE `fetch` dan pratinjau kontrak Phase 3 `PATCH /api/draf/:id`).
- Uji live end-to-end model AI lewat `POST /api/agent` terhadap data demo Supabase (Bu Sari Level 1, Pak Budi Level 2, Pak Joko Level 3) lolos dalam 39,44 detik (< 60 detik).

### Belum

- Endpoint persetujuan `PATCH /api/draf/:id` untuk mengeksekusi keputusan pemilik (jadwal Phase 3).
- Uji live di deployment Vercel online (menunggu integrasi FE dan deploy).

### Masalah

- Tidak ada yang menghambat.

### Bukti

Diuji 2026-12-26 secara lokal terhadap build production (`next start`) dan project Supabase online:

- Audit kode & keamanan: seluruh 19 file `backend-agent/src/**/*.ts` diawali `import "server-only";`, 0 pemakaian `buatClientAdmin()`, 0 hardcode `temperature`, 0 tool pengubah `draf_aksi.status`, 0 kebocoran `token_tagihan`/`nomor_wa` di output tool, `langkah_agent`, SSE, `GET /api/agent/:id`, maupun `GET /api/draf`, serta `backend-data/` dan `shared/` tidak tersentuh.
- Uji statis: `npm run lint` (`--max-warnings=0`), `npm run typecheck` (4 workspace), dan `npm run build` lolos baik dengan maupun tanpa `frontend/.env.local`.
- Uji unit & mock: `hitungOpsiCicilan` (berbagai nominal dari Rp1 hingga Rp120.000, selalu tepat `sum === sisa` dan jadwal mingguan WIB), `cekBukanJson`, `cekEtikaPesan`, `bersihkanDataRahasia`, `eksekusiUbahStatusPelanggan`, alur SSE `buatStreamAgent` (`tugas_dibuat -> rencana -> tool_mulai -> tool_selesai -> selesai`, 429 -> `kuota_ai_habis`, error umum -> `ai_gagal`), dan mock `JT414` (`di_luar_jam_kirim`) di `eksekusiKirimPesan` (otomatis menyimpan draf level 1 `pengingat_jam_tutup` tanpa duplikat) semuanya lolos.
- Uji live HTTP + Supabase demo (`next start -p 3099`):
  - Tanpa login: `GET /api/agent`, `GET /api/agent/:id`, `GET /api/draf`, `POST /api/agent` seluruhnya membalas `401 belum_masuk`.
  - Setelah `POST /api/demo/masuk`: `GET /api/agent` (200), `GET /api/agent/not-a-uuid` & UUID tak ada (`404 tidak_ditemukan`), `GET /api/draf` semua variasi filter valid (200) dan `?status=ngawur` (`400 input_tidak_valid`), body invalid `POST /api/agent` (`400 input_tidak_valid`), serta `POST /api/agent` saat env AI kosong (`503 layanan_belum_siap`).
  - Uji live end-to-end model AI (`GET /api/health/agent` -> `envTerisi: true`, `POST /api/agent` dengan instruksi `"Tagih semua kasbon yang sudah lewat janji bayar"`):
    - Total waktu eksekusi: **39,44 detik** (di bawah target PRD `< 60 detik`).
    - Stream SSE menghasilkan **19 event valid** (`skemaEventAgent`): `tugas_dibuat` -> `rencana` (4 poin `Rencana:`) -> 8 pemanggilan tool paralel tanpa tabrakan `urutan` (`cariKasbonTelat`, 3x `ambilRiwayat`, `kirimPesan` Bu Sari, `hitungCicilan` Pak Budi, `simpanDraf` Pak Joko, `simpanDraf` Pak Budi) -> `selesai` (`jumlah_langkah: 8`, `draf_dibuat: 2`, `ringkasan` bahasa Indonesia ringkas).
    - Reload via `GET /api/agent/:id` membalas 200 (`status: "selesai"`, seluruh 8 `langkah` terurut dan 2 `draf` tersimpan utuh).
    - `GET /api/pesan`: tepat 1 pesan pengingat ramah terkirim ke Bu Sari (Level 1) beserta `link_tagihan`; Pak Budi (Level 2), Pak Joko (Level 3), serta pelanggan Level 0 menerima **0 pesan**.
    - `GET /api/draf`: 2 draf `menunggu` (teks Indonesia polos, 0 JSON) — Pak Budi (`pesan_cicilan`, berterima kasih atas cicilan masuk Rp80.000, menyebut sisa Rp120.000 dan opsi cicilan mingguan tepat `2x Rp60.000`, `3x Rp40.000`, `4x Rp30.000`) dan Pak Joko (`tindakan_berisiko`, `kasbon_id` terisi, `kasbon_belum_lunas: 3`, merangkum 5x telat total Rp500.000 beserta 5 pilihan tindakan pemilik).
    - `GET /api/pelanggan`: status dan batas kasbon Pak Joko tidak berubah (**0 aksi berisiko jalan tanpa persetujuan**), **0 kebocoran** `token_tagihan`/`nomor_wa` di SSE maupun endpoint baca, dan data demo dikembalikan lewat `POST /api/demo/reset` (200).

### Langkah berikutnya

- Phase 3: implementasi `PATCH /api/draf/:id` (setujui, edit, tolak, dan eksekusi 5 tindakan berisiko Level 3) beserta integrasi Kotak Persetujuan, Ruang Kerja Agent, dan layar HP pelanggan bersama FE.
- Pastikan variabel env provider AI yang sama terpasang di Vercel saat deploy online.

## FE

### Selesai

- Token warna, dua gradasi, dan huruf dari `frontend/DESIGN.md` di `app/globals.css`, dipetakan ke token shadcn. Tema gelap dihapus. `viewportFit: "cover"` di `app/layout.tsx`.
- Komponen bersama di `frontend/components/`: wajah, turus, logo, halaman buku, lembar sobekan, nota gantung dan talinya, cap lunas, menu bawah, menu samping, kepala layar, tombol, dan isian garis.
- `lib/format.ts` (rupiah, rupiah pendek, tanggal WIB) dan `lib/nama.ts` (sapaan).
- Halaman contoh `/gaya`, hanya ada saat pengembangan.

### Belum

- Semua halaman yang memakai data: Masuk, Beranda, Catat, Pelanggan, Agent, Izin, Pembeli, dan Tagihan.
- Gerak dari tabel Gerak, selain tombol yang mengecil saat ditekan.
- Pemeriksaan di HP sungguhan, termasuk ruang aman layar berponi.

### Masalah

- Alamat di menu masih membalas 404 sampai halamannya dibuat.

### Bukti

Diuji 2026-12-29 secara lokal:

- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.
- `/gaya` membalas 200 di server dev dan 404 di `next start`.
- `/gaya` dilihat di Chrome headless pada lebar 360, 390, dan 1280 px: tanpa geser samping, tanpa error di console, dan semua tombol serta tautan minimal 44 px.
- Nota bisa dipilih, tombol nonaktif selama memproses, dan wajah berubah mengikuti nama yang diketik.

### Langkah berikutnya

- Masuk, kerangka `(warung)`, Beranda, dan reset demo.
