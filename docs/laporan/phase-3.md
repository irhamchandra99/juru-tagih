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

-

### Belum

-

### Masalah

-

### Bukti

-

### Langkah berikutnya

-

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
