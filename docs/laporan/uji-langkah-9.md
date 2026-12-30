# Uji Langkah 9

Diuji 2026-12-30 di laptop dengan Chrome headless, dari branch `fe-dasar`. Status di bawah ini per 2026-12-30, setelah perbaikan FE.

Cara uji:

- **AI asli:** dua percobaan dengan database demo online.
- **AI tiruan:** dua putaran penuh dengan database demo online, dari Masuk sampai kasbon lunas lalu reset.
- **Kasus rusak dan aksesibilitas:** Supabase dan model tiruan di laptop.

## Percobaan dengan AI asli

| Mulai (WIB) | Layar | Lama agent bekerja | Hasil |
| --- | --- | --- | --- |
| 12.45.56 | Laptop, 1280 px | 38,3 detik | Gagal, 429 dari layanan AI. Berhenti setelah 3 kelompok langkah, tanpa draf dan tanpa pesan |
| 12.47.33 | HP, 390 px | 8,1 detik | Gagal, 429 dari layanan AI sebelum langkah pertama |

Alur penuh dengan AI asli **belum terbukti berhasil** di Langkah 9. Pada percobaan pertama ada jeda sekitar 24 detik antara tool pertama selesai dan tool berikutnya. Penyebabnya belum diketahui.

Sebagai pembanding, dua putaran dengan AI tiruan selesai dalam 8,3 dan 8,2 detik. Angka itu hanya menunjukkan alurnya berjalan, bukan kecepatan AI asli.

## Temuan

Diurutkan dari yang paling mengganggu demo.

| No | Masalah | Yang memperbaiki | Status |
| --- | --- | --- | --- |
| 1 | Layanan AI menolak permintaan (429, kuota atau batas permintaan), jadi agent tidak menghasilkan apa pun. Perlu periksa kuota dan siapkan cadangan. | BE Agent | Belum |
| 2 | Menyuruh agent dua kali untuk kasbon yang sama menghasilkan 2 surat per orang (4 draf) dan 2 pengingat untuk Bu Sari. Server hanya mencegah draf dobel dalam satu tugas. | BE Agent | Belum |
| 3 | Memuat ulang halaman atau koneksi putus membuat server menghentikan agent. "Coba lagi" mengulang dari awal, jadi bisa memicu nomor 2. | BE Agent | Belum |
| 4 | Pindah layar selagi agent bekerja menghilangkan jejaknya. Agent tetap selesai, tetapi layar Agent kembali kosong. | FE | Selesai |
| 5 | Semua orang memakai satu akun demo. Reset oleh satu orang mengganti semua id, jadi orang lain yang sedang mencatat mendapat "Pelanggan tidak ditemukan", dan "Coba lagi" di sana tidak akan berhasil. | BE Data | Belum |
| 6 | Level tidak tertulis di halaman pelanggan, padahal diminta PRD. | FE | Selesai |
| 7 | Nama tool tidak bisa dilihat di layar Agent, padahal diminta PRD. | FE | Selesai, lewat "Detail teknis" |
| 8 | Surat dari AI menulis tanggal seperti "2027-01-06", bukan "6 Januari". Terlihat sebelum Langkah 9, dan belum bisa diperiksa ulang karena AI gagal. | BE Agent | Belum |
| 9 | Beranda, Izin, dan Pembeli menulis "Warung kamu", bukan nama warungnya. Perlu query nama warung dulu. | BE Data, lalu FE | Belum |
| 10 | Kontras teks putih di laptop kurang dari 4,5:1: menu "Pembeli" 4,41 dan nama di Beranda 4,46. | FE | Selesai |
| 11 | Tombol "Hentikan" 3,8:1 di laptop dan sekitar 3,4:1 di HP. Keterangan "Pengiriman ini simulasi." di surat 4,45:1 di HP. Ditemukan saat mengukur ulang. | FE | Selesai |
| 12 | Di HP, menu yang dibuka selagi Beranda masih memuat tertutup sendiri begitu datanya datang. Harus dibuka lagi. Ditemukan saat menguji perbaikan. | FE | Belum |
| 13 | Halaman untuk alamat yang salah masih berbahasa Inggris. | FE | Belum |
| 14 | Ikon tab tidak ada, jadi console menampilkan satu error 404. | FE | Belum |
| 15 | Nama untuk pembaca layar di nota gantung berbeda dari tulisan yang terlihat. | FE | Belum |

