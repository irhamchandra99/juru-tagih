# PRD Juru Tagih

Dec 26, 2026 · Irham Kadarusman

## Ringkasan

Juru Tagih adalah aplikasi web yang membantu pemilik warung menagih kasbon. Pemilik memberi satu instruksi, AI agent menyiapkan tagihan untuk tiap pelanggan, dan pemilik memutuskan aksi yang berisiko.

Pembedanya: cara menagih disesuaikan dengan riwayat tiap pelanggan, dan pemilik tetap memegang keputusan.

Produk ini diikutkan ke Tech League 2026 GDGoC IPB, cabang Software Development. Karya dikumpulkan paling lambat 6 Januari 2027 pukul 23.59 WIB.

## Masalah dan pengguna

Pengguna utamanya satu: pemilik warung atau toko kelontong yang memberi kasbon. Pelanggan yang berutang hanya membuka link tagihan, tanpa akun dan tanpa memasang aplikasi.

Tiga masalah yang diselesaikan:

- Pemilik lupa siapa yang belum bayar, karena catatannya di buku atau ingatan.
- Pemilik sungkan menagih, apalagi ke tetangga.
- Uang usaha tertahan di kasbon, sehingga modal belanja barang berkurang.

Ketiganya masih dugaan tim. Wawancara 3–5 pemilik warung harus membuktikannya sebelum masuk proposal.

