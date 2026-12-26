# Laporan Phase 3: Sambungkan (31 Des–2 Jan)

Terakhir diperbarui: 2026-12-26

## BE Data

### Selesai

- Bayar simulasi sudah dikerjakan lebih awal, lihat laporan phase 2.
- Pengiriman pesan lewat fungsi SQL `kirim_pengingat` dan `kirim_pesan_draf`. Migration-nya sudah terpasang di project Supabase online.
- Fungsi `kirimPengingat` dan `kirimPesanDraf` untuk BE Agent, beserta aturan pemakaiannya di `docs/api.md`.
- `GET /api/pesan` untuk layar HP pelanggan.
- `POST /api/demo/reset`. Skenarionya sama dengan `npm run seed:demo`.

### Belum

- Membantu FE.
- Belum diuji di web online.

### Masalah

- Database tidak bisa membedakan persetujuan pemilik dan agent. BE Agent wajib menjaga supaya agent tidak punya tool untuk mengubah status draf.
- Pengingat untuk kasbon yang sama bisa terkirim berkali-kali, karena PRD tidak mengatur batasnya.

### Bukti

Diuji 2026-12-26 dari laptop. Kecuali disebutkan lain, tes berjalan ke project Supabase online:

- Hanya draf `disetujui` yang terkirim. Draf `menunggu`, `ditolak`, dan `dijalankan` ditolak.
- Draf yang dibuat langsung dengan status `disetujui` ditolak. Draf yang dikembalikan ke `disetujui` setelah terkirim tidak bisa dikirim lagi.
- Draf yang sama dikirim dua kali bersamaan, diulang 3 kali: selalu satu pesan.
- Pengingat level 1 terkirim. Level 2, level 3, kasbon tidak telat, dan kasbon lunas ditolak.
- Jam 08.00.00 dan 20.00.00 diterima, 07.59.59 dan 20.00.01 ditolak. Penolakan pengingat di luar jam diuji di database lokal, karena tes online berjalan siang hari.
- Pemilik tidak bisa menambah pesan langsung ke tabel.
- User kedua tidak bisa mengirim draf, mengirim pengingat, atau membaca pesan warung demo. User tes sudah dihapus.
- Dua reset bersamaan, diulang 3 kali: selalu 5 pelanggan, 15 kasbon, 10 pembayaran, tanpa pesan, draf, atau tugas.
- Reset oleh akun bukan demo dibalas 403 dan data demo tidak berubah.
- Tanpa login, `GET /api/pesan` dan `POST /api/demo/reset` membalas 401.
- Tes online phase 2 diulang dan tetap lolos.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos, termasuk dengan env kosong.

### Langkah berikutnya

- Membantu FE menyambungkan halaman tagihan, layar HP, dan tombol reset.
- Phase 4: pemeriksaan keamanan data di web online.

## BE Agent

### Selesai

- Pemroses keputusan persetujuan draf di `backend-agent/src/approval/proses-draf.ts` (`prosesKeputusanDraf`, `HasilProsesDraf`) dengan klaim status atomik (`WHERE status = 'menunggu'`), proteksi klik ganda (`409 draf_sudah_dikirim` / `409 draf_ditolak`), rollback otomatis bila eksekusi gagal, validasi bukan JSON + etika untuk edit `isi`, dan dukungan seluruh jalur persetujuan:
  - `tolak`: mengubah status ke `ditolak` tanpa mengirim pesan atau mengubah data pelanggan/kasbon.
  - `setujui` draf pesan (`pengingat_jam_tutup`, `pesan_cicilan`, `pesan_penagihan`): dengan atau tanpa edit `isi`, mengirim lewat `kirimPesanDraf(supabase, drafId)` lalu menandai `dijalankan`.
  - `setujui` Level 3 (`tindakan_berisiko`) dengan 5 tindakan pemilik: `stop_kasbon`, `turunkan_batas`, `minta_bayar_sebagian` (menyusun pesan bahasa Indonesia sopan otomatis bila `isi` tidak diisi agar teks analisis internal tidak terkirim, serta mendukung pemilihan `kasbon_id` alternatif lewat draf anak + `kirimPesanDraf`), `tagih_langsung`, dan `ikhlaskan` (hanya mengubah `kasbon.status = 'diikhlaskan'` tanpa menyentuh `sisa` maupun `selesai_pada`).
- Handler & route `PATCH /api/draf/:id`: `backend-agent/src/api/draf-detail.ts` (`denganSesi`, validasi UUID + `skemaInputKeputusanDraf`) dan route tipis `frontend/app/api/draf/[id]/route.ts`.
- Finalisasi dokumentasi kontrak lengkap `docs/api-agent.md` untuk seluruh endpoint BE Agent termasuk `PATCH /api/draf/:id` (semua contoh permintaan/respons untuk setujui dengan/tanpa edit, tolak, 5 tindakan Level 3, dan daftar kode error).

