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
