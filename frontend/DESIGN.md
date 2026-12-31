# DESIGN.md: Juru Tagih

Acuan tampilan frontend. Gambar dan markup tiap layar ada di `docs/desain/`. Kalau dokumen ini dan gambar berbeda, ikuti dokumen ini.

## Gagasan utama

Aplikasinya terasa seperti **buku kasbon warung**, bukan aplikasi bank. Empat benda dipakai berulang, dan setiap benda punya arti:

| Benda | Arti | Dipakai di |
| --- | --- | --- |
| Halaman buku ring | Catatan satu pelanggan atau satu pekerjaan | Beranda, Catat, Halaman pelanggan, Tambah, Agent, Pilihan, Lunas |
| Turus | Jumlah telat. Lima turus sama dengan logo | Di samping nama, di kepala halaman, kemajuan agent |
| Nota di tali | Besarnya utang. Makin panjang, makin besar | Masuk, Pelanggan |
| Lembar sobekan | Sesuatu yang dikirim ke pelanggan | Izin, Pembeli, Tagihan |

Jangan menambah hiasan yang tidak punya arti: tanpa grafik, skor, emoji, pola latar, atau label kecil di atas judul.

## Warna

Simpan sebagai CSS variable di `app/globals.css`, lalu petakan ke token shadcn. Jangan menulis hex di komponen, kecuali di ilustrasi SVG.

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `--biru` | `#1155D9` | Tombol utama, tautan, pilihan aktif |
| `--biru-tua` | `#0A3BB8` | Sampul di belakang halaman buku, lubang ring |
| `--biru-pusat` | `#2B7DEB` | Tombol bulat di tengah menu |
| `--latar` | `#EFF4FC` | Latar aplikasi |
| `--kertas` | `#FFFFFF` | Halaman buku, nota, kartu |
| `--garis` | `#D5E2F5` | Garis buku, pembatas baris |
| `--garis-isian` | `#B9CDEB` | Garis bawah isian |
| `--biru-pucat` | `#EDF4FF` | Baris terpilih, tombol pilihan |
| `--tinta` | `#101828` | Teks utama |
| `--tinta-redup` | `#5A6577` | Teks keterangan di atas kertas |
| `--kuning` | `#FFC83D` | Cincin wajah terpilih, lencana di laptop |
| `--merah` / `--merah-pucat` | `#B42318` / `#FDECEA` | Level 3, tolak |
| `--amber` / `--amber-pucat` | `#8A4B00` / `#FFF1DC` | Level 1 dan 2 |
| `--hijau` / `--hijau-pucat` | `#0B7A3B` / `#E2F8E9` | Uang masuk, lunas, selesai |

Gradasi latar atas, setinggi sekitar 500 sampai 690 px dari tepi atas layar:

```css
--gradasi:
  radial-gradient(130% 62% at 104% -6%, rgba(158,190,255,.44) 0%, rgba(158,190,255,.16) 42%, rgba(158,190,255,0) 68%),
  linear-gradient(180deg, #0F4BD8 0%, #1553DE 28%, #2467E7 45%, #5E9CF1 60%, #9CC7F8 75%, #CFE4FC 90%, #EFF4FC 100%);
```

Layar Masuk memakai gradasi yang bertahan biru lebih lama, lihat `docs/desain/masuk.html`. Teks putih hanya boleh di bagian biru pekat, yaitu 45% teratas gradasi. Di bawah itu pakai `--tinta`. Mulai 1024 px dipakai `--gradasi-laptop`, yang birunya bertahan sampai 52%, karena menu samping turun lebih jauh.

Hanya ada tema terang. Hapus blok `.dark` bawaan shadcn.

## Huruf

Geist, sudah dipasang di `app/layout.tsx`. Bobot 400, 500, 600, 700.

| Pemakaian | Ukuran / bobot / jarak huruf |
| --- | --- |
| Judul Masuk | 42 / 600 / -0.045em, tinggi baris 1.05 |
| Uang utama | 38–42 / 700 / -0.04em |
| Judul layar | 18 / 600, atau 26–34 / 600 / -0.03em kalau berdiri sendiri |
| Nama orang, nominal di daftar | 16 / 600 |
| Isi | 15–16 / 400, tinggi baris 1.45–1.5 |
| Keterangan | 14 / 400 |
| Paling kecil | 12, hanya untuk menu dan jam |