### Belum

- Uji stabilitas alur penuh 5 kali berturut-turut di web online bersama FE serta hardening error/kuota habis (jadwal Phase 4).

### Masalah

- Tidak ada yang menghambat.

### Bukti

Diuji 2026-12-26 secara lokal terhadap build production (`next start`) dan project Supabase online:

- Audit kode & batas SQL: `proses-draf.ts` dan `draf-detail.ts` diawali `import "server-only";`, hanya memakai session `SupabaseClient` (0 `buatClientAdmin()`), 0 `UPDATE (sisa)` / `UPDATE (selesai_pada)` pada `kasbon`, 0 `UPDATE (kasbon_id)` pada `draf_aksi`, 0 kebocoran `token_tagihan`/`nomor_wa`, serta `backend-data/`, `shared/`, dan migration SQL tidak tersentuh.
- Uji statis: `npm run lint` (`--max-warnings=0`), `npm run typecheck` (4 workspace), dan `npm run build` (baik dengan maupun tanpa `frontend/.env.local`) seluruhnya lolos, route `/api/draf/[id]` ter-build bersih.
- Uji live HTTP + matriks persetujuan Supabase demo (`next start -p 3099`):
  - Autentikasi & validasi: tanpa login -> `401 belum_masuk`; UUID invalid/tidak ada -> `404 tidak_ditemukan`; body kosong, field asing, `batas_baru` hilang/salah tempat, `tindakan` saat `tolak` atau pada draf Level 2, `isi` JSON atau melanggar etika, serta Level 3 tanpa `tindakan` -> seluruhnya `400 input_tidak_valid`.
  - Draf nyata hasil live `POST /api/agent` (40,25 detik, 8 langkah, 2 draf, 0 kebocoran):
    - Pak Budi (Level 2) setujui tanpa edit -> 200 (`dijalankan`, `kirim_pesan`), setujui ulang -> `409 draf_sudah_dikirim`, pesan + `link_tagihan` muncul di `GET /api/pesan`, lalu `GET /api/tagihan/:token` (`sisa: 120000`) + `POST /api/tagihan/:token/bayar` (`50000`) -> 200 (`sisa: 70000`, `belum_lunas`).
    - Pak Joko (Level 3) `stop_kasbon` -> 200 (`dijalankan`), `pelanggan.status` menjadi `"dihentikan"`, dan `POST /api/kasbon` ditolak `409 pelanggan_dihentikan`.
  - Matriks lengkap seluruh skenario persetujuan (real RLS + HTTP `PATCH /api/draf/:id`):
    - Klik ganda bersamaan (`Promise.all`) pada draf Level 2 -> tepat 1x 200 dan 1x `409 draf_sudah_dikirim`, tepat 1 pesan di `GET /api/pesan`.
    - Setujui dengan edit `isi` -> 200, teks hasil edit + `link_tagihan` tampil di `GET /api/pesan`.
    - Tolak (`keputusan: "tolak"`) -> 200 (`ditolak`), 0 pesan baru, percobaan setujui berikutnya -> `409 draf_ditolak`.
    - Level 3 `turunkan_batas` (`200000`) -> 200 (`dijalankan`), `batas_kasbon` menjadi `200000`.
    - Level 3 `minta_bayar_sebagian` tanpa `isi` -> 200 (`dijalankan`), pesan sopan otomatis terkirim (bukan teks analisis 5 pilihan) dengan `link_tagihan` kasbon #1; dengan `kasbon_id` alternatif + custom `isi` -> 200, terkirim lewat draf anak dengan `link_tagihan` kasbon #2 dan draf asli menjadi `dijalankan` (0 draf `menunggu` tersisa).
    - Level 3 `tagih_langsung` -> 200 (`dijalankan`), 0 pesan baru.
    - Level 3 `ikhlaskan` -> 200 (`dijalankan`), status kasbon menjadi `"diikhlaskan"`, `selesai_pada` terisi oleh trigger, `sisa` tetap (`150000`), `total_sisa` pelanggan turun (`500000 -> 350000`), percobaan ulang pada kasbon yang sama -> `409 kasbon_selesai`.
  - Penutup: `POST /api/demo/reset` (200) mengembalikan kondisi bersih (`5 pelanggan`, `0 pesan`, `0 draf`, `0 tugas`).

### Langkah berikutnya

- Phase 4: uji stabilitas alur penuh 5 kali berturut-turut di web online, verifikasi penanganan error & kuota AI habis di UI, dan kunci kode sebelum tenggat.

## FE

### Selesai

-

### Belum

-

### Masalah

-

### Bukti

-

### Langkah berikutnya

-