BukuWarung sudah punya catatan utang dan [pengingat lewat SMS atau WhatsApp](https://go.bukuwarung.com/eIMv/webhome). Karena itu, catatan dan pengingat bukan nilai jual Juru Tagih.

## Tujuan dan ukuran berhasil

Target utamanya satu alur penuh yang stabil, dari instruksi sampai kasbon lunas.

| Ukuran | Target |
| --- | --- |
| Alur penuh di web yang sudah online | Berhasil 5 kali berturut-turut tanpa error |
| Waktu dari instruksi sampai draf siap, untuk 3 pelanggan | Di bawah 60 detik |
| Aksi berisiko yang jalan tanpa persetujuan | 0 |
| Syarat AI agent dari guidebook yang terlihat di video | 4 dari 4 |

Empat syarat itu: bukan sekadar chatbot, memanggil tool, memecah tugas, dan meminta persetujuan manusia.

## Ruang lingkup

Versi lomba hanya berisi lima fitur utama. Fitur lain masuk rencana setelah lomba.

**Dikerjakan**

- Catat kasbon dan data pelanggan
- Ruang kerja agent, termasuk log langkahnya
- Kotak persetujuan
- Halaman tagihan pelanggan
- Layar simulasi HP pelanggan

**Tidak dikerjakan**

- Pengiriman WhatsApp sungguhan dan pembayaran sungguhan, keduanya disimulasikan dan diberi label “simulasi”
- Catat kasbon lewat foto nota atau suara
- Laporan bulanan
- Pengaturan agent oleh pemilik
- Koperasi dan jenis usaha lain

## Alur utama

Semua fitur dibangun untuk satu alur ini, dan alur inilah yang direkam di video demo.

**Makin sering telat, makin besar kendali pemilik**

```mermaid
flowchart TD
    A["<b>Pemilik memberi instruksi</b><br/>Tagih semua kasbon telat"] --> B["<b>Agent mencari yang telat</b><br/>Data diambil dari database"]
    B --> C["<b>Agent mengecek riwayat</b><br/>Tiap pelanggan dapat level"]
    C --> L1["<b>Level 1: telat 1 kali</b><br/>Pengingat ramah, otomatis"]
    C --> L2["<b>Level 2: telat 2–3 kali</b><br/>Draf pesan dan usulan cicilan"]
    C --> L3["<b>Level 3: telat 4+ kali</b><br/>Data dan pilihan tindakan"]
    L2 --> P["<b>Pemilik memutuskan</b><br/>Setujui, edit, atau tolak. Kalau ditolak, tidak ada yang jalan."]
    L3 --> P
    L1 --> X["<b>Aksi dijalankan, pesan masuk ke HP pelanggan (simulasi), log tersimpan</b>"]
    P --> X
    X --> Z["Pelanggan membayar di halaman tagihan, kasbon menjadi lunas"]
```

Data demo memakai tiga pelanggan fiktif supaya hasil agent terlihat berbeda:

| Pelanggan | Kondisi | Hasil yang diharapkan |
| --- | --- | --- |
| Bu Sari | Baru telat 1 kali | Pengingat ramah langsung terkirim |
| Pak Budi | Telat 3 kali, sudah membayar sebagian | Draf berterima kasih atas cicilan dan mengusulkan jadwal sisanya |
| Pak Joko | Telat 5 kali | Pemilik memilih tindakan, tidak ada pesan otomatis |

## Fitur dan syarat selesai

Sebuah fitur dianggap selesai kalau semua syaratnya terpenuhi di web yang sudah online, bukan hanya di laptop.

| Fitur | Syarat selesai |
| --- | --- |
| Catat kasbon dan pelanggan | Bisa menambah kasbon berisi nama, barang, nominal, dan janji bayar. Halaman pelanggan menampilkan riwayat, sisa utang, dan level. |
| Ruang kerja agent | Satu instruksi memunculkan rencana, lalu tiap langkah tampil beserta nama tool dan hasilnya. Log tetap ada setelah halaman dimuat ulang. |
| Kotak persetujuan | Tiap draf bisa disetujui, diedit, atau ditolak. Draf yang ditolak tidak menghasilkan pesan. |
| Halaman tagihan | Terbuka dari link tanpa login, menampilkan rincian dan sisa utang. Tombol “Bayar (simulasi)” mengubah sisa utang dan status. |
| Layar HP pelanggan | Pesan yang terkirim muncul di layar ini beserta link tagihannya. |

Satu pelengkap wajib: tombol **Reset data demo**. Juri memakai akun demo yang sama, jadi data harus bisa dikembalikan ke kondisi awal.

## Aturan AI agent

Level dihitung oleh kode biasa dari jumlah kasbon yang pernah lewat janji bayar. AI menentukan langkah, isi pesan, dan perlu tidaknya cicilan.

| Level | Kondisi | Yang dilakukan agent | Keputusan pemilik |
| --- | --- | --- | --- |
| 1 | Telat 1 kali | Mengirim pengingat ramah | Tidak perlu |
| 2 | Telat 2–3 kali | Membuat draf pesan dan usulan cicilan | Setujui, edit, atau tolak |
| 3 | Telat 4 kali atau lebih | Menyajikan data dan pilihan | Stop kasbon baru, turunkan batas, minta bayar sebagian, tagih langsung, atau ikhlaskan |

**Tool yang bisa dipanggil agent**

| Tool | Fungsi | Butuh persetujuan |
| --- | --- | --- |
| `cariKasbonTelat` | Mengambil kasbon yang lewat janji bayar, sudah diurutkan | Tidak |
| `ambilRiwayat` | Mengambil riwayat bayar dan level pelanggan | Tidak |
| `hitungCicilan` | Menghitung pilihan cicilan dari sisa utang | Tidak |
| `simpanDraf` | Menyimpan draf ke kotak persetujuan | Tidak |
| `kirimPesan` | Mengirim pesan ke layar HP pelanggan | Ya, mulai level 2 |
| `ubahStatusPelanggan` | Mengubah batas atau menghentikan kasbon | Selalu |

Persetujuan diperiksa di server, bukan lewat instruksi ke AI. `kirimPesan` dan `ubahStatusPelanggan` menolak jalan kalau drafnya belum disetujui.

**Batasan agent**

- Tidak mengancam dan tidak memakai kata kasar.
- Tidak membagikan informasi utang ke orang lain.
- Tidak mengirim otomatis di luar pukul 08.00–20.00 WIB. Di luar jam itu, pesan level 1 masuk kotak persetujuan dengan peringatan jam.
- Berhenti setelah paling banyak 15 langkah per instruksi, supaya tidak berputar terus.

## Data dan API

Bagian ini adalah kesepakatan antara BE dan FE. FE bisa mulai dengan data palsu yang bentuknya sama.

**Tabel**

| Tabel | Isi utama |
| --- | --- |
| `warung` | id, user_id, nama |
| `pelanggan` | id, warung_id, nama, nomor_wa, batas_kasbon, status |
| `kasbon` | id, pelanggan_id, barang, nominal, sisa, janji_bayar, status, token_tagihan |
| `pembayaran` | id, kasbon_id, nominal, dibayar_pada |
| `tugas_agent` | id, warung_id, instruksi, status, ringkasan |
| `langkah_agent` | id, tugas_id, urutan, nama_tool, input, hasil |
| `draf_aksi` | id, tugas_id, pelanggan_id, kasbon_id, jenis, isi, level, status |
| `pesan` | id, pelanggan_id, kasbon_id, draf_id, isi, dikirim_pada |

Status kasbon: `belum_lunas`, `lunas`, `diikhlaskan`. Status draf: `menunggu`, `disetujui`, `ditolak`, `dijalankan`.

**API**

| Endpoint | Fungsi | Pemegang |
| --- | --- | --- |
| `GET /api/pelanggan` | Daftar pelanggan, sisa utang, dan level | BE Data |
| `POST /api/pelanggan` | Tambah pelanggan | BE Data |
| `GET /api/pelanggan/:id` | Detail dan riwayat | BE Data |
| `POST /api/kasbon` | Tambah kasbon | BE Data |
| `GET /api/tagihan/:token` | Rincian tagihan tanpa login | BE Data |
| `POST /api/tagihan/:token/bayar` | Bayar simulasi | BE Data |
| `GET /api/pesan` | Isi layar HP pelanggan | BE Data |
| `POST /api/demo/reset` | Kembalikan data demo | BE Data |
| `POST /api/agent` | Jalankan instruksi, langkah dikirim bertahap | BE Agent |
| `GET /api/agent/:id` | Log satu tugas | BE Agent |
| `GET /api/draf` | Daftar draf yang menunggu | BE Agent |
| `PATCH /api/draf/:id` | Setujui, edit, atau tolak | BE Agent |

## Teknologi dan syarat kualitas

Semua bagian ada di satu repo Next.js publik. Versi tiap library dicatat saat repo dibuat, karena proposal wajib mencantumkannya.

| Bagian | Teknologi |
| --- | --- |
| Frontend dan backend | Next.js (App Router), TypeScript |
| Tampilan | Tailwind CSS, shadcn/ui |
| AI agent | Gemini API, Vercel AI SDK, Zod |
| Database dan login | Supabase |
| Hosting | Vercel |

**Syarat kualitas**

- Juri bisa masuk lewat satu tombol “Coba akun demo”.
- Data satu warung tidak bisa dibaca warung lain (Row Level Security di Supabase).
- Link tagihan memakai token acak, bukan nomor urut.
- API key hanya ada di server dan tidak pernah masuk repo.
- Kalau Gemini gagal atau kuota habis, muncul pesan yang jelas dan tombol coba lagi.
- Semua halaman nyaman dipakai di layar HP.
- Semua data pelanggan fiktif.
- Aplikasi aktif minimal sampai 19 Januari 2027.

## Phase pengerjaan

Pengerjaan dibagi 4 phase. Phase berikutnya dimulai setelah tanda selesai tercapai, dan tidak ada fitur baru setelah 2 Januari.

| Phase | BE Data | BE Agent | FE | Tanda selesai |
| --- | --- | --- | --- | --- |
| 1. Fondasi (26–27 Des) | Tabel, data dummy, akun demo | Gemini memanggil 1 tool | Kerangka halaman, deploy Vercel | Web online membaca data Supabase |
| 2. Fitur inti (28–30 Des) | API kasbon, pelanggan, tagihan | Semua tool, pemecahan tugas, draf | Kasbon, pelanggan, ruang kerja agent | Instruksi menghasilkan draf |
| 3. Sambungkan (31 Des–2 Jan) | Bayar, reset demo, bantu FE | Persetujuan dan pengiriman | Kotak persetujuan, tagihan, HP pelanggan | Alur penuh berjalan |
| 4. Uji dan kunci (3–5 Jan) | Keamanan data, README | Error dan kuota habis | Rapikan, cek di HP | Alur berhasil 5 kali berturut-turut |

Pitcher bekerja paralel: wawancara di phase 1, proposal di phase 2–3, poster dan video di phase 4. Video direkam 4 Januari dan semua berkas diunggah 5 Januari.

## Folder docs

Laporan kemajuan disimpan di folder `docs` dalam repo, satu berkas per phase.

```text
docs/
  PRD.md
  keputusan.md
  laporan/
    phase-1.md
    phase-2.md
    phase-3.md
    phase-4.md
```

- `PRD.md`: salinan dokumen ini.
- `keputusan.md`: perubahan rencana, tanggal, dan alasannya.
- `laporan/phase-N.md`: yang selesai, yang belum, masalah, bukti (link atau tangkapan layar), dan langkah berikutnya.

Tiap pemegang bagian mengisi laporannya di akhir phase. Repo ini publik, jadi jangan menulis API key atau data pribadi narasumber wawancara.

## Risiko

Risiko terbesar adalah agent gagal saat dicoba juri.

| Risiko | Pencegahan |
| --- | --- |
| Kuota gratis Gemini habis saat penjurian | Pakai billing dengan batas kecil, tampilkan pesan error yang jelas |
| Agent memilih langkah yang salah | Hitungan dan level dikerjakan kode, tool memeriksa input, uji dengan 3 pelanggan demo |
| FE kewalahan | BE Data membantu FE mulai phase 3 |
| Data demo habis dipakai juri | Tombol Reset data demo |
| AI tidak dideklarasikan | Catat pemakaian AI sejak awal, lalu tulis di Surat Pernyataan Orisinalitas |

## Yang belum diputuskan

- [ ] Ketua tim dan nama tim
- [ ] Siapa memegang BE Data, BE Agent, FE, dan pitcher
- [ ] Pendaftaran di dashboard, paling lambat 4 Januari 2027 (Rp79.000 per tim)
- [ ] Nama akhir aplikasi: Juru Tagih, Catatan Bon, Lunasi, atau Bonku
- [ ] Warung yang akan diwawancarai
- [ ] Gemini memakai billing atau tetap gratis