Kalimat biasa, tanpa huruf besar semua. Satu-satunya pengecualian adalah cap LUNAS.

## Bentuk dan jarak

- Jarak pinggir layar 16 px. Halaman buku: kiri 24, kanan 22, karena ring menonjol ke kiri.
- Sudut: halaman buku `6px 20px 20px 6px`, kartu 20, tombol penuh (setengah tinggi), kertas sobekan 6 di bawah.
- Tombol utama tinggi 56, tombol lain dan semua area sentuh paling kecil 44 × 44.
- Bayangan hanya untuk kertas yang memang melayang dan menu bawah: `0 10px 20px rgba(6,32,110,.2)` dan `0 8px 24px rgba(10,47,134,.16)`.

### Ruang aman

- Pasang `viewportFit: "cover"` di export `viewport`.
- Jarak atas: `max(18px, calc(env(safe-area-inset-top) + 8px))`. Warna gradasi tetap penuh sampai tepi atas.
- Menu bawah melayang: `bottom: max(16px, calc(env(safe-area-inset-bottom) + 8px))`.
- Beri ruang bawah pada isi yang bisa digulir supaya baris terakhir tidak tertutup menu.

### Lebar

- HP: satu kolom, dirancang di 390 px, harus rapi dari 360 px.
- Mulai 1024 px: menu samping di kiri, isi di tengah, dan panel izin di kanan khusus layar Agent. Lihat `docs/desain/laptop.png`.
- Di antaranya: satu kolom di tengah, lebar paling besar 480 px, dengan menu bawah.

## Komponen

Semua di `frontend/components/`, dipakai ulang, tidak digambar ulang per halaman. SVG diambil dari `docs/desain/*.html`.

| Komponen | Isi |
| --- | --- |
| `wajah.tsx` | `<Wajah nama ukuran />`. Sembilan ilustrasi di `docs/desain/tambah-pelanggan.html`. Lihat aturan wajah di bawah |
| `turus.tsx` | `<Turus jumlah ukuran warna />`. 1–4 batang tegak. 5 memakai bentuk logo. Di atas 5: bentuk logo ditambah sisanya. Beri `aria-label` "Telat N kali". Nol tidak digambar |
| `logo.tsx` | Lambang dan tulisan Juru Tagih |
| `halaman-buku.tsx` | Kertas putih, sampul biru tua di belakangnya, dan ring di kiri. Tinggi mengikuti isi, ring diulang dengan CSS, bukan dihitung manual |
| `lembar-sobekan.tsx` | Kertas dengan tepi atas bekas sobekan ring |
| `nota-gantung.tsx` | Tali, wajah sebagai jepitan, nota dengan tepi bawah bergerigi. Panjang: `74 + 0.27 × (sisa / 1000)` px, dibatasi 74–230 |
| `cap-lunas.tsx` | Cap hijau miring |
| `menu-bawah.tsx`, `menu-samping.tsx` | Beranda, Pelanggan, Agent (tengah), Izin (dengan jumlah draf), Pembeli |
| `kepala-layar.tsx` | Tombol kembali, judul, isi kanan |
| `tombol.tsx` | Utama, putih, bahaya, dan keadaan sedang memproses. Dibangun di atas `components/ui/button` |
| `isian-garis.tsx` | Label di atas, isian dengan garis bawah seperti buku |

### Aturan wajah

Database tidak menyimpan gambar, jadi wajah **ditentukan dari nama**, tanpa mengubah API:

- Lima nama demo dipetakan tetap seperti di gambar: Pak Joko, Pak Budi, Bu Sari, Pak Dedi, Bu Rina.
- Wajah kelima nama demo tidak dipakai nama lain. Nama lain memakai empat wajah yang tersisa:
  - Sapaan `Bu`, `Ibu`, `Mbak`, `Mak`: wajah kerudung hijau toska.
  - Sapaan `Pak`, `Bapak`, `Mas`, `Bang`: topi hijau, rambut hitam, atau peci berbaju biru. Dipilih dengan hash nama supaya selalu sama.
