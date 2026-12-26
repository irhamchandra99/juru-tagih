# Keputusan

| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 2026-12-26 | Satu repo dengan npm workspaces dan satu deployment Vercel. FE, BE Data, dan BE Agent dipisah ke `frontend/`, `backend-data/`, dan `backend-agent/`, dengan skema bersama di `shared/`. Arah import ditegakkan ESLint. | Tiap bagian dikerjakan orang berbeda, jadi foldernya dipisah supaya tidak saling menimpa. Satu deployment membuat hosting tetap sederhana dan frontend bisa memanggil backend tanpa server terpisah. |
| 2026-12-26 | TypeScript memakai 6.0.x, bukan 7.x. ESLint memakai 9.x, bukan 10.x. | `eslint-config-next` 16.5.3 mensyaratkan TypeScript di bawah 6.1. Beberapa plugin bawaannya belum mencantumkan ESLint 10 sebagai versi yang didukung. ESLint 9 sudah ditandai tidak didukung lagi, jadi naik ke 10 setelah plugin-plugin itu siap. |
| 2026-12-26 | Menerima library tambahan bawaan shadcn/ui: `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `shadcn`, `tw-animate-css`. | Dipasang otomatis oleh `shadcn init` sebagai pendukung komponen, ikon, dan gaya. |
| 2026-12-26 | Memakai `server-only` di kedua backend, dan `zod` juga di `shared`. | `server-only` menggagalkan build kalau kode backend masuk ke browser. `zod` dibutuhkan untuk skema bersama. |
| 2026-12-26 | Menambah kolom `kasbon.selesai_pada`, yaitu waktu kasbon lunas atau diikhlaskan. Trigger mengisinya dengan waktu sekarang kalau kosong, dan tidak menimpa tanggal yang sudah diisi. | Tidak ada di PRD, tetapi dibutuhkan untuk menghitung kasbon yang selesai setelah janji bayar. |
| 2026-12-26 | Menambah kolom `draf_aksi.warung_id`. **BE Agent wajib mengisinya saat menyimpan draf.** Tugas, pelanggan, dan kasbon pada satu draf harus berasal dari warung yang sama. | Tidak ada di PRD. Kolom ini membuat database menolak draf yang mencampur data dua warung, termasuk dari `service_role` yang melewati RLS. |
| 2026-12-26 | Status `pelanggan`: `aktif`, `dihentikan`. Status `tugas_agent`: `berjalan`, `selesai`, `gagal`. | PRD belum menyebut nilainya. `dihentikan` dipakai untuk pilihan "stop kasbon baru". |
| 2026-12-26 | Level dan jumlah telat dibaca dari view `ringkasan_pelanggan`. Jatuh tempo hari ini belum dihitung telat. | Satu sumber hitungan untuk API dan agent, dan bukan dihitung AI. |
| 2026-12-26 | Pemilik (`authenticated`) tidak bisa menghapus data, mengganti `token_tagihan`, mengisi `selesai_pada`, atau memindahkan data ke pelanggan atau warung lain. | Hak akses dibuat sekecil mungkin. Penghapusan hanya dipakai seed dan reset demo, lewat server. |
| 2026-12-26 | Menambah endpoint `POST /api/demo/masuk` (BE Data) di luar daftar API PRD. | Tombol "Coba akun demo" perlu masuk dari server supaya password tidak pernah dikirim ke browser. |
| 2026-12-26 | Respons API memakai `{ "data": ... }` kalau berhasil dan `{ "error": { "kode", "pesan" } }` kalau gagal. Nama field memakai snake_case seperti kolom tabel. | PRD belum menentukan bentuknya. FE, BE Data, dan BE Agent memakai bentuk yang sama. Skemanya ada di `shared/`. |
| 2026-12-26 | Migration yang sudah di-push tidak boleh diedit. Perubahan berikutnya lewat file migration baru. | Riwayat di project online harus sama dengan isi repo. |
| 2026-12-26 | Kasbon demo yang belum jatuh tempo diberi janji bayar 45 hari lagi. | Level tidak berubah sendiri sampai penjurian, walaupun seed tidak diulang. |