Koreksi: laporan awal menyebut "Pak Dedi" di Catat berkontras 3,08:1. Itu salah ukur. Tulisannya sedang tergeser ke luar kertas, jadi yang terukur adalah latar di balik bagian yang tidak terlihat.

## Yang diperbaiki

- **Nomor 4.** Menu Agent menampilkan lagi tugas terakhir di tab itu, termasuk yang masih berjalan. Tombol "Instruksi baru" membuka formulir kosong. Alamat dengan `?instruksi=` tetap membuka formulir. Selama agent masih mengalir di tab itu, formulirnya menunggu dan memberi tautan ke kerjanya. Setelah reset, masuk ulang, atau tugas tidak ditemukan, yang tampil formulir kosong tanpa pesan error.
- **Nomor 6.** Level ditulis bersama artinya, misalnya "Level 2. Pernah 3 kali telat, jadi surat tagihannya menunggu izinmu." Yang tidak pernah telat tertulis hijau: "Level 0. Belum pernah telat."
- **Nomor 10 dan 11.** Di laptop, biru pada gradasinya bertahan lebih lama. "Hentikan" dan "Instruksi baru" menjadi tombol putih, dan keterangan simulasi memakai warna teks utama.

Bukti, dengan Supabase dan model tiruan:

- Pada 360, 390, dan 1280 px, tiap instruksi hanya mengirim satu permintaan dan membuat satu tugas, walaupun layarnya dipindah berkali-kali, termasuk sebelum tugasnya sempat dibuat.
- Reset setelah agent selesai, reset selagi agent bekerja, reset dari tempat lain, dan masuk ulang dicoba pada 390 dan 1280 px.
- Level dicoba untuk 6 pelanggan pada 360, 390, dan 1280 px, tanpa geser samping.
- Kontras 22 halaman diukur dari piksel pada 360, 390, 1024, 1280, dan 1440 px. Semua teksnya minimal 4,5:1. Cap LUNAS tidak ikut diukur, karena berupa gambar. Keadaan memuat, kosong, dan gagal tidak diukur satu per satu.
- `npm run lint`, `npm run typecheck`, dan `npm run build` lolos.

## Syarat selesai PRD

Semua hasil ini dari laptop. PRD meminta syaratnya terpenuhi di web online, dan itu **belum diuji**.

| Fitur | Hasil | Catatan |
| --- | --- | --- |
| Catat kasbon dan pelanggan | Lolos | Level sudah ditulis. Di Langkah 9, pelanggan baru hanya dibuat lewat API |
| Ruang kerja agent | Belum lolos dengan AI asli | Lolos dengan AI tiruan, dan log sama setelah dimuat ulang |
| Kotak persetujuan | Lolos dengan AI tiruan | Setuju, ubah, dan tolak. Draf yang ditolak tidak mengirim pesan |
| Halaman tagihan | Lolos | Rp120.000 menjadi Rp60.000, lalu lunas |
| Layar HP pelanggan | Lolos dengan AI tiruan | Pesan muncul beserta link tagihannya |
| Reset data demo | Lolos | Sekitar 2 sampai 3 detik |

## Yang sudah aman

- Menekan dua kali pada masuk, catat, suruh agent, setujui, dan bayar hanya mengirim satu permintaan.
- Sesi habis kembali ke Masuk. Token salah menampilkan "Nota tidak ditemukan". Database mati menampilkan pesan dan tombol "Coba lagi".
- AI yang tidak menjawab berhenti setelah 56 detik dengan tombol "Coba lagi".
- Koneksi putus menampilkan "Belum tahu hasilnya" dan tombol "Periksa lagi".
- Nama 100 karakter dan nominal Rp1.000.000.000 tetap rapi pada 390 dan 1280 px. Nominal di atasnya ditolak dengan pesan.
- Urutan Tab wajar, isian punya label, fokus terlihat, dan area sentuh minimal 44 px.
- Tanpa login, API yang dicoba membalas 401 dan halaman warung kembali ke Masuk.
- `/gaya` membalas 404 di build production.
- Tidak ada secret yang ditemukan di kode, riwayat git, atau file yang dikirim ke browser, dan tidak ada token di console atau log server.

## Belum diuji

- Web online, browser selain Chrome, HP sungguhan, dan pembaca layar.
- Alur penuh dengan AI asli yang berhasil, termasuk pengingat yang terkirim di dalam jam kirim.
- Data satu warung tidak terbaca dari akun warung lain (RLS).