- Tanpa sapaan yang dikenal: inisial di lingkaran kuning.

## Layar

Peta gambar, alamat, dan data:

| Gambar | Alamat | Data |
| --- | --- | --- |
| `masuk` | `/` | `POST /api/demo/masuk` |
| `beranda` | `/beranda` | Ringkasan pelanggan, riwayat yang masih utang, jumlah draf |
| `catat`, `catat-terisi` | `/catat` | `GET /api/pelanggan`, `POST /api/pelanggan`, `POST /api/kasbon` |
| `pelanggan` | `/pelanggan` | Ringkasan pelanggan |
| `halaman-pelanggan` | `/pelanggan/[id]` | Riwayat satu pelanggan |
| `tambah-pelanggan` | `/pelanggan/baru` | `POST /api/pelanggan` |
| `agent` | `/agent` | `POST /api/agent` (SSE), `GET /api/agent/:id` |
| `izin` | `/izin`, `/izin/[id]` | `GET /api/draf`, `PATCH /api/draf/:id` |
| `pilihan` | `/izin/[id]` untuk draf `tindakan_berisiko` | Sama dengan izin |
| `pembeli` | `/pembeli` | `GET /api/pesan` |
| `tagihan`, `lunas` | `/tagihan/[token]` | `GET /api/tagihan/:token`, `POST .../bayar` |

### Beda gambar dan aplikasi

Gambar dibuat sebelum API selesai. Yang berikut ini **mengikuti aplikasi, bukan gambar**:

1. **Jumlah pelanggan.** Data demo berisi 5 orang, bukan 9. Tampilan harus tetap rapi untuk 0, 1, 5, dan 30 pelanggan. Tulisan di Masuk: "5 pelanggan contoh, semuanya fiktif".
2. **Lonceng di Beranda** diganti tombol menu yang membuka lembar bawah berisi **Reset data demo** dengan konfirmasi. Di laptop, letaknya di bawah menu samping.
3. **Pilihan nada Halus, Biasa, Tegas tidak dibuat**, karena agent belum mendukungnya. Tempatnya diisi tombol **Ubah isi surat**, yang membuat surat bisa diedit di lembarnya.
4. **"Kenapa begini"** di Izin diisi fakta dari data: jumlah telat, hari telat, dan cicilan yang sudah masuk. Jangan mengarang alasan.
5. **Tombol Ngutang / Bayar di Catat tidak dibuat.** Pemilik belum punya endpoint untuk mencatat pembayaran.
6. **Pilihan gambar di Tambah pelanggan tidak dibuat**, karena tidak bisa disimpan. Wajah di atas isian berubah otomatis mengikuti nama.
7. **Tombol balas di Pembeli tidak dibuat.** Tampilkan pesan dan nota yang membuka link tagihan.
8. **Level 3** butuh isian tambahan: `turunkan_batas` meminta batas baru, sedangkan `ikhlaskan` dan `minta_bayar_sebagian` meminta kasbon yang mana dari `kasbon_belum_lunas`. Isian muncul tepat di bawah pilihannya.
9. **Kerja agent** di gambar terdiri dari 5 baris. Di aplikasi, panggilan tool dikelompokkan, lihat di bawah.
10. **"Sudah masuk bulan ini" di Beranda** menjadi "Sudah masuk 30 hari ini": hari ini dan 29 hari sebelumnya menurut WIB. Yang tampil 5 pembayaran terbaru, sisanya dibuka lewat "Lihat N lainnya". Totalnya selalu menghitung semua pembayaran di rentang itu. Kosong: "Belum ada pembayaran 30 hari ini." Kalau tidak ada yang masih utang, bagian ini memakai kartu putih supaya tetap terbaca di atas gradasi.

### Layar Agent

Nama tool tidak ditampilkan di daftar langkah. Urutan tool dan hasil singkatnya ada di **Detail teknis** di bawah daftar itu, yang awalnya tertutup. Beberapa panggilan tool yang sama digabung menjadi satu baris:

| `nama_tool` | Judul | Keterangan, dihitung dari `hasil` |
| --- | --- | --- |
| `cariKasbonTelat` | Cari yang telat | "3 orang, Rp668.000". Orang dihitung dari `pelanggan_id` yang unik |
| `ambilRiwayat` | Cek riwayat bayar | Jumlah orang |
| `kirimPesan` | Ingatkan yang baru sekali | Nama. Kalau ditahan karena jam, tulis "Menunggu izin, di luar jam kirim" |
| `hitungCicilan` | Hitung cicilan | Nama |
| `simpanDraf` | Siapkan yang perlu izinmu | Nama |

- Menu Agent menampilkan lagi tugas terakhir di tab itu. Formulirnya dibuka lewat "Instruksi baru" atau alamat dengan `?instruksi=`, dan tidak pernah menjalankan agent sendiri.
- Turus kemajuan bertambah satu setiap kelompok selesai. Garis miringnya baru muncul saat event `selesai`, walaupun kelompoknya kurang dari lima.
- Agent bisa butuh sampai 55 detik. Tampilkan teks `rencana` begitu datang, tandai baris yang sedang dikerjakan, dan jangan menampilkan persentase palsu.
- Gagal: pertahankan langkah yang sudah selesai, tampilkan `pesan` dari server, dan tombol "Coba lagi".

## Keadaan

Setiap layar yang mengambil data wajib punya empat keadaan: memuat, kosong, gagal, dan berisi.

- Memuat: kertas kosong dengan garis buku, tanpa lingkaran berputar satu layar penuh.
- Kosong: satu kalimat dan satu tombol. Contoh di Beranda: "Belum ada kasbon" dan "Catat kasbon pertama".
- Gagal: tampilkan `pesan` dari server dan tombol "Coba lagi". Untuk `belum_masuk`, kembali ke `/`.
- Mengirim: tombol nonaktif dan labelnya berubah, misalnya "Menyimpan…". Jangan sampai terkirim dua kali.

## Gerak

CSS transition dan keyframes, tanpa library baru. Gerakan menjawab tindakan pengguna, bukan hiasan saat halaman dibuka.

| Kejadian | Gerak | Lama |
| --- | --- | --- |
| Tekan tombol | Mengecil ke 0.97 | 120 ms |
| Ganti orang di Beranda | Isi halaman buku berganti dengan balikan singkat | 280 ms |
| Kasbon tersimpan | Halaman membalik dari sisi ring, halaman "Tercatat" terlihat | 600 ms |
| Buka Pelanggan atau ketuk nota | Nota berayun 2–3 derajat lalu diam | 700 ms |
| Langkah agent selesai | Centang terisi, satu turus tergores | 300 ms |
| Surat disetujui | Lembar terbang ke atas, lalu "Terkirim" | 600 ms |
| Lunas | Cap menghentak dari skala 1.6 ke 1 | 350 ms |

- Yang ditonjolkan: turus agent, surat terkirim, dan cap LUNAS. Sisanya tenang.
- Hover hanya di perangkat dengan kursor: `@media (hover: hover)`.
- `prefers-reduced-motion: reduce` mematikan semuanya, dan hasil akhirnya tetap terlihat.

## Bahasa

- Bahasa Indonesia sehari-hari, menyapa dengan "kamu". Istilah: kasbon, telat, janji bayar, lunas, warung.
- Tombol menyebut tindakannya: "Simpan ke buku", "Setujui dan kirim", "Tagih Pak Budi".
- Uang: `Rp120.000`, dengan `Intl.NumberFormat("id-ID")`. Bentuk pendek "120 rb" hanya di nota gantung.
- Tanggal: "22 Desember", ditambah tahun kalau bukan tahun ini. Zona waktu Asia/Jakarta.
- Pembayaran dan pengiriman pesan selalu diberi keterangan "simulasi".
- Halaman yang dibuka pelanggan tidak menampilkan turus, level, atau wajah, supaya tidak mempermalukan.

## Aksesibilitas

- Kontras teks paling rendah 4.5:1. Status tidak hanya dibedakan dengan warna.
- Tombol ikon punya `aria-label`. Ilustrasi hiasan memakai `aria-hidden`.
- Isian selalu punya `<label>`. Fokus keyboard terlihat.
- Baris wajah memakai `<button aria-pressed>`, pilihan level 3 memakai radio sungguhan, langkah agent memakai `aria-live="polite"`.
